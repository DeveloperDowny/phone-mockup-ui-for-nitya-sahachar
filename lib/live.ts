// Server-only: the live alert state, kept in one Supabase row so every phone and tab sees the same alert.
// The main app (voice agent) posts to /api/alert; the phones page polls GET /api/alert.

import { ESCALATE_AFTER, type StageId } from "./scenario";

export interface SaidLine {
  stage: StageId;
  text: string;
}

export interface StoredState {
  stage: StageId | null;
  at: number; // server time (ms) when this stage started
  symptoms: string[];
  said: SaidLine[];
  responded: boolean;
  version: number;
}

/** An alert older than this is finished: a new message starts a fresh alert. */
const STALE_AFTER = 15 * 60 * 1000;

const EMPTY: StoredState = { stage: null, at: 0, symptoms: [], said: [], responded: false, version: 0 };

async function rpc<T>(fn: string, body: object): Promise<T> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set");
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${fn} failed: ${res.status} ${await res.text()}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

/** Reads the state and the database clock. Stage 2 with no reply for ESCALATE_AFTER becomes stage 3. */
export async function load(): Promise<{ state: StoredState; now: number }> {
  const row = await rpc<{ state: Partial<StoredState>; now: number }>("nitya_mockup_get", {});
  let state: StoredState = { ...EMPTY, ...(row?.state ?? {}) };
  const now = row.now;
  if (state.stage === 2 && !state.responded && now - state.at >= ESCALATE_AFTER) {
    state = { ...state, stage: 3, at: state.at + ESCALATE_AFTER, version: now };
    await save(state);
  }
  return { state, now };
}

export async function save(state: StoredState) {
  await rpc("nitya_mockup_put", { p_state: state });
}

export interface AlertInput {
  stage?: StageId | null;
  symptoms?: string[];
  said?: string;
  /** Admin page: replace the state instead of merging into it. */
  replace?: boolean;
  /** A phone tapped Yes/No: someone responded, so no automatic stage 3. */
  action?: "respond";
}

const unique = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];

export function apply(cur: StoredState, input: AlertInput, now: number): StoredState {
  if (input.action === "respond") return { ...cur, responded: true, version: now };

  const stage = input.stage ?? null;
  if (stage === null) return { ...EMPTY, version: now };

  if (input.replace) {
    return { stage, at: now, symptoms: unique(input.symptoms ?? []), said: [], responded: false, version: now };
  }

  // From the main app: an alert only moves up (1 → 2 → 3). Symptoms and her words add up.
  const active = cur.stage !== null && now - cur.at < STALE_AFTER;
  const base = active ? cur : EMPTY;
  const raised = !active || stage > (cur.stage as StageId);
  const newStage = raised ? stage : (cur.stage as StageId);
  const said = input.said?.trim() ? [...base.said, { stage: newStage, text: input.said.trim() }] : base.said;
  return {
    stage: newStage,
    at: raised ? now : cur.at,
    symptoms: unique([...base.symptoms, ...(input.symptoms ?? [])]),
    said: said.slice(-8),
    responded: raised ? false : base.responded,
    version: now,
  };
}

/** What the phones page receives. ageMs avoids clock differences between server and browser. */
export function view(state: StoredState, now: number) {
  return {
    stage: state.stage,
    symptoms: state.symptoms,
    said: state.said,
    responded: state.responded,
    version: state.version,
    ageMs: state.stage ? Math.max(0, now - state.at) : 0,
  };
}
