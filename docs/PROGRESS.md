# Progress Tracker

Tracks what has been built, what is in progress and what is pending, against [`PLAN.md`](./PLAN.md).
Update this file in the same commit as the work it describes.

**Status keys:** ✅ done · 🟡 in progress · ⏳ pending · ⚠️ blocked / needs decision

## Module status

| # | Module | Status | Notes |
|---|---|---|---|
| M01 | Foundation, Design System & Access | ✅ | Auth (cookie + bearer), RBAC, web UI kit, native app UI kit, app icons |
| M02 | Curriculum & Board Blueprint | ✅ | CBSE Class 10 blueprint (5 subjects, 58 chapters, 149 topics), editors, settings |
| M03 | Student Profile, Onboarding & Targets | ✅ | 5-step mobile onboarding, admin student/mentor management, 360° page |
| M04 | Academic Records | ✅ | Exam entry (admin dialog / mentor sheet), history timeline, Class 9 from onboarding |
| M05 | Question Bank & Personalised Test Generator | ✅ | 118 MCQs with misconception-tagged distractors, pure generator, admin bank + tests |
| M06 | Test Experience | ✅ | Mobile player: confidence, timer, flags, palette, autosave/resume, review |
| M07 | Diagnostic & Analysis Engine | ✅ | Pure engine + snapshots; Home verdict, Insights, admin 360° |
| M08 | Weekly Targets & Improvement Plan | ✅ | Pure plan generator; plan tab, mentor tasks/review, streaks |
| M09 | Progress Tracking & Reports | ✅ | Student progress, printable report, cohort dashboard, reports page |
| M10 | Mentor Workspace, Alerts & Interventions | ✅ | Alert rules, mentor app, notes & follow-ups, nudges, student inbox |
| R1 | Platform split: React Native app + admin-only web | ✅ | Expo app for students and mentors, `/api/v1` REST API, Neon Postgres |

**Quality gates (current):**
- Web + API: `npm run typecheck` ✅ · `npm run lint` ✅ · `npm test` ✅ (38 tests) · `npm run build` ✅
- Mobile (`mobile/`): `npx tsc --noEmit` ✅ · `npx expo lint` ✅ · `npx expo export` ✅ (Android + iOS Hermes bundles, web)
- Screens checked at 390×844 (app, light + dark) against the live API, and 1440×900 (admin)

## Change log

Newest first.

