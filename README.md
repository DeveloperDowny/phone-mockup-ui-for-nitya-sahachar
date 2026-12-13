# Nitya Sahachar · Phone Alert Mockups

A frontend-only Next.js demo. Five phones (Kaushalya, Family, Neighbours, NGO Care Giver, Hospital Emergency Ward) receive artificial alerts in three stages. There is no backend.

## Run

```bash
npm install
npm run dev
```

- `http://localhost:3000/` shows the five phones, best on a landscape screen.
- `http://localhost:3000/admin` lets you send the Stage 1, 2 or 3 alerts. Open both pages in the same browser.
- Shortcut on the phones page: press `1`, `2` or `3` to send a stage, and `0` to reset.

## Where things live

- `lib/scenario.ts`: all hardcoded content (messages, call order, medical details, chat bubbles, timing)
- `components/Phone.tsx`: the phone mockup
- `lib/sync.ts`: sync between the admin and phones pages (BroadcastChannel + localStorage)

## Screenshots

| Stage 1 | Stage 2 |
| --- | --- |
| ![Stage 1](docs/screenshots/stage1.png) | ![Stage 2](docs/screenshots/stage2.png) |
| **Stage 3** | **Admin** |
| ![Stage 3](docs/screenshots/stage3.png) | ![Admin](docs/screenshots/admin.png) |
