# Student Intelligence System: Build Plan

> A diagnostic and target-setting system for Class 10 board exam preparation.
> The system profiles a student, runs a personalised diagnostic test, explains **where** the student is weak or strong and **why**, and turns that into a **weekly plan**. It tracks whether the student is **on track** for the target.

Progress against this plan is tracked in [`PROGRESS.md`](./PROGRESS.md). **Status: all 10 modules built** (checklists below are ticked; follow-ups live in PROGRESS.md).

---

## 1. Reading the notes: what we are building

The handwritten notes describe a loop with four stages:

```
 ┌────────────┐    ┌──────────────────┐    ┌────────────────────┐    ┌──────────────────────┐
 │ 1. PROFILE │ →  │ 2. PERSONALISED  │ →  │ 3. ANALYSIS         │ →  │ 4. OUTPUT             │
 │ past data, │    │    TEST          │    │ why strong/weak,    │    │ on-track verdict,     │
 │ target     │    │ knowledge+habits │    │ marks at risk, SWOT,│    │ weekly targets,       │
 └────────────┘    └──────────────────┘    │ capability, board   │    │ habits/resources/     │
        ▲                                   └────────────────────┘    │ strategy              │
        │                                                             └──────────┬───────────┘
        └──────────────── progress is re-measured every week ◄──────────────────┘
```

| Note item | Where it lives in the system |
|---|---|
| Basic details, Class 9 marks, Class 10 exams (UT, half-yearly…) | **M03** Student Profile + **M04** Academic Records |
| Weak vs strong subjects, subject-level rating | **M07** Analysis Engine (computed), with self-rating captured in **M03** |
| Target (marks/grade aimed for) | **M03** onboarding, used by **M07** verdict and **M08** plan |
| ① Why strong / why weak | **M07** root-cause analysis from answer behaviour + study habits |
| ② Areas where marks are likely lost | **M07** "marks at risk" = board weightage × (1 − mastery) |
| ③ SWOT: current vs future problems | **M07** SWOT: Weaknesses = now, Threats = later |
| ④ Learning capability | **M07** Learning Capability Index (6 dimensions) |
| ⑤ Board intelligence analysis | **M02** board blueprint (weightage, PYQ frequency) + **M07** priority matrix |
| "Week (Target)" / "Weak (Target)" | **M08** weekly targets that focus on weak areas (both readings are covered) |
| Study habits, Resources, Strategy (blue notes) | Collected in **M03** (habits questionnaire); returned as the three sections of recommendations in **M08** |
| "Level / on track / is current effort enough?" | **M07** verdict card: level, on-track status, required vs current pace |

### Open questions from the notes, resolved

| Question | Decision |
|---|---|
| What does the student/parent actually receive? | (a) Insights screen in the student app, (b) weekly plan with tasks, (c) printable progress report (for parents), (d) mentor and admin dashboards. |
| How are weak / average / strong decided? | Configurable bands (default: **Weak < 60%**, **Average 60–79%**, **Strong ≥ 80%**), plus a *target gap* flag: a subject more than 10 points below its target counts as a focus subject even if its band is "Average". |
| How are "learning capability" and "why weak" measured? | From **answer behaviour** (correctness × confidence × time taken × question skill level × misconception tags on distractors) together with the **habits questionnaire**. Marks alone are not enough, as the notes say. |
| "Week" or "Weak"? | Both: the plan is **weekly**, and each week's targets come from the **weak** areas. |
| Who uses it? | **Admin** (web): school/academy staff who manage curriculum, question bank, students and mentors. **Student** (mobile). **Mentor** (mobile): teacher or coach who owns a group of students. Parents get a shareable report (a full parent app is future scope). |

---

## 2. Architecture

> **Revised 2026-11-28.** Only the admin panel is a website. The student and mentor panels are a **native React Native app** (Expo) that talks to the Next.js server over a REST API. The database moved from SQLite to **Postgres (Neon)**. The earlier PWA approach is retired.

