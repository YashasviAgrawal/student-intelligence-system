# Progress Tracker

Tracks what has been built, what is in progress and what is pending, against [`PLAN.md`](./PLAN.md).
Update this file in the same commit as the work it describes.

**Status keys:** ✅ done · 🟡 in progress · ⏳ pending · ⚠️ blocked / needs decision

## Module status

| # | Module | Status | Notes |
|---|---|---|---|
| M01 | Foundation, Design System & Access | ✅ | Auth, RBAC proxy, UI kit, 3 shells, PWA manifests + icons |
| M02 | Curriculum & Board Blueprint | ✅ | CBSE Class 10 blueprint (5 subjects, 58 chapters, 149 topics), editors, settings |
| M03 | Student Profile, Onboarding & Targets | ✅ | 5-step mobile onboarding, admin student/mentor management, 360° page |
| M04 | Academic Records | ✅ | Exam entry (admin dialog / mentor sheet), history timeline, Class 9 from onboarding |
| M05 | Question Bank & Personalised Test Generator | ✅ | 118 MCQs with misconception-tagged distractors, pure generator, admin bank + tests |
| M06 | Test Experience | ✅ | Mobile player: confidence, timer, flags, palette, autosave/resume, review |
| M07 | Diagnostic & Analysis Engine | ✅ | Pure engine + snapshots; Home verdict, Insights, admin 360° |
| M08 | Weekly Targets & Improvement Plan | ✅ | Pure plan generator; plan tab, mentor tasks/review, streaks |
| M09 | Progress Tracking & Reports | ✅ | Student progress, printable report, cohort dashboard, reports page |
| M10 | Mentor Workspace, Alerts & Interventions | ✅ | Alert rules, mentor app, notes & follow-ups, nudges, student inbox |

**Quality gates (current):** `npm run typecheck` ✅ · `npm run lint` ✅ · `npm test` ✅ (38 tests) · `npm run build` ✅ (every route partially prerendered) · screens checked at 390×844 and 1440×900, light and dark.

## Change log

Newest first.

### 2026-11-25: M09 Progress & Reports, M10 Mentor Workspace ✅
- ✅ Student **Progress**: predicted vs current vs target over time, "what changed" diff (subjects and chapters), exam trends by subject, chapter mastery map, plan consistency bars
- ✅ **Printable progress report** `/report/:studentId` (admin, own mentor, the student). A4 print styles, parent-friendly copy
- ✅ **Admin dashboard**: KPIs, on-track mix, subject strength distribution, costliest chapters cohort-wide, cohort trend, high-severity attention list
- ✅ **Admin › Reports**: printable cohort summary with a link to every report
- ✅ `lib/engine/alerts.ts` (pure, tested): off track, score drop ≥ 5, no test in 14 days, plan < 40%, anxiety
- ✅ **Mentor app**: Today (status mix, follow-ups due, needs attention, recent tests), Students (filters), Alerts (by urgency), Student detail (verdict, focus subjects with reasons, plan with add/remove/review, notes timeline, exams, report), Profile
- ✅ Mentor actions as bottom sheets: **Nudge** (templates), **Note** (session / observation / parent call + follow-up date), **Exam marks**, **Assign test**
- ✅ Student **Notifications** inbox with mark-all-read; bell with unread dot on Home
- ✅ Seed: mentor notes, follow-ups due today, inbox messages; analyses now run after each simulated submission
- ✅ PNG app icons (192 / 512 / maskable / apple-touch) for the PWAs; README rewritten

### 2026-11-25: M07 screens & M08 Weekly Plan ✅
- ✅ Insight blocks: verdict hero (level, predicted vs target ring, pace, weeks left, "is current effort enough?"), subject strip, evidence-backed reason lists, marks at risk, priority matrix, SWOT grid, effort check, capability radar
- ✅ Student **Home**: greeting, verdict, today's tasks, subjects, marks at risk, next test; diagnostic CTA for new students
- ✅ Student **Insights**: Overview / Subjects / Board / SWOT tabs
- ✅ Admin **Student 360°**: full analysis, plan, notes, report and assign-test buttons
- ✅ `lib/engine/plan-generator.ts` (pure, tested): 3–4 targets, error-type-shaped tasks, budget fit to study hours, recommendations in **Study habits · Resources · Strategy**
- ✅ Schema `weekly_plans`, `plan_tasks` (migration `0004`); plan auto-generated each week; task toggle; rebuild from latest analysis
- ✅ Student **Plan**: focus card, live target progress, day strip, task checklist with reasons, recommendations, streak

### 2026-11-25: M05 Question Bank, M06 Test Experience, M07 Engine ✅
- ✅ Schema `questions`, `tests`, `test_questions`, `attempts`, `attempt_answers` (+ `mentor_notes`, `notifications` for M10) (migration `0003`)
- ✅ 118 board-style questions across all subjects; every wrong option tagged with a misconception and error type
- ✅ `lib/engine/test-generator.ts` (pure, tested) with a plain-language personalisation log
- ✅ `lib/engine/analyze.ts` (pure, tested): bands, smoothed chapter mastery, error taxonomy, why weak / why strong, marks at risk, priority matrix, SWOT, Learning Capability Index, velocity, prediction, verdict
- ✅ Snapshots stored on every test submission / exam / onboarding (`analysis_snapshots`)
- ✅ Student tests list, intro ("how this test was made for you"), **test player** (confidence, timer, flag, palette, autosave, resume, auto-submit), **result** with error breakdown and answer review
- ✅ Admin **Question bank** (filters, misconception-aware editor, accuracy stats, active/draft) and **Tests** (multi-student personalised generation)
- ✅ Seed simulates each archetype's test behaviour (careless, overconfident, anxious…) deterministically

