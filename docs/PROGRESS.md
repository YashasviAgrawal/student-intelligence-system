# Progress Tracker

Tracks what has been built, what is in progress and what is pending, against [`PLAN.md`](./PLAN.md).
Update this file in the same commit as the work it describes.

**Status keys:** ✅ done · 🟡 in progress · ⏳ pending · ⚠️ blocked / needs decision

## Module status

| # | Module | Status | Notes |
|---|---|---|---|
| M01 | Foundation, Design System & Access | ✅ | Auth, RBAC proxy, UI kit, 3 shells, PWA manifests |
| M02 | Curriculum & Board Blueprint | ⏳ | |
| M03 | Student Profile, Onboarding & Targets | ⏳ | |
| M04 | Academic Records | ⏳ | |
| M05 | Question Bank & Personalised Test Generator | ⏳ | |
| M06 | Test Experience | ⏳ | |
| M07 | Diagnostic & Analysis Engine | ⏳ | |
| M08 | Weekly Targets & Improvement Plan | ⏳ | |
| M09 | Progress Tracking & Reports | ⏳ | |
| M10 | Mentor Workspace, Alerts & Interventions | ⏳ | |

## Change log

Newest first.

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

- M02 Curriculum & Board Blueprint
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