```
 ┌──────────────────────────────┐        ┌──────────────────────────────────┐
 │  Pathwise mobile app (Expo)  │        │  Admin web console (Next.js)     │
 │  React Native · iOS/Android  │        │  /admin/* · cookie session       │
 │  Student tabs | Mentor tabs  │        └───────────────┬──────────────────┘
 └──────────────┬───────────────┘                        │ Server Components /
                │ HTTPS · Bearer JWT                     │ Server Actions
                ▼                                        ▼
 ┌─────────────────────────────────────────────────────────────────────────┐
 │  Next.js server: /api/v1 REST route handlers → feature services        │
 │  → lib/engine (pure analysis, test & plan generators, alerts)          │
 └───────────────────────────────────┬─────────────────────────────────────┘
                                     ▼
                       Postgres (Neon) via Drizzle ORM
```

### 2.1 Stack

| Layer | Choice | Why |
|---|---|---|
| Admin web + API | **Next.js 16** (App Router, React 19, Server Components, Server Actions, Cache Components, route handlers) | Admin console and the mobile API share one server, one set of services and one engine. |
| Mobile app | **React Native 0.88 + Expo SDK 58**, expo-router (file-based routes), TanStack Query, react-native-svg, expo-secure-store, expo-haptics, expo-blur | Real native app for iOS and Android from one TypeScript codebase; Expo builds store binaries (EAS) without native project upkeep. |
| Language | TypeScript (strict) on both sides; API types shared through `src/lib/api/contracts.ts` | The app and the server can't drift apart silently. |
| Styling | Web: **Tailwind CSS v4** + CSS-variable tokens. App: typed token theme (`mobile/src/theme`), light + dark | Same palette, type scale and radii on both. |
| UI primitives | Web: **Radix UI** + custom kit. App: custom kit (Screen, Card, Sheet, Segmented, Chips, Stepper, Toast…) | Accessibility and a fully custom, premium look. |
| Icons / charts | lucide-react / lucide-react-native; Recharts (web) and custom SVG charts (app: Ring, Sparkline, LineChart, Radar) | |
| Database | **Postgres on Neon** + **Drizzle ORM** (`pg` driver, drizzle-kit migrations) | Managed, serverless-friendly Postgres. |
| Auth | Email + password (bcrypt). Web admin: JWT **cookie**. Mobile: the same JWT as a **Bearer token** (60-day TTL) stored in the device keychain (SecureStore). Roles: admin / mentor / student | One signing key and verifier for both clients. |
| Validation | Zod in every Server Action and API route | |
| Tests | Vitest for the analysis engine and generators (pure functions) | |

### 2.2 Three panels, two clients

| Panel | Where | Form factor | Navigation |
|---|---|---|---|
| Admin | Next.js `/admin/*` | Desktop web | Collapsible sidebar, top bar with search |
| Student | Mobile app, `(student)` route group | **React Native app** (iOS + Android) | Bottom tabs: Home, Insights, Tests, Plan, Progress |
| Mentor | Mobile app, `(mentor)` route group | **React Native app** (iOS + Android) | Bottom tabs: Today, Students, Alerts, Profile |

One app serves both mobile roles: after sign-in it routes by role. The web login accepts admins only, and students or mentors who open the website are pointed to the app (`/get-the-app`). The API rejects admin sign-in from the app.

### 2.3 Code layout

