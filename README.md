# Nitya Sahachar · Phone Alert Mockups

A Next.js demo. Five phones (Kaushalya, Family, Neighbours, NGO Care Giver, Hospital Emergency Ward) show the Nitya Sahachar alert flow in three stages.

Alerts and symptoms come live from the Nitya Sahachar main app (the voice agent). Everything else (names, ABHA ID, history, messages) is hardcoded.

## Live alerts

The main app posts what the elder said to `POST /api/alert`:

```json
{ "stage": 2, "symptoms": ["Seene mein dard", "Saans phool rahi hai"], "said": "सीने में दर्द हो रहा है" }
```

- Stage 1: she asks for help, or says she is dizzy or fell. Stage 2: chest pain, breathlessness, sweating or fainting.
- An alert only moves up. Symptoms and her words add up across messages.
- Stage 2 shows a 30-second countdown. If nobody taps Yes or No on a phone, it becomes stage 3 (hospital informed).
- `{ "stage": null }` resets all phones.

The state lives in one Supabase row (table `nitya_mockup_state`). Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (see `.env.example`; for local runs put them in `.env.local`).

## Run

```bash
npm install
npm run dev
```

- `http://localhost:3000/` shows the five phones, best on a landscape screen.
- `http://localhost:3000/admin` lets you send the Stage 1, 2 or 3 alerts by hand, as a backup with the hardcoded symptoms.
- Shortcut on the phones page: press `1`, `2` or `3` to send a stage, and `0` to reset.

## Where things live

- `lib/scenario.ts`: all hardcoded content (messages, call order, medical details, chat bubbles, timing)
- `components/Phone.tsx`: the phone mockup
- `lib/sync.ts`: the phones page follows `/api/alert` (with BroadcastChannel as a backup)
- `lib/live.ts` and `app/api/alert/route.ts`: the webhook and the live state

## Screenshots

| Stage 1 | Stage 2 |
| --- | --- |
| ![Stage 1](docs/screenshots/stage1.png) | ![Stage 2](docs/screenshots/stage2.png) |
| **Stage 3** | **Admin** |
| ![Stage 3](docs/screenshots/stage3.png) | ![Admin](docs/screenshots/admin.png) |
