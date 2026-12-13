"use client";

import { PERSONAS, STAGES, type StageId } from "@/lib/scenario";
import { setAlert, useAlertState } from "@/lib/sync";

const nameOf = (id: string) => PERSONAS.find((p) => p.id === id)?.name ?? id;

export default function AdminPage() {
  const { stage, triggeredAt } = useAlertState();

  return (
    <main className="admin">
      <header className="admin-head">
        <div>
          <h1>Alert Control</h1>
          <p>Send an artificial alert. Open the phones page in another tab of this browser.</p>
        </div>
        <a className="admin-link" href="/" target="_blank" rel="noreferrer">
          Open phones ↗
        </a>
      </header>

      <div className="admin-status">
        {stage ? (
          <>
            Live: <b>Stage {stage}</b> · sent at{" "}
            {new Date(triggeredAt).toLocaleTimeString("en-IN", { hour12: false })}
          </>
        ) : (
          "No alert active"
        )}
      </div>

      <div className="admin-grid">
        {STAGES.map((s) => (
          <section key={s.id} className={`admin-card ${stage === s.id ? "live" : ""}`}>
            <div className="admin-card-top">
              <span className="stage-pill">Stage {s.id}</span>
              <h2>{s.title}</h2>
            </div>
            <p className="admin-trigger">{s.trigger}</p>
            <ol className="admin-order">
              {s.order.map((id) => (
                <li key={id}>{nameOf(id)}</li>
              ))}
            </ol>
            <button type="button" className="admin-btn" onClick={() => setAlert(s.id as StageId)}>
              {stage === s.id ? "Send again" : `Send Stage ${s.id} alert`}
            </button>
          </section>
        ))}
      </div>

      <button type="button" className="admin-reset" onClick={() => setAlert(null)}>
        Reset all phones
      </button>

      <p className="admin-hint">Shortcut on the phones page: press 1, 2 or 3 to send a stage, and 0 to reset.</p>
    </main>
  );
}