```
src/                          ← Next.js: admin web + API server
  app/
    (auth)/login              ← admin sign-in
    admin/…                   ← admin web panel
    report/[studentId]        ← printable report (admin)
    get-the-app/              ← "use the mobile app" page for students/mentors
    api/v1/…                  ← REST API for the mobile app (33 route handlers)
  components/  ui/ · charts/ · shells/
  features/                   ← per-module services (shared by actions + API), queries, admin UI
  lib/
    api/                      ← contracts.ts (shared types), http.ts (auth/CORS/errors), mappers, read models
    db/                       ← Drizzle schema (Postgres), client, seed
    auth/                     ← JWT session (cookie + bearer), password, DAL
    engine/                   ← PURE analysis logic (unit-tested, no DB/React)
  proxy.ts                    ← admin route protection + CORS for /api/v1
mobile/                       ← Expo React Native app (student + mentor)
  src/app/                    ← expo-router routes
    login.tsx · index.tsx
    (student)/(tabs)/ home · insights · tests · plan · progress
    (student)/ onboarding · profile · notifications · exams · test/[id]/{index,take,result}
    (mentor)/(tabs)/  today · students · alerts · me
    (mentor)/student/[id]
  src/features/               ← insights, plan, tests (TestPlayer), onboarding (Wizard), mentor (sheets)
  src/ui/ · src/charts/ · src/theme/
  src/lib/                    ← api client, auth (SecureStore), TanStack Query hooks
docs/
  PLAN.md  PROGRESS.md
drizzle/                      ← Postgres migrations
```

**Rules:** `lib/engine` knows nothing about the DB or React. Feature **services** load data, call the engine and persist; both Server Actions (admin) and `/api/v1` routes (mobile) call the same services. The mobile app never computes analysis; it renders what the API returns.

### 2.4 Core data model

```
users(id, name, email, phone, role[admin|mentor|student], passwordHash, status)
subjects(id, code, name, color, maxMarks, theoryMarks)            ── M02
chapters(id, subjectId, name, unit, order, boardWeightage, difficulty)
topics(id, chapterId, name, order, importance, pyqFrequency)
settings(key, value JSON)  ← bands, board exam date, academic year

students(id, userId, mentorId, school, section, rollNo, dob,      ── M03
         guardianName, guardianPhone, city, targetPercentage, aspiration,
         onboardedAt)
student_subjects(studentId, subjectId, selfRating, targetPercentage)
study_profiles(studentId, answers JSON)  ← habits, resources, anxiety…

exams(id, studentId, name, type[class9_final|unit_test|half_yearly|pre_board|mock], date)   ── M04
exam_results(examId, subjectId, marksObtained, maxMarks)

questions(id, subjectId, chapterId, topicId, stem, options JSON      ── M05
          {id,text,misconception?,errorType?}[], correctOptionId,
          explanation, difficulty, skill[remember|understand|apply|analyse],
          marks, expectedTimeSec, pyqYears JSON)
tests(id, studentId, title, kind[diagnostic|practice|chapter|mock], subjectIds,
      durationMin, status, personalisation JSON, createdBy, dueAt)
test_questions(testId, questionId, order)
attempts(id, testId, studentId, startedAt, submittedAt, score, maxScore)   ── M06
attempt_answers(attemptId, questionId, selectedOptionId, isCorrect,
                timeSpentSec, confidence[sure|unsure|guess], flagged)

analysis_snapshots(id, studentId, createdAt, trigger, report JSON)     ── M07
weekly_plans(id, studentId, weekStart, focus, targets JSON,             ── M08
             recommendations JSON, mentorNote, status)
plan_tasks(id, planId, subjectId, chapterId, kind, title, detail,
           minutes, day, priority, reason, doneAt)
mentor_notes(id, mentorId, studentId, kind, body, followUpOn)           ── M10
notifications(id, userId, kind, title, body, href, readAt)
```

---

## 3. The intelligence: scoring rules (M07)

All thresholds live in `settings` and are editable by admins.

