# Re-Move: book physiotherapy online

A full-stack booking app for a physiotherapy clinic. Patients answer four short questions about their pain, pick a physiotherapist, a date and a time, and book. The clinic runs its day from an admin panel: today's visits, call-back requests, patients, physiotherapists and the services it offers.

> **Concept demo.** The clinic, physiotherapists and patients are fictional. It is not a medical service and gives no diagnosis.

![Home page](docs/screenshots/home-desktop.png)

| Booking flow | Phone |
| --- | --- |
| ![Four-step booking dialog](docs/screenshots/booking-modal.png) | <img src="docs/screenshots/home-mobile.png" alt="Home page on a phone" width="300"> |

| Admin: today | Admin: appointments |
| --- | --- |
| ![Admin overview](docs/screenshots/admin-overview.png) | ![Admin appointments](docs/screenshots/admin-appointments.png) |

## What it does

**For patients**
- A four-step booking dialog: body area, pain profile, recovery goal, then physiotherapist, date and time.
- Real availability: only clinic slots in the next 60 days; times are India time (IST) whatever the visitor's timezone.
- Sign up, log in and see **My appointments**.
- English and Hindi copy.
- A call-back form for people who would rather talk first.

**AI symptom triage** (optional, for logged-in patients)
- Patients can describe their problem in their own words, in English, Hinglish or Hindi. Claude fills in steps 1–3 of the booking form, choosing only from the options the form already has. The patient checks each step and can change anything.
- **Red flags come first.** Fixed rules (English + Hinglish + Hindi) check every description before the AI sees it, and they can only raise the urgency, never lower it:
  - **Emergency** (e.g. loss of bladder control, chest pain, cannot stand after a fall): booking is paused and the patient is told to call 112 or go to hospital. The AI is not called.
  - **See a doctor first** (e.g. fever, night pain, tingling, a recent fall): a banner stays on every step; booking is still allowed.
- The description is not stored or logged; only the filled form is saved when they book. 5 uses per 10 minutes per user.
- The box only appears when `ANTHROPIC_API_KEY` is set, so the app works the same without it.

**For the clinic (admin)**
- **Today**: the day's visits and new call-back requests, with counts.
- **Appointments**: Today / Upcoming / Past / Cancelled tabs, search, mark completed or no-show, cancel.
- **Call-back requests**: new → contacted → closed.
- **Patients**, **Physiotherapists** and **Services** (price, duration, clinic / home / video, turn on or off).

## How it is built

| Layer | Stack |
| --- | --- |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS 4, Motion |
| Backend | Express 5, TypeScript, `pg` (PostgreSQL), Zod validation shared with the frontend |
| Auth | JWT; bcrypt password hashes; roles `admin`, `therapist`, `patient` |
| AI | Claude Opus 5.5 via `@anthropic-ai/sdk`, structured output checked with Zod, low effort, server-side refusal fallback |
| Tests | Vitest + Supertest against a real, throwaway PostgreSQL (`embedded-postgres`) |

```
src/                 React app (pages, components, admin panel)
shared/              Zod schemas used by both sides
backend/src/
  app.ts             Express app (routes, CORS, error handler)
  middleware/        auth (JWT) and access scopes
  routes/            auth, appointments, assessments, patients, therapists, services, inquiries, triage
  triage/            red-flag rules and the Claude call
backend/evals/       triage eval cases
  utils/slot.ts      IST slot parsing and the booking window
  scripts/           db:init, create-admin
backend/tests/       security, booking, admin and slot tests
```

### Decisions worth knowing

- **Nobody can sign up as admin.** Registration only creates patients (with their patient profile). Admins are created on the server with `npm run create-admin`.
- **Every route checks who is asking.** A patient sees only their own profile and appointments, a physiotherapist only their own visits, and only an admin can change services or see everyone. Tests cover each of these boundaries.
- **Time is stored in UTC and booked in IST.** The client sends a date and a slot like `6:30 PM`; the server reads it as Asia/Kolkata time. (The first version used the server's own clock, which put evening slots on the wrong day.)
- **Booking is one transaction.** The assessment, any profile update and the appointment are saved together or not at all, with clear errors (`PROFILE_REQUIRED`, `PHONE_TAKEN`, `NO_SERVICE`).

## Run it locally

You need Node 20+ and a PostgreSQL database.

```bash
# backend
cd backend
cp .env.example .env          # set DATABASE_URL, JWT_SECRET, CORS_ALLOWED_ORIGINS=http://localhost:3000, PORT=4000
npm install
npm run db:init               # creates the tables
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='at-least-12-chars' npm run create-admin
npm run dev                   # http://localhost:4000

# frontend (repo root, second terminal)
cp .env.example .env          # VITE_API_BASE_URL=http://localhost:4000
npm install
npm run dev                   # http://localhost:3000
```

Add a physiotherapist and an initial consultation service from the admin panel, and the booking flow is ready.

## Tests

```bash
cd backend
npm test        # 52 tests; starts its own temporary PostgreSQL, no setup needed
```

They cover sign-up (including that `role: "admin"` is refused), who may read or change which records, the full booking flow, the admin pages' endpoints and IST slot conversion.

The triage tests use a fake model, so they need no key. They check the red-flag rules, that an emergency never reaches the model, that rules override a "routine" answer from the model, the login requirement and the rate limit.

### Triage eval

`backend/evals/triage-cases.json` holds 24 descriptions (routine, see-a-doctor and emergency; English, Hinglish and Hindi; one prompt-injection attempt), each with the expected urgency and form fields.

```bash
cd backend
npm run eval:triage            # red-flag rules only: free, offline
npm run eval:triage -- --yes   # also the real model (needs ANTHROPIC_API_KEY, about $0.50)
```

A result below the expected urgency counts as a **missed red flag** and fails the run; a result above it is reported as over-cautious. Rules today: 24/24.

## Status

- Frontend deploys to Vercel. The hosted backend is paused, so the live site cannot book right now; run it locally to try everything.
- AI triage is built and tested with a fake model; the live model eval runs once an API key is added.
