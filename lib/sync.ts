"use client";

// Browser-only sync between /admin and the phones page. No backend.
import { useEffect, useState } from "react";
import type { StageId } from "./scenario";

export interface AlertState {
  stage: StageId | null;
  triggeredAt: number;
}

const KEY = "nitya-sahachar-alert";
const CHANNEL = "nitya-sahachar";
const EMPTY: AlertState = { stage: null, triggeredAt: 0 };

function read(): AlertState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AlertState) : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function setAlert(stage: StageId | null) {
  const state: AlertState = { stage, triggeredAt: Date.now() };
  localStorage.setItem(KEY, JSON.stringify(state));
  const bc = new BroadcastChannel(CHANNEL);
  bc.postMessage(state);
  bc.close();
  window.dispatchEvent(new CustomEvent(CHANNEL, { detail: state }));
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
    return () => {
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