| Output | Rule |
|---|---|
| **Subject score (current)** | Weighted blend of evidence: latest diagnostic/practice accuracy (difficulty-weighted) 45%, most recent school exam 35%, older exams 20% (exponential decay). Falls back to whatever evidence exists. |
| **Band** | Weak < 60 ≤ Average < 80 ≤ Strong (configurable). |
| **Chapter mastery** | Difficulty-weighted accuracy on that chapter's questions, shrunk toward the subject score when few questions were seen (Bayesian smoothing, k = 3). |
| **Error type per wrong answer** | `misconception`: wrong and *sure*. `knowledge_gap`: wrong and *guess/unsure*. `careless`: wrong and < 35% of expected time. `time_pressure`: skipped, or answered in the last 10% of the test. `fragile`: correct but *guess*. |
| **Why weak (root causes)** | Error-type mix per subject, *plus* habit signals (low weekly hours for the subject, no revision routine, phone distraction, exam anxiety ≥ 4/5, no written practice). Each cause carries evidence text ("4 of 5 Light questions answered wrong *confidently*"). |
| **Why strong** | High accuracy on apply/analyse questions, good calibration (sure ⇒ right), consistent across exams, efficient time. |
| **Marks at risk** | For each chapter: `boardWeightage × (1 − mastery)`. Ranked; top items are "where you will lose marks". |
| **Board priority matrix** | Quadrants by weightage (≥ subject median) × mastery (< 65%): **Fix first** (high weight, low mastery), **Protect** (high, high), **Quick wins** (low weight, low mastery, easy chapter), **Maintain** (low, high). |
| **SWOT** | S = strong subjects/chapters + good habits. W = current weak chapters with causes. O = high-weight chapters at 50–75% mastery (cheap marks), weeks left. T = declining trend, fix-first chapters, anxiety, low hours, time pressure (problems likely to surface in the board exam). |
| **Learning Capability Index (0–100)** | Mean of six 0–100 dimensions: *Accuracy*, *Higher-order thinking* (apply/analyse accuracy), *Speed* (time vs expected), *Calibration* (confidence matches correctness), *Consistency* (low variance across subjects/exams), *Growth* (improvement across attempts/snapshots). |
| **Predicted board %** | Current overall score + (weekly velocity × weeks left × 0.6 dampening), capped 0–100. |
| **On-track verdict** | `on_track` when predicted ≥ target − 2. `at_risk` when within 10 points. `off_track` otherwise. "Is current effort enough?" compares required pace ((target − current) / weeks left) with current pace (velocity). |
| **Level** | Foundation < 50 ≤ Developing < 65 ≤ Proficient < 80 ≤ Advanced < 90 ≤ Board Topper. |

---

## 4. Design system (premium UI/UX)

**Principles:** calm, confident, data-first. Every screen answers one question ("Am I on track?", "What do I do today?", "Who needs me?"). One primary action per screen. Numbers are big and tabular; explanations are one line, with details available on tap.

| Token | Value / rule |
|---|---|
| Type | **Geist Sans** for UI, **Geist Mono** tabular figures for numbers, **Instrument Serif** (italic) as a sparing display accent for greetings and verdicts. |
| Color: brand | Indigo-violet `--primary` (oklch 0.52 0.2 275) with a soft gradient (indigo → violet → magenta) used only on hero surfaces. |
| Color: semantic | **Strong / On track** emerald, **Average / At risk** amber, **Weak / Off track** rose. Used the same way everywhere (pills, bars, rings). Never relies on color alone: there's always a label or icon too. |
| Subject colors | Maths indigo, Science teal, Social Science amber, English rose, Hindi violet. |
| Surfaces | Warm off-white canvas, white cards with a 1px hairline and two-layer soft shadow; dark mode has matching tokens. |
| Radius | 12px controls, 16px cards (admin), 24px cards (mobile), full pills. |
| Motion | 150–250 ms ease-out; page fade-up on mount; skeletons that match the final layout (no spinners for content). |
| Mobile | 44px+ tap targets, bottom tab bar with safe-area insets, sheets instead of modals, sticky primary action, thumb-zone layout. |
| Accessibility | Radix primitives, visible focus rings, AA contrast, `prefers-reduced-motion` respected. |

---

## 5. The 10 modules

Each module is shippable on its own once M01 exists. Dependencies are listed so modules can be built (or staffed) in parallel.

Legend: `[A]` admin web · `[S]` student app · `[M]` mentor app · `[E]` engine/logic

---

### M01: Foundation, Design System & Access
**Goal:** the base every module builds on.
**Depends on:** nothing.

