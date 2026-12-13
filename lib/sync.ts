"use client";

// The phones page follows the live alert from /api/alert (sent by the Nitya Sahachar main app).
// The admin page and the 1/2/3/0 keys still work: they post to the same route, and also update
// this browser at once, so the demo keeps working even if the server can't be reached.
import { useEffect, useState } from "react";
import { SYMPTOMS, type StageId } from "./scenario";

export interface ChatEntry {
  stage: StageId;
  from: "her" | "sahachar" | "note";
  text: string;
}

export interface AlertState {
  stage: StageId | null;
  triggeredAt: number; // this browser's clock
  symptoms: string[];
  /** The live conversation from the call. Empty when the alert came from the admin page. */
  chat: ChatEntry[];
  responded: boolean;
  resolved: boolean;
  resolvedBy: "elder" | "family" | null;
}

interface ServerView {
  stage: StageId | null;
  symptoms: string[];
  chat: ChatEntry[];
  responded: boolean;
  resolved: boolean;
  resolvedBy: "elder" | "family" | null;
  version: number;
  ageMs: number;
}

const KEY = "nitya-sahachar-alert";
const CHANNEL = "nitya-sahachar";
const POLL_MS = 1000;
const EMPTY: AlertState = { stage: null, triggeredAt: 0, symptoms: [], chat: [], responded: false, resolved: false, resolvedBy: null };

function read(): AlertState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as AlertState) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function publish(state: AlertState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  const bc = new BroadcastChannel(CHANNEL);
  bc.postMessage(state);
  bc.close();
  window.dispatchEvent(new CustomEvent(CHANNEL, { detail: state }));
}

function post(body: object) {
  fetch("/api/alert", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

/** Admin page and keyboard: send a stage with the hardcoded symptoms. */
export function setAlert(stage: StageId | null) {
  const symptoms = stage && stage >= 2 ? SYMPTOMS : [];
  publish({ ...EMPTY, stage, triggeredAt: Date.now(), symptoms });
  post({ stage, symptoms, replace: true });
}

/** A phone tapped Yes or No: someone has responded, so the hospital is not called automatically.
 *  `safe` = the tap was "Is she safe? → Yes", which closes the emergency (Sahachar says goodbye, no call back). */
export function respond(safe = false) {
  const cur = read();
  if (!cur.stage || (cur.responded && !safe) || cur.resolved) return;
  publish({ ...cur, responded: true, resolved: cur.resolved || safe, resolvedBy: safe ? "family" : cur.resolvedBy });
  post({ action: "respond", safe });
}

export function useAlertState(): AlertState {
  const [state, setState] = useState<AlertState>(EMPTY);

  useEffect(() => {
    setState(read());
    const bc = new BroadcastChannel(CHANNEL);
    bc.onmessage = (e) => setState(e.data as AlertState);
    const onLocal = (e: Event) => setState((e as CustomEvent<AlertState>).detail);
    const onStorage = (e: StorageEvent) => e.key === KEY && setState(read());
    window.addEventListener(CHANNEL, onLocal);
    window.addEventListener("storage", onStorage);

    // Follow the server. Only a new version changes the screen, so animations don't restart.
    let lastVersion: number | null = null;
    let stopped = false;
    async function poll() {
      try {
        const res = await fetch("/api/alert", { cache: "no-store" });
        if (res.ok) {
          const v = (await res.json()) as ServerView;
          if (v.version !== lastVersion) {
            lastVersion = v.version;
            const next: AlertState = {
              stage: v.stage,
              triggeredAt: Date.now() - v.ageMs,
              symptoms: v.symptoms ?? [],
              chat: v.chat ?? [],
              responded: !!v.responded,
              resolved: !!v.resolved,
              resolvedBy: v.resolvedBy ?? null,
            };
            setState(next);
            try {
              localStorage.setItem(KEY, JSON.stringify(next));
            } catch {}
          }
        }
      } catch {
        // Server unreachable: keep showing what this browser has.
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    }
    let timer = setTimeout(poll, 0);

    return () => {
      stopped = true;
      clearTimeout(timer);
      bc.close();
      window.removeEventListener(CHANNEL, onLocal);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return state;
}

/** Re-renders on an interval so time-based states (ringing → delivered) update. */
export function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
