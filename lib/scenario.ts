// All demo content is hardcoded here. The alerts are artificial.

export type PersonaId = "patient" | "family" | "neighbours" | "ngo" | "hospital";
export type StageId = 1 | 2 | 3;

export interface Persona {
  id: PersonaId;
  name: string;
  subtitle: string;
  icon: string;
  accent: string;
}

export const PERSONAS: Persona[] = [
  { id: "patient", name: "Kaushalya", subtitle: "Elderly · 72 yrs", icon: "👵", accent: "#8b5cf6" },
  { id: "family", name: "Family", subtitle: "Beta · Rohit", icon: "👨‍👩‍👦", accent: "#2563eb" },
  { id: "neighbours", name: "Neighbours", subtitle: "Sharma ji · Ghar no. 15", icon: "🏘️", accent: "#0d9488" },
  { id: "ngo", name: "NGO Care Giver", subtitle: "Sahachar Seva Trust", icon: "🤝", accent: "#d97706" },
  { id: "hospital", name: "Hospital Emergency Ward", subtitle: "District Hospital, Jalna", icon: "🏥", accent: "#dc2626" },
];

export const PATIENT = {
  name: "Kaushalya Devi",
  age: 72,
  gender: "F",
  bloodGroup: "B+",
  abhaId: "91-4827-6315-0942",
  abhaAddress: "kaushalya.devi@abdm",
  history: [
    "Right knee replacement (TKR) · Mar 2026",
    "High BP (Hypertension) · since 2014",
    "Medicine: Amlodipine 5 mg, roz subah",
  ],
  allergies: "No known allergies",
  location: "Ghar no. 14, Mantha Road, Jalna 431203",
};

/** Fallback symptoms for the admin page. Live alerts bring their own from the main app. */
export const SYMPTOMS = ["Seene mein dard", "Saans phool rahi hai", "Paseena aa raha hai"];

export type Extra = "abha" | "history" | "location";

export interface StageBehaviour {
  message: string;
  showSymptoms: boolean;
  questions: string[];
  extras: Extra[];
}

export interface Stage {
  id: StageId;
  title: string;
  trigger: string;
  /** Order in which phones ring. Phones not listed stay idle. */
  order: PersonaId[];
  behaviour: Partial<Record<PersonaId, StageBehaviour>>;
}

const s1Base = { message: "Kaushalya ko kisiki madad chahiye", showSymptoms: true, questions: [] };
const s2Base = { message: "Emergency: Doctor ki jarurat hai", showSymptoms: true, questions: ["Is she safe?", "Should I call doctor?"] };
const s3Base = { message: "Emergency: Doctor ko inform kar diya hai", showSymptoms: true, questions: ["Should I cancel?"] };

export const STAGES: Stage[] = [
  {
    id: 1,
    title: "Help needed",
    trigger: "Alert: an elderly lady needs help",
    order: ["family", "neighbours", "ngo"],
    behaviour: {
      family: { ...s1Base, extras: [] },
      neighbours: { ...s1Base, extras: [] },
      ngo: { ...s1Base, extras: ["abha", "history", "location"] },
    },
  },
  {
    id: 2,
    title: "Doctor needed",
    trigger: "Alert: she needs a doctor's attention",
    order: ["family", "neighbours", "ngo"],
    behaviour: {
      family: { ...s2Base, extras: [] },
      neighbours: { ...s2Base, extras: [] },
      ngo: { ...s2Base, extras: ["abha", "history"] },
    },
  },
  {
    id: 3,
    title: "No reply · Hospital informed",
    trigger: "No one confirmed she is okay. Wait time is over.",
    order: ["family", "neighbours", "ngo", "hospital"],
    behaviour: {
      family: { ...s3Base, extras: [] },
      neighbours: { ...s3Base, extras: [] },
      ngo: { ...s3Base, extras: ["abha", "history", "location"] },
      hospital: { ...s3Base, extras: ["abha", "history", "location"] },
    },
  },
];

export interface ChatLine {
  from: "her" | "sahachar";
  text: string;
  stage: StageId;
}

/** What Kaushalya sees on her own phone. Earlier stages stay as history. */
export const CHAT: ChatLine[] = [
  { stage: 1, from: "her", text: "Mujhe chakkar aa raha hai 😟" },
  { stage: 1, from: "her", text: "Khadi nahi ho pa rahi" },
  { stage: 1, from: "sahachar", text: "Aap aaram se baith jaiye. Main parivaar aur padosiyon ko bata raha hoon." },
  { stage: 2, from: "her", text: "Seene mein dard ho raha hai" },
  { stage: 2, from: "her", text: "Saans phool rahi hai, paseena bhi aa raha hai" },
  { stage: 2, from: "sahachar", text: "Doctor ki zaroorat hai. Main sabko call kar raha hoon. Hiliye mat." },
  { stage: 3, from: "sahachar", text: "Kisi ne jawab nahi diya. Maine doctor ko inform kar diya hai 🏥" },
  { stage: 3, from: "sahachar", text: "Madad aa rahi hai. Darwaza khula rakhiye agar ho sake." },
];

/** Timing (ms) */
export const RING_GAP = 1500;
export const RING_DURATION = 7000;
/** Stage 2 with no Yes/No tap for this long becomes stage 3 (hospital informed). */
export const ESCALATE_AFTER = 20000;