- [x] Next.js 16 project, TypeScript strict, Tailwind v4, ESLint
- [x] Design tokens (light + dark), fonts, global styles, motion utilities
- [x] UI kit: Button, Card, Badge/Pill, Input, Textarea, Select, Label, Tabs, Dialog, Sheet, Dropdown, Tooltip, Avatar, Progress, Skeleton, EmptyState, Stat, Toaster
- [x] Charts kit: Ring, Sparkline, bar/line wrappers
- [x] Drizzle + Postgres (Neon) client, migrations, seed runner, `db:*` scripts
- [x] Users table, bcrypt passwords, JWT session cookie, Data Access Layer (`requireUser(role)`)
- [x] `proxy.ts` role-based route protection with role-aware redirects
- [x] Login screen (premium, with demo accounts), logout
- [x] Admin shell (sidebar, top bar, user menu, theme toggle)
- [x] Mobile shell (app header, bottom tab bar, safe areas) for student and mentor, now in the React Native app
- [x] App icons, adaptive Android icon and splash for the mobile app
- **Done when:** all three roles can sign in, land in their own shell, and are blocked from the other panels.

### M02: Curriculum & Board Blueprint
**Goal:** the academic map. Subjects → chapters → topics with **board weightage** and **PYQ frequency**: the data behind "Board Intelligence".
**Depends on:** M01.

- [x] Schema: subjects, chapters, topics, settings
- [x] Seed CBSE Class 10: Maths, Science, Social Science, English, Hindi with unit/chapter weightage (80-mark theory)
- [x] `[A]` Curriculum page: subject cards with weightage bar, chapter table, topic list
- [x] `[A]` Edit chapter weightage/difficulty, add/edit topics, with validation that chapter weights add up to the subject's theory marks
- [x] `[A]` Settings: board exam date, academic year, band thresholds, verdict tolerances
- **Done when:** admin can see and edit the full blueprint, and weightage totals validate.

### M03: Student Profile, Onboarding & Targets
**Goal:** capture *who* the student is and *what they're aiming for*.
**Depends on:** M01, M02.

- [x] Schema: students, student_subjects, study_profiles
- [x] `[A]` Students list (search, filter by mentor/status, status pills), create student (auto-creates login), assign mentor
- [x] `[A]` Mentors list with workload (students per mentor), create mentor
- [x] `[A]` Student 360° detail page (profile, targets, habits)
- [x] `[S]` Onboarding wizard (5 steps): about you → Class 9 marks → self-rating per subject → target & aspiration → study habits & resources
- [x] `[S]` Profile screen (details, targets, habits; edit)
- **Done when:** a new student can be created by admin, log in, complete onboarding, and their data shows on the admin 360° page.

### M04: Academic Records (Exam History)
**Goal:** the past-performance timeline: Class 9 final, unit tests, half-yearly, pre-boards.
**Depends on:** M01, M02, M03.

- [x] Schema: exams, exam_results
- [x] Class 9 marks from onboarding stored as a `class9_final` exam
- [x] `[A]` Record exam for a student (subject × marks grid, any max marks)
- [x] `[M]` Quick "add exam marks" sheet from the mentor app
- [x] `[S]` "My exams" list with per-exam subject breakdown
- [x] Percentage normalisation and trend per subject (feeds M07)
- **Done when:** exams entered from admin or mentor appear in the student's history and in the analysis.

### M05: Question Bank & Personalised Test Generator
**Goal:** a tagged question bank and a generator that builds a test **for this student**.
**Depends on:** M01, M02.

