# Pathwise: Student Intelligence System

A diagnostic and target-setting system for **Class 10 board exam preparation**.
It profiles a student, runs a **personalised diagnostic test**, explains **where** they are weak or strong and **why**, predicts whether they are **on track** for their target, and turns all of that into a **weekly plan**. Students, mentors and schools then track progress week by week.

| Panel | Who | Runs on | Highlights |
|---|---|---|---|
| **Admin** | School / academy staff | **Web** (Next.js, `/admin`) | Cohort dashboard, students & mentors, curriculum & board blueprint, question bank, test generation, reports, settings |
| **Student** | Class 10 student | **Mobile app** (React Native / Expo, iOS + Android) | Onboarding, verdict on Home, Insights (why strong/weak, marks at risk, SWOT), tests with confidence capture, weekly plan, progress |
| **Mentor** | Teacher / coach | **Mobile app** (same app, mentor role) | Who needs attention and why, alerts, student detail, nudges, notes & follow-ups, exam entry, assign tests, plan review |

```
mobile/ (Expo app: students + mentors) ──HTTPS, Bearer JWT──▶ Next.js /api/v1 ─┐
                                                                                ├─▶ services → lib/engine → Postgres (Neon)
Admin web console (Next.js /admin) ──────Server Actions────────────────────────┘
```

> "Pathwise" is a working name; change `APP_NAME` in `src/lib/utils.ts` and `mobile/src/lib/format.ts`, and `name` in `mobile/app.json`.

## Quick start

### 1. Server: admin web + API

```bash
npm install
cp .env.example .env        # set DATABASE_URL (Neon) and SESSION_SECRET (openssl rand -base64 32)
npm run setup               # drop tables, run migrations, seed demo data. Dev databases only!
npm run dev                 # http://localhost:3000 (admin console + /api/v1)
```

### 2. Mobile app: students + mentors

```bash
cd mobile
npm install
cp .env.example .env        # EXPO_PUBLIC_API_URL = where the server above is reachable
npx expo start              # scan the QR code with Expo Go, or press a / i for an emulator
```

`EXPO_PUBLIC_API_URL` must be reachable **from the phone**: use your computer's LAN IP (e.g. `http://192.168.1.20:3000`) on a real device, `http://10.0.2.2:3000` on the Android emulator, and `http://localhost:3000` on the iOS simulator or web.

**Demo accounts** (password `demo1234`):

| Role | Email | Where | Notes |
|---|---|---|---|
| Student | `student@demo.school` | App | Aarav: off track, with a Science weakness story |
| Student (new) | `zoya.ali@demo.school` | App | Not onboarded yet, so you can try the onboarding wizard |
| Mentor | `mentor@demo.school` | App | Ritika: four students, alerts and follow-ups |
| Admin | `admin@demo.school` | Web | Priya: academic coordinator |

The app shows one-tap Student / Mentor demo buttons in development (or with `EXPO_PUBLIC_DEMO=true`). The web login shows the admin demo button in development (or with `DEMO_MODE=true`). Students and mentors who sign in on the web are pointed to the app; admins are pointed to the web from the app.

## How the intelligence works

All the "thinking" is in pure, unit-tested TypeScript in `src/lib/engine/` (no DB, no React):

| File | What it does |
|---|---|
| `test-generator.ts` | Builds a personalised test: allocates questions by **board weightage × uncertainty × weakness**, aims difficulty at the student's level, mixes thinking skills, avoids recently seen questions, and logs *why* in plain language. |
| `analyze.ts` | The diagnostic engine. It produces subject scores and bands, smoothed chapter mastery, and an **error type** for every answer (confident-but-wrong = misconception, guess = concept gap, too fast = careless, end-of-test = time pressure). From those it derives **evidence-backed reasons** for why each subject is weak or strong, **marks at risk**, the **board priority matrix**, **SWOT** (current vs future problems), a **Learning Capability Index**, velocity, the **predicted board %** and the **on-track verdict** ("is current effort enough?"). |
| `plan-generator.ts` | Turns an analysis into **weekly targets** and **tasks**. Each task is shaped by the student's dominant error type and sized to their real study hours. It also writes recommendations in three groups: **Study habits · Resources · Strategy**. |
| `alerts.ts` | Mentor alert rules: off track, score drop, inactivity, skipped plan, anxiety. |

