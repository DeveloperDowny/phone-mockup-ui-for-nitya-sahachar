"use client";

import { useEffect } from "react";
import Phone, { type PhoneStatus } from "@/components/Phone";
import { ESCALATE_AFTER, PERSONAS, RING_DURATION, RING_GAP, STAGES, type PersonaId } from "@/lib/scenario";
import { setAlert, useAlertState, useNow } from "@/lib/sync";

export default function PhonesPage() {
  const { stage: stageId, triggeredAt, symptoms, chat, responded, resolved, resolvedBy } = useAlertState();
  const now = useNow();
  const stage = STAGES.find((s) => s.id === stageId) ?? null;

  // Keyboard shortcuts for presenting: 1 / 2 / 3 trigger a stage, 0 resets.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "0") setAlert(null);
      if (e.key === "1" || e.key === "2" || e.key === "3") setAlert(Number(e.key) as 1 | 2 | 3);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const elapsed = now - triggeredAt;

  function statusOf(id: PersonaId): { status: PhoneStatus; callNumber: number | null } {
    if (!stage) return { status: "idle", callNumber: null };
    const idx = stage.order.indexOf(id);
    if (idx === -1) return { status: "idle", callNumber: null };
    const start = idx * RING_GAP;
    if (elapsed < start) return { status: "waiting", callNumber: idx + 1 };
    if (elapsed < start + RING_DURATION) return { status: "ringing", callNumber: idx + 1 };
    return { status: "delivered", callNumber: idx + 1 };
  }

  const clock = now
    ? new Date(now).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })
    : "--:--";

  return (
    <main className="stage-page">
      <header className="stage-banner">
        <div className="brand">
          <span className="brand-dot" /> Nitya Sahachar
        </div>
        {stage ? (
          <div className="stage-info" key={stage.id}>
            <span className="stage-pill">Stage {stage.id}</span>
            <span className="stage-title">{stage.title}</span>
            <span className="stage-trigger">{stage.trigger}</span>
            {resolved ? (
              <span className="stage-timer ok">
                ✓ Resolved · {resolvedBy === "family" ? "family confirmed she is safe" : "she says she is okay"}
              </span>
            ) : stage.id === 2 &&
              (responded ? (
                <span className="stage-timer ok">✓ Jawab mil gaya</span>
              ) : (
                <span className="stage-timer">
                  Hospital in {Math.max(0, Math.ceil((ESCALATE_AFTER - elapsed) / 1000))}s
                </span>
              ))}
          </div>
        ) : (
          <div className="stage-info muted">Waiting for an alert…</div>
        )}
        <div className="stage-steps">
          {STAGES.map((s) => (
            <span key={s.id} className={`step ${stage?.id === s.id ? "current" : ""} ${stage && s.id < stage.id ? "done" : ""}`}>
              {s.id}
            </span>
          ))}
        </div>
      </header>

      <section className="phones">
        {PERSONAS.map((p) => {
          const { status, callNumber } = statusOf(p.id);
          return (
            <Phone
              key={p.id}
              persona={p}
              stage={stage}
              status={status}
              callNumber={callNumber}
              clock={clock}
              symptoms={symptoms}
              chat={chat}
            />
          );
        })}
      </section>
    </main>
  );
}