- [x] Schema: questions (with per-option misconception + error type), tests, test_questions
- [x] Seed ~100 board-style MCQs (incl. assertion–reason, case-based) across subjects with difficulty, skill, PYQ years and distractor misconceptions
- [x] `[A]` Question bank: filter by subject/chapter/difficulty/skill, preview, create/edit question with options editor
- [x] `[E]` Generator: allocates questions by board weightage × uncertainty × weakness; adapts difficulty to current level; mixes skills; avoids recently seen questions; records *why* (personalisation log)
- [x] `[A]` Tests page: generate a diagnostic/practice test for one or many students; see assigned/completed
- [x] `[S]` "Start my diagnostic" self-serve generation after onboarding
- [x] Unit tests for the generator
- **Done when:** a student gets a test that differs from another student's, with a readable explanation of why.

### M06: Test Experience (Student App)
**Goal:** a focused, distraction-free test-taking experience that captures behaviour, not just answers.
**Depends on:** M05.

- [x] Schema: attempts, attempt_answers
- [x] `[S]` Tests list: assigned, in progress, completed
- [x] `[S]` Test intro: duration, subjects, "how this test was made for you"
- [x] `[S]` Test player: one question per screen, large option cards, confidence chips (Sure / Not sure / Guessing), timer, progress, flag for review, question palette sheet, autosave/resume
- [x] Per-question time tracking and answer-change count
- [x] `[S]` Result screen: score ring, subject breakdown, error-type summary, review answers with explanation + misconception
- [x] Submitting a test triggers a new analysis snapshot (M07)
- **Done when:** a student can take a test end-to-end on a phone, leave and resume, and see a result.

### M07: Diagnostic & Analysis Engine (+ Insights)
**Goal:** the "intelligence": where the student stands, **why**, and what's at risk.
**Depends on:** M02, M03, M04, M06 (works with partial data).

- [x] `[E]` Subject score, band, trend; chapter mastery with smoothing
- [x] `[E]` Answer error classification and root causes (why weak), strength reasons (why strong)
- [x] `[E]` Marks at risk + board priority matrix
- [x] `[E]` SWOT (current vs future problems)
- [x] `[E]` Learning Capability Index (6 dimensions)
- [x] `[E]` Predicted score, level, on-track verdict, "is current effort enough"
- [x] Analysis snapshots persisted on every new test/exam (history for M09)
- [x] `[S]` Home: verdict hero (level, predicted vs target ring, on-track pill), focus areas
- [x] `[S]` Insights: subjects (band + why), marks at risk, board priority matrix, SWOT, capability radar
- [x] `[A]` Student 360°: same analysis in a desktop layout
- [x] Unit tests for every engine function
- **Done when:** the analysis explains every weak subject with at least one evidence-backed cause and every number is traceable to inputs.

### M08: Weekly Targets & Improvement Plan
**Goal:** turn analysis into **this week's** concrete targets and tasks, plus Study habits / Resources / Strategy advice.
**Depends on:** M07.

- [x] Schema: weekly_plans, plan_tasks
- [x] `[E]` Plan generator: 3–5 weekly targets from Fix-first and Quick-win chapters; tasks sized by available study hours; error-type specific tasks (misconception → concept re-learn, careless → timed accuracy drills, time pressure → speed sets, fragile → spaced revision)
- [x] `[E]` Recommendations in three sections: **Study habits**, **Resources**, **Strategy**
- [x] `[S]` Plan tab: week header with target chips, day strip, task checklist with satisfying completion, streak
- [x] `[S]` Home "Today" tasks
- [x] `[M]` Review/adjust plan, add a task, leave a mentor note on the plan
- [x] Unit tests for the plan generator
- **Done when:** after a diagnostic, the student sees a week plan whose every task names the reason it exists.

### M09: Progress Tracking & Reports
**Goal:** see clearly **whether the student is improving**.
**Depends on:** M04, M07, M08.

- [x] `[S]` Progress tab: predicted vs target over time, subject trend lines, chapter mastery heatmap, task completion and streak, "what changed since last week"
- [x] `[A]` Cohort dashboard: on-track/at-risk/off-track distribution, subject weakness distribution, most-missed chapters, mentor load, recent activity
- [x] `[A]` Reports: printable student progress report (parent-friendly), cohort report
- [x] `[M]` Share/print a student's report
- **Done when:** anyone can answer "is this student improving, and where?" in under 10 seconds.

