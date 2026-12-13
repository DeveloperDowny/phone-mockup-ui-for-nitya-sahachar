"use client";

import { useState } from "react";
import {
  CHAT,
  PATIENT,
  type ChatLine,
  type Persona,
  type Stage,
  type StageBehaviour,
} from "@/lib/scenario";
import { respond, type SaidLine } from "@/lib/sync";

export type PhoneStatus = "idle" | "waiting" | "ringing" | "delivered";

interface Props {
  persona: Persona;
  stage: Stage | null;
  status: PhoneStatus;
  callNumber: number | null;
  clock: string;
  symptoms: string[];
  said: SaidLine[];
}

export default function Phone({ persona, stage, status, callNumber, clock, symptoms, said }: Props) {
  const isPatient = persona.id === "patient";
  const behaviour = stage?.behaviour[persona.id];
  const active = isPatient ? !!stage : status === "ringing" || status === "delivered";

  return (
    <div className="phone-slot" style={{ "--accent": persona.accent } as React.CSSProperties}>
      <div className={`order-tag ${callNumber ? "on" : ""} ${status}`}>
        {isPatient
          ? stage
            ? "Alert sent from here"
            : "Patient's phone"
          : callNumber
            ? status === "waiting"
              ? `Call ${callNumber} · waiting`
              : `Call ${callNumber}`
            : stage
              ? "Not called in this stage"
              : "Ready"}
      </div>

      <div className={`phone ${status === "ringing" ? "shaking" : ""} ${active ? "active" : "dim"}`}>
        <div className="screen">
          <div className="island" />
          <StatusBar clock={clock} />

          {isPatient ? (
            <PatientScreen persona={persona} stage={stage} said={said} />
          ) : active && behaviour && stage ? (
            <AlertScreen persona={persona} behaviour={behaviour} symptoms={symptoms} ringing={status === "ringing"} key={stage.id} />
          ) : (
            <LockScreen persona={persona} clock={clock} waiting={status === "waiting"} />
          )}

          <div className="home-bar" />
        </div>
      </div>

      <div className="persona-caption">
        <span>{persona.icon}</span> {persona.name}
      </div>
    </div>
  );
}

function StatusBar({ clock }: { clock: string }) {
  return (
    <div className="status-bar">
      <span>{clock}</span>
      <span className="sb-right">
        <span className="signal">
          <i /><i /><i /><i />
        </span>
        4G
        <span className="battery"><i /></span>
      </span>
    </div>
  );
}

function PersonaHeader({ persona }: { persona: Persona }) {
  return (
    <div className="persona-center">
      <div className="persona-icon">{persona.icon}</div>
      <div className="persona-name">{persona.name}</div>
      <div className="persona-sub">{persona.subtitle}</div>
    </div>
  );
}

function LockScreen({ persona, clock, waiting }: { persona: Persona; clock: string; waiting: boolean }) {
  return (
    <div className="lock">
      <div className="lock-time">{clock}</div>
      <div className="lock-date">Sunday, 13 December</div>
      <div className="lock-middle">
        <PersonaHeader persona={persona} />
      </div>
      <div className="lock-note">{waiting ? "Call aane wali hai…" : "Koi alert nahi"}</div>
    </div>
  );
}

function AlertScreen({
  persona,
  behaviour,
  symptoms,
  ringing,
}: {
  persona: Persona;
  behaviour: StageBehaviour;
  symptoms: string[];
  ringing: boolean;
}) {
  const { message, showSymptoms, questions, extras } = behaviour;
  const [answered, setAnswered] = useState<Record<string, "yes" | "no">>({});
  const answer = (q: string, a: "yes" | "no") => {
    setAnswered((cur) => ({ ...cur, [q]: a }));
    respond();
  };
  return (
    <div className="alert-screen">
      <div className={`call-strip ${ringing ? "ringing" : ""}`}>
        <span className="call-dot" />
        {ringing ? "Incoming call · Nitya Sahachar" : "Missed call · Nitya Sahachar"}
      </div>

      <div className={`alert-middle ${ringing ? "ringing" : ""}`}>
      <PersonaHeader persona={persona} />

      <div className="msg-card">
        <div className="msg-from">Nitya Sahachar · abhi</div>
        <div className="msg-text">{message}</div>
        {showSymptoms && symptoms.length > 0 && (
          <div className="symptoms">
            {symptoms.map((s) => (
              <span key={s} className="chip">{s}</span>
            ))}
          </div>
        )}
      </div>

      {extras.length > 0 && (
        <div className="info-card">
          <div className="info-patient">
            {PATIENT.name}, {PATIENT.age} {PATIENT.gender} · {PATIENT.bloodGroup}
          </div>
          {extras.includes("abha") && (
            <Row label="ABHA ID">
              <span className="mono">{PATIENT.abhaId}</span>
            </Row>
          )}
          {extras.includes("history") && (
            <Row label="History">
              <ul>
                {PATIENT.history.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </Row>
          )}
          {extras.includes("location") && (
            <Row label="Location">📍 {PATIENT.location}</Row>
          )}
        </div>
      )}
      </div>

      {questions.length > 0 && (
        <div className="questions">
          {questions.map((q) => (
            <div key={q} className="question">
              <span>{q}</span>
              <span className={`q-btns ${answered[q] ? "answered" : ""}`}>
                <button type="button" className={`yes ${answered[q] === "yes" ? "picked" : ""}`} onClick={() => answer(q, "yes")}>
                  Yes
                </button>
                <button type="button" className={`no ${answered[q] === "no" ? "picked" : ""}`} onClick={() => answer(q, "no")}>
                  No
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="info-row">
      <div className="info-label">{label}</div>
      <div className="info-value">{children}</div>
    </div>
  );
}

/** Her own words from the call replace the scripted ones; Sahachar's replies stay as written. */
function chatLines(stageId: number, said: SaidLine[]): ChatLine[] {
  const shown = CHAT.filter((c) => c.stage <= stageId);
  if (said.length === 0) return shown;
  const heard = new Set(said.map((s) => s.stage));
  const lines: ChatLine[] = [];
  for (let s = 1; s <= stageId; s++) {
    for (const l of said.filter((x) => x.stage === s)) lines.push({ stage: l.stage, from: "her", text: l.text });
    if (heard.has(s as ChatLine["stage"]) || s === 3) lines.push(...shown.filter((c) => c.stage === s && c.from === "sahachar"));
  }
  return lines;
}

function PatientScreen({ persona, stage, said }: { persona: Persona; stage: Stage | null; said: SaidLine[] }) {
  const lines = stage ? chatLines(stage.id, said) : [];
  const firstNew = lines.findIndex((l) => stage && l.stage === stage.id);
  return (
    <div className="chat">
      <div className="chat-head">
        <div className="chat-avatar">🤖</div>
        <div>
          <div className="chat-title">Nitya Sahachar</div>
          <div className="chat-sub">{stage ? "online · madad kar rahi hai" : "online"}</div>
        </div>
      </div>

      {!stage ? (
        <div className="lock-middle">
          <PersonaHeader persona={persona} />
        </div>
      ) : (
        <div className="chat-body">
          <div className="chat-owner">
            {persona.icon} {persona.name}
          </div>
          {lines.map((l, i) => (
            <div
              key={i}
              className={`bubble ${l.from} ${l.stage === stage.id ? "new" : ""}`}
              style={{ animationDelay: `${l.stage === stage.id ? (i - firstNew) * 0.6 : 0}s` }}
            >
              {l.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
