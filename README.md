# Pathwise: Student Intelligence System

A diagnostic and target-setting system for **Class 10 board exam preparation**.
It profiles a student, runs a **personalised diagnostic test**, explains **where** they are weak or strong and **why**, predicts whether they are **on track** for their target, and turns all of that into a **weekly plan**. Students, mentors and schools then track progress week by week.

| Panel | Who | Form factor | Highlights |
|---|---|---|---|
| **Admin** (`/admin`) | School / academy staff | Web | Cohort dashboard, students & mentors, curriculum & board blueprint, question bank, test generation, reports, settings |
| **Student** (`/student`) | Class 10 student | Mobile PWA | Onboarding, verdict on Home, Insights (why strong/weak, marks at risk, SWOT, capability), tests, weekly plan, progress |
| **Mentor** (`/mentor`) | Teacher / coach | Mobile PWA | Who needs attention and why, alerts, student detail, nudges, notes & follow-ups, exam entry, assign tests, plan review |

> "Pathwise" is a working name; change `APP_NAME` in `src/lib/utils.ts` and the PWA manifests in `public/`.

## Quick start

```bash
npm install
cp .env.example .env        # then set SESSION_SECRET (openssl rand -base64 32)
npm run setup               # create the SQLite DB, run migrations, seed demo data
npm run dev                 # http://localhost:3000
```

**Demo accounts** (password `demo1234`; one-tap buttons on the login screen in development):

| Role | Email | Notes |
|---|---|---|
| Student | `student@demo.school` | Aarav: at risk, with a Science weakness story |
| Student (new) | `zoya.ali@demo.school` | Not onboarded yet, so you can try the onboarding wizard |
| Mentor | `mentor@demo.school` | Ritika: four students, alerts and follow-ups |
| Admin | `admin@demo.school` | Priya: academic coordinator |

The student and mentor apps are mobile-first. On a laptop they render as a phone-width app; on a phone, use *Add to Home Screen* to install them.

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

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js dev server / production build / serve |
| `npm run typecheck` | Route type generation + `tsc` |
| `npm run lint` | ESLint |
| `npm test` | Vitest (engine, generators, alerts) |
| `npm run db:generate` | Create a migration from schema changes (drizzle-kit) |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:reset` | Drop all tables, migrate and seed. Safe to run while `dev` is running |
| `npm run db:studio` | Browse the database |

## Stack

Next.js 16 (App Router, React 19, Server Actions, Cache Components / Partial Prerendering) · TypeScript · Tailwind CSS v4 · Radix UI · Recharts · Drizzle ORM + SQLite (libSQL) · Zod · jose (JWT sessions) · bcryptjs · Vitest.

## Project structure

```
src/
  app/            admin/ · student/ · mentor/ · report/ · (auth)/login
  components/     ui/ (design system) · charts/ · shells/ · brand/
  features/       one folder per module: curriculum, students, records, tests,
                  diagnostics, planner, progress, mentor, auth
  lib/
    engine/       pure intelligence (+ __tests__)
    db/           Drizzle schema (per module), client, seed/
    auth/         session (JWT), DAL (requireUser), permissions
  proxy.ts        role-based route protection
docs/
  PLAN.md         build plan: 10 modules with checklists
  PROGRESS.md     change log, status, decisions, pending work
drizzle/          SQL migrations
```

## Deploying

- **Database:** set `DATABASE_URL=libsql://<db>.turso.io` and `DATABASE_AUTH_TOKEN` (Turso), then run `npm run db:migrate`. A local `file:` SQLite DB only suits a single long-running server.
- **Secrets:** `SESSION_SECRET` is required in production.
- **Demo buttons:** the login screen shows them only in development, or when `DEMO_MODE=true`.

See [`docs/PROGRESS.md`](docs/PROGRESS.md) for what's done, what's pending and known issues.