### M10: Mentor Workspace, Alerts & Interventions
**Goal:** mentors know **who needs attention** and can act on it.
**Depends on:** M03, M07, M08.

- [x] Schema: mentor_notes, notifications
- [x] `[E]` Alert rules: off-track, score dropped ≥ 5 points, no test in 14 days, plan completion < 40%, high anxiety
- [x] `[M]` Home: needs-attention list, stats, today's follow-ups
- [x] `[M]` Students list with status, search and filters
- [x] `[M]` Student detail: verdict, subjects, weak areas, plan, notes timeline, actions (assign test, add exam, add note, nudge)
- [x] `[M]` Session/observation notes with follow-up dates
- [x] `[S]` Notifications inbox (nudges from mentor, new plan, new test)
- [x] `[A]` Mentor activity overview
- **Done when:** a mentor can open the app, see who's slipping and why, and act in two taps.

---

### R1: Platform split: native mobile app + admin-only web (2026-11-28)
**Goal:** the student and mentor panels run as a real React Native app; the web is the admin console only.
**Depends on:** M01–M10.

- [x] Postgres (Neon) schema and migration (`drizzle/0000_init_postgres.sql`)
- [x] Feature services extracted from Server Actions so the web and the API share them
- [x] `/api/v1` REST API: auth, student (home, profile, onboarding, insights, exams, tests, attempts, plan, progress, notifications), mentor (today, roster, student detail, progress, notes, nudges, exams, tests, plan tasks/review/rebuild)
- [x] Bearer-token auth for the app (same JWT signer, 60-day TTL), role checks, CORS, typed JSON errors
- [x] Shared API contracts (`src/lib/api/contracts.ts`) imported by the app as `@contracts`
- [x] Web made admin-only: student/mentor web routes removed; `/get-the-app` for non-admins
- [x] Expo app: design tokens, fonts (Geist + Instrument Serif), light/dark, UI kit, charts, haptics, toasts, sheets
- [x] Student: login, onboarding wizard, Home verdict, Insights (overview, subjects, board, SWOT), Tests, Test intro/player/result, Plan, Progress, Exams, Notifications, Profile
- [x] Mentor: Today, Students (search + filters), Alerts, Student detail (overview, plan, progress, notes) with Nudge / Note / Exam / Test / Add task / Review sheets, Profile
- [x] Icons, adaptive icon, splash
- **Done when:** a student and a mentor can do everything from the phone app, and the website only lets admins in.

---

## 6. Build order & milestones

| Milestone | Modules | Outcome |
|---|---|---|
| **MS1: Base** | M01 | Sign in to three panels with the premium shell |
| **MS2: Know the student** | M02, M03, M04 | Curriculum, profiles, onboarding, exam history |
| **MS3: Diagnose** | M05, M06, M07 | Personalised test, behaviour capture, full analysis |
| **MS4: Improve** | M08, M09, M10 | Weekly plan, progress tracking, mentor interventions |

## 7. Quality gates (every module)

- [x] `npm run typecheck`, `npm run lint` and `npm run build` pass
- [x] Engine/generator logic covered by Vitest
- [x] Every new screen has loading skeleton, empty state, error handling
- [x] Mobile screens checked at 390×844; admin at 1440×900; light + dark
- [x] Server Actions and API routes validate input with Zod and re-check the role
- [x] Mobile app: `npx tsc --noEmit`, `npx expo lint` and `npx expo export` (Android + iOS bundles) pass
- [x] `PROGRESS.md` updated (done / pending / notes)

## 8. Future scope (not in the 10 modules)

- Parent app/portal with read-only progress and weekly digest
- OTP login via SMS/WhatsApp; push notifications (Expo Notifications)
- EAS Build / Submit pipeline for Play Store / App Store releases
- Subjective answer uploads (photo of written answers) with AI-assisted marking
- AI-generated explanations and question variants
- Multi-school tenancy, CSV import of marks
