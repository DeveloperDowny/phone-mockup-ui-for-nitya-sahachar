// Server-only: the live alert state, kept in one Supabase row so every phone and tab sees the same alert.
// The main app (voice agent) posts to /api/alert; the phones page polls GET /api/alert.

import { ESCALATE_AFTER, type StageId } from "./scenario";

/** One line of the conversation on Kaushalya's phone: her words, Sahachar's reply, or a note (call dropped). */
export interface ChatEntry {
  stage: StageId;
  from: "her" | "sahachar" | "note";
  text: string;
}

export interface StoredState {
  stage: StageId | null;
  at: number; // server time (ms) when this stage started
  symptoms: string[];
  chat: ChatEntry[];
  responded: boolean;
  /** Closed: she said she is okay, or family tapped "Is she safe? → Yes". No automatic stage 3 after this. */
  resolved: boolean;
  resolvedBy?: "elder" | "family";
  /** The main app's id for this emergency (it stays the same across a call back). */
  alertId?: string;
  version: number;
}

/** An alert older than this is finished: a new message starts a fresh alert. */
const STALE_AFTER = 15 * 60 * 1000;

const EMPTY: StoredState = { stage: null, at: 0, symptoms: [], chat: [], responded: false, resolved: false, version: 0 };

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
  if (!Array.isArray(state.chat)) state.chat = [];
  const now = row.now;
  if (state.stage === 2 && !state.responded && !state.resolved && now - state.at >= ESCALATE_AFTER) {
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
  /** What Sahachar replied, line by line. */
  replies?: string[];
  /** A short note shown in the chat, e.g. the call dropped. */
  note?: string;
  /** Admin page: replace the state instead of merging into it. */
  replace?: boolean;
  /** A phone tapped Yes/No: someone responded, so no automatic stage 3. */
  action?: "respond";
  /** With action "respond": the tap was "Is she safe? → Yes", which closes the emergency. */
  safe?: boolean;
  /** From the main app: the emergency is closed (she said she is okay). */
  resolved?: boolean;
  alertId?: string;
}

const unique = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];

export function apply(cur: StoredState, input: AlertInput, now: number): StoredState {
  if (input.action === "respond") {
    if (!cur.stage) return cur;
    const closes = !!input.safe && !cur.resolved;
    return {
      ...cur,
      responded: true,
      resolved: cur.resolved || closes,
      resolvedBy: closes ? "family" : cur.resolvedBy,
      version: now,
    };
  }

  const stage = input.stage ?? null;
  if (stage === null) return { ...EMPTY, version: now };

  if (input.replace) {
    return { stage, at: now, symptoms: unique(input.symptoms ?? []), chat: [], responded: false, resolved: false, version: now };
  }

  // From the main app: an alert only moves up (1 → 2 → 3). Symptoms and the conversation add up.
  // A different emergency (new alertId), or a closed one, starts fresh.
  const sameAlert = input.alertId && cur.alertId ? input.alertId === cur.alertId : !cur.resolved;
  const active = cur.stage !== null && now - cur.at < STALE_AFTER && sameAlert;
  const base = active ? cur : EMPTY;
  const raised = !active || stage > (cur.stage as StageId);
  const newStage = raised ? stage : (cur.stage as StageId);
  const added: ChatEntry[] = [
    ...(input.said?.trim() ? [{ stage: newStage, from: "her" as const, text: input.said.trim() }] : []),
    ...(input.replies ?? []).map((text) => ({ stage: newStage, from: "sahachar" as const, text })),
    ...(input.note?.trim() ? [{ stage: newStage, from: "note" as const, text: input.note.trim() }] : []),
  ];
  return {
    stage: newStage,
    at: raised ? now : cur.at,
    symptoms: unique([...base.symptoms, ...(input.symptoms ?? [])]),
    chat: [...base.chat, ...added].slice(-16),
    alertId: input.alertId ?? base.alertId,
    resolved: base.resolved || !!input.resolved,
    resolvedBy: base.resolved ? base.resolvedBy : input.resolved ? "elder" : undefined,
    responded: raised ? false : base.responded,
    version: now,
  };
}

/** What the phones page receives. ageMs avoids clock differences between server and browser. */
export function view(state: StoredState, now: number) {
  return {
    stage: state.stage,
    symptoms: state.symptoms,
    chat: state.chat,
    responded: state.responded,
    resolved: state.resolved,
    resolvedBy: state.resolvedBy ?? null,
    alertId: state.alertId ?? null,
    version: state.version,
    ageMs: state.stage ? Math.max(0, now - state.at) : 0,
  };
}