### 2026-11-28: R1 Native mobile app + admin-only web ✅
Fixes the platform split: only the admin panel is on the web; the student and mentor panels are a **React Native** app.
- ✅ **Database:** Postgres on **Neon** (user's migration `drizzle/0000_init_postgres.sql`); the app reads `DATABASE_URL`
- ✅ **Services:** onboarding, tests, planner, mentor and records logic moved out of Server Actions into `features/*/service.ts`, shared by the admin web and the API
- ✅ **REST API `/api/v1`** (33 route handlers): login/me, subjects, notifications; student home, profile, onboarding, insights, exams, tests (generate/start/take/answers/submit/result), plan (+ rebuild), progress; mentor today, roster, student detail, progress, notes, nudges, exams, assign test, plan tasks, review, rebuild; follow-ups
- ✅ **Auth for the app:** same JWT signer as the web, sent as `Authorization: Bearer`, 60-day TTL, role checks; admins are refused in the app, students/mentors are refused on the web (`/get-the-app`)
- ✅ **Shared contracts:** `src/lib/api/contracts.ts` (types only) imported by the app as `@contracts`
- ✅ **Web is admin-only:** removed `/student` and `/mentor` web routes, mobile shells and PWA-only components
- ✅ **Expo app (`mobile/`)**, Expo SDK 58 / React Native 0.88 / expo-router:
  - Design system: tokens (light/dark), Geist + Instrument Serif, Aurora gradient hero, glass tiles, cards, sheets, toasts, segmented control, chips, stepper, skeletons, empty/error states, haptics
  - Charts in SVG: score ring with target tick, sparkline, interactive line chart (touch crosshair), radar
  - Student: onboarding wizard, Home verdict + today's tasks, Insights (overview / subjects / board / SWOT), Tests, Test intro, **Test player** (server-synced timer, confidence chips, flag, palette, autosave, resume, auto-submit), Result with "why marks were lost", Plan (targets, day strip, tasks, recommendations), Progress, Exams, Notifications, Profile
  - Mentor: Today, Students (search + status filters), Alerts by urgency, Student detail (overview / plan / progress / notes) with Nudge, Note, Exam, Test, Add task and Review sheets; call guardian
  - Secure token storage (Keychain/Keystore via SecureStore), session restore, 401 handling
  - App icon, Android adaptive icon (incl. monochrome), splash
- ✅ Fixed during verification: the student layout fetched before the stored token was restored, and the resulting 401 signed the student out on every app launch. The client now only treats a 401 as an expired session when the request actually carried the current token, and the query waits for auth.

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
- ⏳ OTP login and push notifications via Expo Notifications (the `notify()` helper is the single hook; store Expo push tokens per user)
- ⏳ EAS Build profiles (`eas.json`) and store listings for Play Store / App Store; set the production `EXPO_PUBLIC_API_URL`
- ⏳ Bulk CSV import for students and exam marks
- ⏳ Subjective-answer uploads (photo) with assisted marking; AI question variants
- ⏳ Grow the question bank (aim: ≥ 15 questions per chapter so every diagnostic stays fresh)
- ⏳ Offline queue for test answers in the app (answers already autosave and resume when online)
- ⏳ Admin password reset / disable accounts UI

## Decisions log

| Date | Decision | Reason |
|---|---|---|
| 2026-11-25 | ~~Student and mentor "mobile apps" are installable PWAs from the same Next.js app~~ | Superseded 2026-11-28 |
| 2026-11-25 | ~~SQLite (libSQL) + Drizzle~~ | Superseded 2026-11-28 by Postgres (Neon) |
| 2026-11-25 | Custom JWT cookie auth with roles | Small surface, no external auth service needed |
| 2026-11-25 | Keep Next 16 Cache Components + Partial Prefetching on | Framework default going forward; authenticated content streams behind `<Suspense>` with layout-matched skeletons |
| 2026-11-25 | All "intelligence" lives in pure functions in `lib/engine` | Unit-testable, explainable, and can move to a background job later |
| 2026-11-25 | Wrong options carry a misconception + error type | Lets the engine explain *why* an answer was wrong, not just that it was |
| 2026-11-25 | Velocity comes from school-exam trends (snapshots as fallback) | MCQ test scores and exam percentages sit on different scales |
| 2026-11-28 | Student and mentor panels are one **React Native (Expo)** app; web is admin-only | Requirement: only the admin portal on the web, the rest a native mobile app |
| 2026-11-28 | Expo SDK 58 + expo-router, TanStack Query | Store-ready iOS/Android builds without maintaining native projects; file-based routes mirror the web structure |
| 2026-11-28 | Mobile talks to Next.js over a REST API (`/api/v1`) with Bearer JWTs | One server and one engine for both clients; tokens fit native apps better than cookies |
| 2026-11-28 | Business logic in feature services, called by both Server Actions and API routes | No duplicated rules between the admin web and the app |
| 2026-11-28 | Postgres on Neon (user's migration) | Managed Postgres that suits serverless deployment |
| 2026-11-28 | API types live in one dependency-free file shared with the app | Compile-time safety across the network boundary without a codegen step |

## Known issues / tech debt

- Times are computed in the server's local timezone (the greeting uses Asia/Kolkata). Pin `TZ=Asia/Kolkata` on the server, or make week boundaries timezone-aware.
- The app needs a reachable API URL: `EXPO_PUBLIC_API_URL` must be the computer's LAN IP (not `localhost`) when testing on a physical phone, and `http://10.0.2.2:3000` on the Android emulator.
- Release builds need HTTPS for the API (iOS ATS / Android cleartext rules); local development over plain HTTP works in Expo Go and dev builds.
- `npx expo install` and the Expo docs were unreachable from the build container, so package versions were pinned from `expo/bundledNativeModules.json`; run `npx expo install --check` once on a normal network.
- Not yet run on a physical device or simulator from this environment; verified via TypeScript, ESLint, Metro bundles for Android/iOS and the web build in a 390×844 browser.
- The question bank is a starter set (118 questions); repeated tests will start reusing questions until it grows.
- The cohort dashboard computes aggregates on request; add caching (`"use cache"` + tags) once cohorts reach the hundreds.
