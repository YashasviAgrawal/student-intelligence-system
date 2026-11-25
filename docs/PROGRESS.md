# Progress Tracker

Tracks what has been built, what is in progress and what is pending, against [`PLAN.md`](./PLAN.md).
Update this file in the same commit as the work it describes.

**Status keys:** ✅ done · 🟡 in progress · ⏳ pending · ⚠️ blocked / needs decision

## Module status

| # | Module | Status | Notes |
|---|---|---|---|
| M01 | Foundation, Design System & Access | ✅ | Auth, RBAC proxy, UI kit, 3 shells, PWA manifests |
| M02 | Curriculum & Board Blueprint | ✅ | CBSE Class 10 blueprint (5 subjects, 58 chapters, 149 topics), editors, settings |
| M03 | Student Profile, Onboarding & Targets | ✅ | 5-step mobile onboarding, admin student/mentor management, 360° page |
| M04 | Academic Records | ✅ | Exam entry (admin dialog / mentor sheet), history timeline, Class 9 from onboarding |
| M05 | Question Bank & Personalised Test Generator | ⏳ | |
| M06 | Test Experience | ⏳ | |
| M07 | Diagnostic & Analysis Engine | ⏳ | |
| M08 | Weekly Targets & Improvement Plan | ⏳ | |
| M09 | Progress Tracking & Reports | ⏳ | |
| M10 | Mentor Workspace, Alerts & Interventions | ⏳ | |

## Change log

Newest first.

### 2026-11-25: M03 Student Profile & M04 Academic Records ✅
- ✅ Schema: `students`, `student_subjects` (self-rating, target), `study_profiles` (habits JSON), `exams`, `exam_results`; plus the M07 `analysis_snapshots` table so lists can show verdicts (migration `0002`)
- ✅ Student onboarding wizard (mobile): welcome → about you → Class 9 marks → self-rating → target (slider, CBSE grade, per-subject targets, aspiration) → study habits & resources
- ✅ Class 9 marks saved as the first exam in the history
- ✅ Student profile screen: mentor card (call / WhatsApp), subject targets, habits, exam history link, sign out
- ✅ Admin › Students: search, mentor and status filters, table with target/predicted/trend/status columns; add student → one-time temporary password
- ✅ Admin › Student 360°: header, exam history + "Record exam", mentor assignment, targets, habits (analysis section fills in with M07)
- ✅ Admin › Mentors: load and on-track mix per mentor, add mentor
- ✅ Exam entry form (dialog for admin, bottom sheet for mentor) with per-subject marks/max validation; mentors may only edit their own students
- ✅ Seed: 11 onboarded students across 7 performance archetypes with 4 exams each; 1 student left un-onboarded to try the wizard
- ✅ `db:reset` now drops tables in place so a running dev server keeps working

### 2026-11-25: M02 Curriculum & Board Blueprint ✅
- ✅ Schema: `subjects`, `chapters` (board weightage, difficulty, study hours), `topics` (importance, PYQ frequency), `settings` (migration `0001_m02_curriculum`)
- ✅ Seed: CBSE Class 10 Maths, Science, Social Science, English, Hindi B; every subject's weightage sums to 80
- ✅ Admin › Curriculum: subject cards with unit weight bars + validation badge, highest-stakes chapters, exam countdown
- ✅ Admin › Curriculum › Subject: units → chapters → topics; edit chapter (dialog), add/edit/delete topics
- ✅ Admin › Settings: academic calendar, performance bands (live preview), on-track verdict tolerances
- ✅ Shell nav reads the URL inside `<Suspense>`; per-route `loading.tsx` so every navigation is instant (Next 16 validation clean)

### 2026-11-25: M01 Foundation, Design System & Access ✅
- ✅ Design tokens (light/dark) in `globals.css`: brand indigo, status colors (strong/average/weak), validated subject palette, shadows, motion, aurora hero surface
- ✅ Fonts: Geist Sans/Mono (UI, numbers) + Instrument Serif (display accents), all bundled locally
- ✅ UI kit (`components/ui`): Button, Card, Badge, Input/Textarea/Select/Field, ChoiceGroup, Dialog, bottom Sheet, Menu, Tooltip, Tabs, Avatar, ProgressBar, Skeleton, EmptyState, Stat
- ✅ Charts: Ring (with target tick), Sparkline
- ✅ Drizzle + libSQL client, `users` schema, migration `0000_m01_users`, migrate/seed/reset scripts
- ✅ Auth: bcrypt passwords, signed JWT cookie (jose), Data Access Layer (`requireUser(role)`), `proxy.ts` role routing
- ✅ Login screen with brand story panel and one-tap demo accounts
- ✅ Admin shell (sidebar, search, theme toggle, user menu), Mobile shell (bottom tabs, safe areas, app bar) for student + mentor
- ✅ PWA manifests for student and mentor apps
- ✅ Seed: 1 admin, 3 mentors, 12 students (password `demo1234`)

### 2026-11-25: Project planning
- ✅ Analysed the handwritten notes and resolved their open questions (see PLAN §1)
- ✅ Wrote `docs/PLAN.md`: architecture, data model, scoring rules, design system, 10 modules with checklists
- ✅ Created this tracker
- ✅ Scaffolded Next.js 16.4 (App Router, TypeScript, Tailwind v4, Turbopack, Cache Components)

## Pending / next up

- M05 Question Bank & Personalised Test Generator
- PNG app icons (192/512/maskable) for the PWA manifests

## Decisions log

| Date | Decision | Reason |
|---|---|---|
| 2026-11-25 | Student and mentor "mobile apps" are installable PWAs from the same Next.js app | Single stack (Next.js) as requested; Capacitor wrap remains possible |
| 2026-11-25 | SQLite (libSQL) + Drizzle | Zero-setup local dev; Turso or Postgres in production |
| 2026-11-25 | Custom JWT cookie auth with roles | Small surface, no external auth service needed |
| 2026-11-25 | Keep Next 16 Cache Components on | It is the framework default going forward; authenticated content streams behind `<Suspense>` with layout-matched skeletons |

## Known issues / tech debt

_None yet._