### 2026-11-25: M03 Student Profile & M04 Academic Records ✅
- ✅ Schema: `students`, `student_subjects` (self-rating, target), `study_profiles` (habits JSON), `exams`, `exam_results`; plus `analysis_snapshots` (migration `0002`)
- ✅ Onboarding wizard (mobile): welcome → about you → Class 9 marks → self-rating → target (slider, CBSE grade, per-subject targets, aspiration) → study habits & resources
- ✅ Class 9 marks become the first exam in the history
- ✅ Student profile: mentor card (call / WhatsApp), subject targets, habits, exam history, sign out
- ✅ Admin › Students (search, mentor/status filters, target/predicted/trend/status), add student with one-time temporary password
- ✅ Admin › Mentors (load and on-track mix), add mentor; mentor assignment
- ✅ Exam entry (dialog / bottom sheet) with validation; mentors may only edit their own students
- ✅ `db:reset` drops tables in place so a running dev server keeps working

### 2026-11-25: M02 Curriculum & Board Blueprint ✅
- ✅ Schema: `subjects`, `chapters`, `topics`, `settings` (migration `0001`)
- ✅ CBSE Class 10 seed; each subject's weightage sums to 80
- ✅ Curriculum overview, subject blueprint editor (chapters and topics), Settings (calendar, bands with live preview, verdict tolerances)
- ✅ Shell navigation reads the URL inside `<Suspense>`; per-route `loading.tsx` (Next 16 instant-navigation clean)

### 2026-11-25: M01 Foundation, Design System & Access ✅
- ✅ Design tokens (light/dark), validated subject palette, status colours, shadows, motion, aurora hero surface
- ✅ Fonts bundled locally: Geist Sans/Mono + Instrument Serif
- ✅ UI kit and charts (Ring, Sparkline, TrendChart, CapabilityRadar)
- ✅ Drizzle + libSQL, migrations, seed runner; JWT cookie auth, Data Access Layer, `proxy.ts` role routing
- ✅ Login with brand story and demo accounts; admin web shell; student and mentor mobile shells; PWA manifests

### 2026-11-25: Project planning
- ✅ Analysed the notes and resolved their open questions (PLAN §1)
- ✅ `docs/PLAN.md` (architecture, data model, scoring rules, design system, 10 modules) and this tracker
- ✅ Scaffolded Next.js 16.4

## Pending / next up

Not part of the 10 modules; candidates for the next phase (see PLAN §8):
- ⏳ Parent portal / weekly WhatsApp or email digest of the report
- ⏳ OTP login and Web Push notifications (the `notify()` helper is the single hook)
- ⏳ Capacitor wrapper for Play Store / App Store builds of the two PWAs
- ⏳ Bulk CSV import for students and exam marks
- ⏳ Subjective-answer uploads (photo) with assisted marking; AI question variants
- ⏳ Grow the question bank (aim: ≥ 15 questions per chapter so every diagnostic stays fresh)
- ⏳ Offline support (service worker) for the test player
- ⏳ Admin password reset / disable accounts UI

## Decisions log

| Date | Decision | Reason |
|---|---|---|
| 2026-11-25 | Student and mentor "mobile apps" are installable PWAs from the same Next.js app | Single stack (Next.js) as requested; Capacitor wrap remains possible |
| 2026-11-25 | SQLite (libSQL) + Drizzle | Zero-setup local dev; Turso (same driver) or Postgres in production |
| 2026-11-25 | Custom JWT cookie auth with roles | Small surface, no external auth service needed |
| 2026-11-25 | Keep Next 16 Cache Components + Partial Prefetching on | Framework default going forward; authenticated content streams behind `<Suspense>` with layout-matched skeletons |
| 2026-11-25 | All "intelligence" lives in pure functions in `lib/engine` | Unit-testable, explainable, and can move to a background job later |
| 2026-11-25 | Wrong options carry a misconception + error type | Lets the engine explain *why* an answer was wrong, not just that it was |
| 2026-11-25 | Velocity comes from school-exam trends (snapshots as fallback) | MCQ test scores and exam percentages sit on different scales |
| 2026-11-25 | Local SQLite uses the default rollback journal (not WAL) | WAL corrupted the file when the dev server and seed scripts wrote concurrently |

## Known issues / tech debt

- Times are computed in the server's local timezone (the greeting uses Asia/Kolkata). Pin `TZ=Asia/Kolkata` on the server, or make week boundaries timezone-aware.
- A local `file:` database is for single-server use; use Turso or another hosted database when deploying serverless.
- The question bank is a starter set (118 questions); repeated tests will start reusing questions until it grows.
- The cohort dashboard computes aggregates on request; add caching (`"use cache"` + tags) once cohorts reach the hundreds.
