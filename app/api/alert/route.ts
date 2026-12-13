// Webhook for the Nitya Sahachar main app, and the live state for the phones page.
//
// POST /api/alert   { "stage": 1 | 2 | 3, "symptoms": ["Seene mein dard"], "said": "what she said",
//                    "replies": ["what Sahachar replied"], "note": "📴 Call kat gayi" }
// GET  /api/alert   → current state

import { NextResponse } from "next/server";
import { apply, load, save, view, type AlertInput } from "@/lib/live";

export const dynamic = "force-dynamic";

const STAGES = [1, 2, 3];

export async function GET() {
  try {
    const { state, now } = await load();
    return NextResponse.json(view(state, now), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let input: AlertInput;
  try {
    input = (await req.json()) as AlertInput;
  } catch {
    return NextResponse.json({ error: "Send JSON" }, { status: 400 });
  }
  const stageOk = input.stage === null || input.stage === undefined || STAGES.includes(input.stage);
  if (!stageOk || (input.stage === undefined && input.action !== "respond")) {
    return NextResponse.json({ error: "stage must be 1, 2, 3 or null" }, { status: 400 });
  }
  if (input.symptoms !== undefined && !Array.isArray(input.symptoms)) {
    return NextResponse.json({ error: "symptoms must be a list of strings" }, { status: 400 });
  }
  input.symptoms = (input.symptoms ?? []).filter((s) => typeof s === "string").slice(0, 8);
  if (input.said !== undefined && typeof input.said !== "string") input.said = undefined;
  if (input.said) input.said = input.said.slice(0, 300);
  input.replies = (Array.isArray(input.replies) ? input.replies : [])
    .filter((r) => typeof r === "string" && r.trim())
    .slice(0, 6)
    .map((r) => r.slice(0, 300));
  if (input.note !== undefined && typeof input.note !== "string") input.note = undefined;
  if (input.note) input.note = input.note.slice(0, 200);
  input.alertId = typeof input.alertId === "string" ? input.alertId.slice(0, 40) : undefined;
  input.resolved = input.resolved === true;
  input.safe = input.safe === true;

  try {
    const { state, now } = await load();
    const next = apply(state, input, now);
    await save(next);
    return NextResponse.json(view(next, now));
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