The rules and thresholds are documented in [`docs/PLAN.md` §3](docs/PLAN.md#3-the-intelligence-scoring-rules-m07) and are editable in **Admin › Settings**.

## Scripts

**Server (repo root)**

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js dev server / production build / serve |
| `npm run typecheck` | Route type generation + `tsc` |
| `npm run lint` | ESLint |
| `npm test` | Vitest (engine, generators, alerts) |
| `npm run db:generate` | Create a migration from schema changes (drizzle-kit) |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:reset` / `setup` | Drop all tables, migrate and seed (destructive: dev databases only) |
| `npm run db:studio` | Browse the database |

**App (`mobile/`)**

| Command | Purpose |
|---|---|
| `npx expo start` | Dev server (Expo Go, emulators, web) |
| `npm run android` / `ios` / `web` | Start straight into a platform |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `expo lint` |
| `npm run export:android` / `export:ios` | Production JS bundles (checks the app compiles for each platform) |

## API

The app uses a versioned REST API under `/api/v1` (JSON, `Authorization: Bearer <token>` from `POST /api/v1/auth/login`). Request and response types live in [`src/lib/api/contracts.ts`](src/lib/api/contracts.ts) and are imported by the app as `@contracts`, so a breaking change fails the app's typecheck. Every route validates its input with Zod and checks the caller's role; mentors can only reach their own students.

## Stack

**Server / admin web:** Next.js 16 (App Router, React 19, Server Actions, Cache Components) · TypeScript · Tailwind CSS v4 · Radix UI · Recharts · Drizzle ORM + **Postgres (Neon)** · Zod · jose (JWT) · bcryptjs · Vitest.

**Mobile app:** React Native 0.88 · Expo SDK 58 · expo-router · TanStack Query · react-native-svg · expo-secure-store · expo-haptics · expo-blur · expo-linear-gradient · lucide-react-native · Geist + Instrument Serif.

## Project structure

```
src/                Next.js: admin web + API
  app/              admin/ · report/ · (auth)/login · get-the-app/ · api/v1/
  components/       ui/ (design system) · charts/ · shells/ · brand/
  features/         one folder per module: services (shared by web + API), queries, admin UI
  lib/
    api/            contracts (shared types), http helpers, mappers, read models
    engine/         pure intelligence (+ __tests__)
    db/             Drizzle schema (Postgres), client, seed/
    auth/           session (JWT cookie + bearer), DAL, permissions
  proxy.ts          admin route protection + CORS for /api/v1
mobile/             Expo React Native app (students + mentors)
  src/app/          expo-router screens: login, (student)/…, (mentor)/…
  src/features/     insights, plan, tests (player), onboarding, mentor sheets
  src/ui/ charts/ theme/ lib/
docs/
  PLAN.md           build plan: architecture, 10 modules + R1 platform split, checklists
  PROGRESS.md       change log, status, decisions, pending work
drizzle/            Postgres migrations
```

## Deploying

- **Database:** set `DATABASE_URL` to the Neon **pooled** connection string (`sslmode=require`) and run `npm run db:migrate`.
- **Server:** deploy the Next.js app (e.g. Vercel). `SESSION_SECRET` is required; the same secret signs admin cookies and app tokens.
- **App:** set `EXPO_PUBLIC_API_URL` to the deployed HTTPS URL, then build with EAS (`eas build -p android` / `-p ios`) and submit to the stores. Release builds need HTTPS.
- **Demo buttons:** hidden in production unless `DEMO_MODE=true` (web) / `EXPO_PUBLIC_DEMO=true` (app).

See [`docs/PROGRESS.md`](docs/PROGRESS.md) for what's done, what's pending and known issues.
