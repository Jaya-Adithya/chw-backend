# CHFW — Updated Execution Plan v2 (May 12 → Aug 3 delivery)

> **Source inputs reconciled in this update:** 10 PRDs (`/Docs/CFW/PRD *`), 6 Lucid flows, Spruce API docs, Session-1 (May 11) transcript + summary, **Session-2 (May 12) summary**, **`centered_health_app_requirements.xlsx`** (158 features, 5 sheets), **prior `CHFW – Detailed Execution Plan (Sprint Based)` v1**, and the current `chw-backend` / `chw-web-app` / `chw-mobile-app` code state (per `CFW_FORENSIC_AUDIT.md`).
>
> **This is a re-baseline of the prior plan v1 — not a new plan.** Decisions, sequencing and date math are anchored to the v1 sprint structure where still valid, and overridden where v1 violates the constraints below.

---

## 0. Assumptions This Plan Is Built On (Call Out If Wrong)

| Code | Assumption | If wrong, impact |
|---|---|---|
| AS-1 | **P2 team composition:** 2 backend, 2 web FE, 2 mobile, 1 QA/SDET, 1 DevOps (part-time), 1 PM, 1 Tech Lead = 9–10 FTE engineering. Plus Clarity-side: Sarah (clinical product), Bhairavi (exec), Eric (program). | Schedule slips proportionally; mobile track is most exposed. |
| AS-2 | Mobile is **React Native** (current code is RN 0.85), one codebase serving both iOS & Android. | If decision changes to two native codebases, mobile track needs **+1 dev** or **+2 weeks**. |
| AS-3 | **Athena sandbox + dev credentials land by Mon May 25.** Sarah's onboarding Wed/Thu May 13/14 → technical kickoff requested at that call → creds end of week of May 18 at earliest. | Every day of Athena delay is a 1:1 slip on the patient-side critical path. |
| AS-4 | **Spruce production credentials by Fri May 22.** Engineering already on 14-day trial; production Communicator subscription procured by Sarah. | Spruce-dependent features (messaging, virtual phone, video) move to UAT window if late. |
| AS-5 | **Working days = Mon–Fri.** US federal holidays (Memorial Day May 25, Juneteenth Jun 19, Jul 3 observed) apply only to UAT-stream (Sarah/Clarity); India dev team works through US holidays. India-specific holidays (none expected in window) ignored. | If India team observes additional holidays, deduct from May / Jun sprints. |
| AS-5 | Scope of the build = **all P1 features (118)** from `centered_health_app_requirements.xlsx` excluding 7 AI/Data P1 items deferred to Jul 1–14 AI window. P2 (36) and P3 (4) explicitly out of scope. | Pulling any P2 in compresses elsewhere; cutting P1 must be done with Sarah's sign-off. |
| AS-7 | **AI Phase-1 = rules-based + retrieval-augmented brief only.** No ML model training. Per PRD §9 tables and session-1 confirmation. | If true ML scope creeps in, **does not fit** in the 10-day Jul 1–14 AI window. |
| AS-8 | **Mobile parity = feature-equivalent UI on the same backend**, not native re-implementation of business logic. | Otherwise mobile cannot finish in 23 working days. |

---

## 1. Executive Analysis

### 1.1 Headline Feasibility

The constraint set is **achievable but extremely tight** if and only if four conditions hold simultaneously: (a) Athena access lands by May 25 (not later); (b) all 7 AI/Data P1 features ship inside the strict Jul 1–14 window via a dedicated sub-team that **was not** consuming critical-path May/June time; (c) the team accepts **two-tier mobile delivery** with iOS shipping first and Android trailing inside the same Aug 3 envelope OR cuts ~25 P1 features from mobile parity; (d) **the team accepts that Aug 3 is the user's restated target — not the Aug 15 agreed in Session-2 on May 12.** That 12-day delta is the single largest risk in this plan. Without (d) acknowledged formally with Sarah/Bhairavi, we are scheduling against an unagreed date.

### 1.2 Hard Conflict Between User's Target and Session-2 Agreement

| Source | Mobile final delivery target |
|---|---|
| Session-2 summary (May 12, today) | **Aug 15** |
| `centered_health_app_requirements.xlsx` Priority Summary | **Aug 15** |
| Prior plan v1 (`CHFW Detailed Execution Plan`) | **Aug 14** mobile go-live; **Aug 31 – Sep 2** production launch |
| **This plan's user-imposed target** | **Aug 3** |

The user has set the date 12 calendar days earlier than what was agreed with the client on May 12. **Do not silently accept this gap.** Three reconciliations are possible: (1) renegotiate Aug 3 → Aug 15 with Bhairavi (preferred — adds 9 working days of safety); (2) accept Aug 3 with reduced mobile scope (this plan defaults to this); (3) accept Aug 3 with same scope and forego post-merge regression, which is unsafe for a HIPAA-regulated launch and rejected as a path.

### 1.3 Major Delivery Risks (top 5; full table §6)

1. **Athena access slip.** Anything later than May 25 compounds onto the Jun 30 web-shell deadline 1:1. Two weeks of slip = web shell impossible.
2. **AI work into a 10-day window.** Brief generation, recommendation engine, wellness score, feedback loop and the rule-engine extension must integrate, stabilize and pass UAT inside Jul 1–14 while UAT is concurrently running on the rest of the web app and mobile dev is starting. Resource contention is severe.
3. **Mobile in 23 working days.** All P1 patient features + AI integration + iOS-Android dual delivery + regression. Without scope cuts, not credibly deliverable.
4. **Code state is ~14% complete and contains hidden anti-patterns** (web demo-fallback mock JSON, fake Athena/Spruce/Keragon clients, four `// TODO` router stubs, no `workers.ts`, no tests, no CI, JWT secret defaults). Plan v1 silently assumed the code starts from "skeleton functioning." It does not. **5–7 working days of repo hygiene must come off the top of Sprint 1** (Sprint 0 of this plan).
5. **Care-plan UX must be finished before AI integration starts (Jul 1).** It is the spine that AI feeds into and that providers see. If wireframes/UX are not locked by ~Jun 5, AI integration finds nothing to plug into. Wireframes are not yet referenced in either session summary.

### 1.4 Critical Dependencies

```
Athena BAA + dev creds ─┬──► Real Athena adapter ──► Patient state sync ──► Provider portal data ──► Care plan UI ──► AI brief
                        │                                                                              ▲
Spruce production cred ─┴──► Spruce adapter + webhook ──► 3-thread messaging UI ──────────────────────┤
                                                                                                       │
HealthKit / Google Fit native modules ──► Wearable ingestion ──► Feature engine ──────────────────────┘
                                                                       │
                                                                       ▼
                                                            AI brief, recommendations,
                                                            wellness score, feedback loop
                                                            (Jul 1 – Jul 14 ONLY)
```

The single critical path runs: **Athena creds → real adapter → patient state pipeline → care-plan UX → AI integration window → web go-live → mobile parity**. Any node slips → everything downstream slips.

### 1.5 Recommendations to Make Aug 3 Achievable

| # | Recommendation | Effort to act on | Owner |
|---|---|---|---|
| R1 | **Formalize Aug 3 vs Aug 15 with Bhairavi today.** Get explicit sign-off OR move target to Aug 15. | 1 hour | Eric |
| R2 | **Cut mobile parity to a P1-mobile subset.** ~25 P1 features can ship post-launch (mobile-only screens for: KPI dashboard, panel views, admin tools, compliance view, multimedia library beyond core attach, monthly billing prep). | 1 day with Sarah | Sudipta + Sarah |
| R3 | **Stand up a dedicated AI pod** of 1 backend + 1 ML/data engineer from Jun 22 onward so they are ready on Jul 1 with prepared scaffolding (DB tables, contracts, mocks). They produce nothing AI-shipping before Jul 1 (per constraint), but their non-AI prep work (schema, contracts, retrieval layer skeleton, eval harness) does not violate the no-AI rule. | Resourcing decision | Sanjeev |
| R4 | **Sprint 0 (May 12–15) is a hygiene sprint, not a feature sprint.** Strip demo-fallback, remove fake-client fallbacks in production builds, add CI, secret validation, role renaming. Without it the project carries production-blocking debt into UAT. | 4 days | Tech Lead |
| R5 | **Resolve W1–W15 contradictions** from `CFW_OPEN_QUESTIONS.md` Section W (15 PRD-vs-session conflicts) by EOD May 15. Especially: patient-sign-off-on-care-plan (W1), thread cardinality (W6), role taxonomy (W8), care plan author (W3). Wrong answer locks bad schema. | 1 day | Sarah + Eric |
| R6 | **Defer mobile Android to Aug 10** if Aug 3 truly cannot move. Ship iOS first on Aug 3, Android 5 working days later. This is honest and HIPAA-safe. | Resourcing decision | Bhairavi |
| R7 | **Daily Athena-status check from May 13** until creds land. Slack channel #integrations-athena with daily 1-line update from Sarah. | 5 min/day | Sarah |

### 1.6 Reality of v1 Plan vs v2 (this plan)

The v1 plan in `CHFW – Detailed Execution Plan (Sprint Based).docx`:

- **Includes weekends in sprint windows** (Sprint 2 ends 03 Jun which is Wed but starts 21 May — 14 calendar days, only 10 of which are working).
- **Schedules AI work (S2-01 feature engine + care plan generator) inside May 21 – Jun 23**, directly violating the user's new "no AI May 18 – Jul 1" rule.
- **Targets Aug 31 – Sep 2 production launch** (post-development calendar bottom row) — not Aug 3.
- **Has no mobile track at all** — every task is backend/web.
- **Sprint stabilization is 3 calendar days**, not 2 working days as the new constraint requires.
- **Does not account for the current code state** (anti-patterns, demo fallback, fake clients).

This v2 plan corrects all six.

---

## 2. Updated Master Timeline (Working Days Only)

**Working-day budget (verified):**

| Segment | Window | Working days |
|---|---|---|
| Foundation (no AI allowed) | Tue May 12 → Tue Jun 30 | **36** |
| Web shell finalize + AI integration + UAT | Wed Jul 1 → Tue Jul 14 | **10** |
| Web go-live | Wed Jul 15 | **1** |
| Mobile build push (started Thu Jul 2 in parallel) | Thu Jul 16 → Fri Jul 31 | **12** |
| Final landing | Mon Aug 3 | **1** |
| **Total May 12 → Aug 3** | | **60 working days** |

US federal holidays inside window: Memorial Day Mon May 25, Juneteenth Fri Jun 19, Independence Day observed Fri Jul 3. India dev team works through these; UAT/clinical-side (Sarah, Bhairavi) does not.

### 2.1 Milestone Table

| ID | Milestone | Working day | Date | Owner |
|---|---|---|---|---|
| M-00 | Sprint 0 hygiene complete; nomenclature freeze; PRD-vs-session conflicts (W1–W15) resolved | WD 04 | **Fri May 15** | Eric, Sarah, Tech Lead |
| M-01 | Athena sandbox + dev creds delivered to P2 | WD 10 (target) | **Mon May 25** | Sarah |
| M-02 | Spruce production credentials issued | WD 09 | **Fri May 22** | Sarah |
| M-03 | Backend foundations complete (auth+RBAC, role rename, multi-tenant scope, secrets, CI, Spruce + Athena real adapters) | WD 16 | **Tue Jun 2** | Tech Lead |
| M-04 | Patient onboarding flow end-to-end (web + admin tool, manual screening, dual-account bootstrap, consent/payment gating from Athena) | WD 21 | **Tue Jun 9** | Backend + Web FE |
| M-05 | Three-thread messaging via Spruce, webhook + signature verify operational | WD 24 | **Fri Jun 12** | Backend |
| M-06 | Provider portal: panel + clinical view + care-plan canvas (no AI yet) | WD 28 | **Thu Jun 18** | Web FE |
| M-07 | Care Champion portal: panel + alerts + outreach + tracked-changes care-plan amendments | WD 30 | **Mon Jun 22** | Web FE |
| M-08 | Wearables: HealthKit + Health Connect + Omron BLE → backend ingest | WD 33 | **Thu Jun 25** | Mobile + Backend |
| M-09 | Membership lifecycle (state machine, renewals, cancellation, lapsed, audit) | WD 35 | **Mon Jun 29** | Backend |
| **M-10** | **Web shell feature-complete for UAT (NO AI)** | WD 36 | **Tue Jun 30** | Whole team |
| M-11 | Web shell UAT begins; AI pod begins integration | WD 37 | **Wed Jul 1** | Sarah (UAT), AI pod |
| M-12 | Mobile dev branch begins (iOS first, Android in lockstep on RN) | WD 38 | **Thu Jul 2** | Mobile |
| M-13 | AI feature complete: brief, recommendations, wellness score, feedback loop | WD 45 | **Tue Jul 14** | AI pod |
| **M-14** | **Web App Go-Live (Production)** | WD 46 | **Wed Jul 15** | Whole team |
| M-15 | Mobile iOS internal beta on TestFlight (P1-mobile subset) | WD 52 | **Thu Jul 23** | Mobile |
| M-16 | Mobile Android internal closed track on Play Store | WD 54 | **Mon Jul 27** | Mobile |
| M-17 | Mobile UAT begins with Clarity team | WD 56 | **Wed Jul 29** | Sarah (UAT) + Mobile |
| M-18 | Mobile regression + final bug close | WD 59 | **Fri Jul 31** | QA + Mobile |
| **M-19** | **iOS + Android Mobile Go-Live (AI integrated)** | WD 60 | **Mon Aug 3** | Whole team |

### 2.2 No-AI Window Enforcement (May 18 – Jul 1 strict)

| Activity in window | Allowed? | Notes |
|---|---|---|
| Building rule-engine extensions wired for live AI use | ❌ | Defer until Jul 1 |
| Building DB schema, contracts, mock endpoints for AI features | ✅ | Schema is scaffolding, not AI. AI/Data features #154–#158 schema tables can be created (read-only stubs) |
| Building retrieval layer (raw EHR pull, lab pull, HealthKit feature engine) | ✅ | This is data preparation, not AI |
| Wireframe + UX of AI brief screens and feedback-loop UX | ✅ | Design work is not AI |
| Eval harness for AI recommendations | ✅ | Test infra, not AI |
| Connecting recommendation engine output to provider portal | ❌ | Defer until Jul 1 |
| Wellness-score live computation | ❌ | Defer until Jul 1 |
| Patient-app rendering of AI outputs | ❌ | Defer until Jul 1 |

---

## 3. Updated Sprint Plan (Working-Day Calendar)

Each sprint = 2-week working-day block. Last 2 working days = mandatory testing buffer (per user rule). Sprint reviews on the last day; planning for next sprint same day.

| Sprint | Dev window | Test/feedback (last 2 WDs) | Working days | Theme | Demo target |
|---|---|---|---|---|---|
| **Sprint 0 (½)** | Tue May 12 – Fri May 15 | (built into sprint) | 4 | Hygiene + decisions + setup | Fri May 15 |
| **Sprint 1** | Mon May 18 – Fri May 29 | Thu May 28 – Fri May 29 | 10 | Foundation rebuild | Fri May 29 |
| **Sprint 2** | Mon Jun 1 – Fri Jun 12 | Thu Jun 11 – Fri Jun 12 | 10 | Patient onboarding + messaging end-to-end | Fri Jun 12 |
| **Sprint 3** | Mon Jun 15 – Fri Jun 26 | Thu Jun 25 – Fri Jun 26 | 10 | Provider + Care Champion portals + care plan canvas | Fri Jun 26 |
| **Sprint 4** | Mon Jun 29 – Tue Jul 14 | Mon Jul 13 – Tue Jul 14 | 12 | Wearables, membership, **UAT-1 + AI integration in parallel** (Jul 1+) | Tue Jul 14 |
| **Sprint 5** | Wed Jul 15 – Fri Jul 31 | Thu Jul 30 – Fri Jul 31 | 13 | Web go-live; mobile build; iOS/Android beta | Fri Jul 31 |
| **Sprint 6 (½)** | Mon Aug 3 | (compressed) | 1 | Mobile UAT close + go-live | Mon Aug 3 |

**Sprint 4 is the squeeze sprint:** simultaneously closing web shell defects, running UAT-1, building AI features, **and** kicking off mobile development on Jul 2. This sprint will require **the entire team plus AI pod plus mobile pod active simultaneously**. There is zero slack. See §5 for the resource model.

### 3.1 Per-Sprint Outcomes

| Sprint | Dev outcome | QA outcome | UAT outcome |
|---|---|---|---|
| 0 | CI green; demo-fallback removed; secrets fail-fast; roles renamed (care_coach/np/md/care_coordinator); shared schemas package; conflict log (W1–W15) closed; Spruce trial dev account live | Smoke tests on cleaned auth flow | — |
| 1 | Real Spruce + Athena adapters; mounted routers (admin, intake, alerts, sse, webhooks); workers.ts + BullMQ; 3-thread Conversation model with clinicianRole; consent + membership models | Auth + integration smoke tests; webhook signature tests | — |
| 2 | Manual-screening admin tool; dual-account bootstrap; HealthKit & Health Connect mobile modules; Spruce 3-thread send/receive incl. signature; feature gating by consent+payment | Full onboarding regression; messaging E2E with Spruce sandbox | — |
| 3 | Provider portal (panel, clinical view, AI-brief placeholder, care-plan canvas with phases/interventions/pathways); Care Champion portal with tracked-changes amendment workflow; alerts engine | Cross-role functional + RBAC; care-plan amendment workflow | — |
| 4 | Wearable ingestion live; Omron via SDK; membership lifecycle + renewal reminders + lapsed-grace lock; **starting Jul 1: AI brief + recommendation engine + wellness score live; UAT begins; mobile dev begins** | Full regression web; AI-output validation eval harness | UAT-1 web shell |
| 5 | Web prod cutover; mobile P1 subset on iOS + Android; mobile AI parity; push notifications | Mobile regression both platforms; UAT-2 mobile | UAT-2 mobile |
| 6 | Mobile final close; both stores live | Final smoke | Sign-off |

---

## 4. Detailed Task Plan (Per Stream)

Tasks reference feature IDs from `centered_health_app_requirements.xlsx` (`#1–158`). Tasks in **bold** are critical path.

### 4.1 Backend (2 engineers + tech lead oversight)

| ID | Task | Sprint | Dates (WD) | Days | Deps | Excel refs |
|---|---|---|---|---|---|---|
| BE-01 | **Sprint-0 hygiene:** strip demo fallback (web side review with FE), boot-time secret validation, role rename (`champion → care_coach`, split provider → `np`/`md`, add `care_coordinator`), shared `@centered/schemas` package | S0 | May 12 – May 15 | 4 | — | #144, #145 |
| BE-02 | **Mount stub routers** (`admin`, `intake`, `alerts`, `sse`, `messages`, Athena/Keragon/Spruce webhooks) with skeleton handlers + `requireRole`/`scopeToPanel` middleware | S0 | May 14 – May 15 | 2 (parallel) | BE-01 | — |
| BE-03 | **CI + secret manager + Prisma validate gate** | S0 | May 13 – May 15 | 3 (parallel) | — | — |
| BE-04 | **Workers entrypoint (`workers.ts`)** + BullMQ queues (athena-sync, monitoring-eval, notification-dispatch, renewal-reminder, lab-overdue-check) | S1 | May 18 – May 21 | 4 | BE-01 | — |
| BE-05 | **Real Spruce adapter** (`spruceClient.ts` with POST/PATCH/DELETE contact, POST conversationItem, list contacts; replace `SpruceFakeClient`); Spruce webhook receiver with HMAC-SHA256 + idempotency claim | S1 | May 20 – May 27 | 6 | BE-04, AS-4 | #57, #58, #61, #66–69 |
| BE-06 | **Real Athena adapter** (search/create patient, fetch obs/meds/problems/appointments/orders/results/consents/visit-summaries; webhook receiver) | S1 | May 25 – Jun 2 | 6 | AS-3 | #7, #11, #36, #45, #46, #53 |
| BE-07 | **3-thread Conversation model** — add `clinicianRole` enum on Conversation; remove send-path bypass of Spruce; one open thread per (patient, role); internal-only thread for provider↔care-champion (patient-tagged but invisible to patient — per Session-2) | S1 | May 26 – Jun 1 | 5 | BE-05 | #51, #52, #54, #62, #63, #65 |
| BE-08 | **Consent model** + Athena consent-status pull; gate flags on Patient | S1 | May 28 – Jun 2 | 4 | BE-06 | #12, #13, #16, #17 |
| BE-09 | **Membership lifecycle** state machine (prospect → screened → invited → active → grace → lapsed → offboarded); Hint status pulled via Athena | S2 | Jun 1 – Jun 8 | 6 | BE-08 | #14, #15, #18, #87, #88, #91, #95–101 |
| BE-10 | **Manual-screening admin tool** API (list, approve, reject); on approve → trigger Athena patient create + Spruce contact create + two invite emails | S2 | Jun 3 – Jun 9 | 5 | BE-06, BE-05 | #2, #3, #4, #5, #6 |
| BE-11 | Email vendor wiring (SES recommended) for invites + non-PHI "results available" only | S2 | Jun 4 – Jun 5 | 2 | — | #9, #11.5 |
| BE-12 | Identity matching (≥3 HIPAA identifiers: MRN + name + DOB; email as secondary) | S2 | Jun 4 – Jun 8 | 3 | BE-06 | #10 |
| BE-13 | Audit log everywhere (every PHI read + every write); immutable; addendum-only correction | S2 | Jun 8 – Jun 12 | 4 | BE-01 | #56, #142, #147 |
| BE-14 | Care plan + pathway model (CarePlan, Phase, Intervention, Pathway, PathwayActivation, PathwayContent) + tracked-changes amendment with provider sign-off | S3 | Jun 15 – Jun 22 | 6 | BE-08, BE-13 | #80–82, #119–124, #131–133 |
| BE-15 | **Tasks model + reminder engine** (PRD2 task system — missing entirely in current code); daily queue API; SLA tracking | S3 | Jun 17 – Jun 24 | 6 | BE-09 | #5, #6, #29, #114, #115, #118 |
| BE-16 | Alerts engine: algorithmic + manual; acknowledge + disposition; feedback loop | S3 | Jun 19 – Jun 26 | 6 | BE-15 | #127–130, #137, #149 (algorithmic alerts spec), Rules&Notifications #6, 9, 10, 19–25 |
| BE-17 | Wearable ingestion endpoints: HealthKit/Health Connect samples (POST batch); Omron via mobile bridge; feature engine recompute trigger | S4 | Jun 29 – Jul 3 | 5 | BE-04 | #41–44, #48, #49 |
| BE-18 | Notifications service: push, SMS via Spruce, non-PHI email; reminder cadence engine (renewals, appts, lab follow-up, BP reminder by pathway) | S4 | Jun 29 – Jul 8 | 7 | BE-04, BE-11 | Rules&Notifications full sheet |
| BE-19 | **AI window — pre-work staging:** schema for `AIBrief`, `Recommendation`, `RecommendationDecision`, `WellnessScore`; rule-engine extension hooks; eval harness | S3–S4 | Jun 22 – Jun 30 | 5 | BE-14 | #150–155 (schema-only, no live AI per constraint) |
| **BE-20** | **AI integration window** — wire RAG/retrieval layer; pre-visit brief generator; recommendation engine emitting structured outputs; wellness score compute; feedback capture | **S4** | **Jul 1 – Jul 10** | **8** | BE-19, M-10 | #150–156 |
| BE-21 | Web go-live prod hardening (cache, rate-limit, helmet CSP, error tracking) | S4–S5 | Jul 10 – Jul 14 | 3 | BE-20 | #103, #157 |
| BE-22 | Mobile-API endpoints (any net-new for mobile beyond web reuse) | S5 | Jul 15 – Jul 22 | 6 | — | #41–49, #105 |
| BE-23 | Mobile push notification dispatch | S5 | Jul 16 – Jul 20 | 3 | BE-18 | #38–40 (push specs) |
| BE-24 | Performance + load test fixes | S5 | Jul 23 – Jul 30 | 6 | All | — |

### 4.2 Web Frontend (2 engineers)

| ID | Task | Sprint | Dates | Days | Excel refs |
|---|---|---|---|---|---|
| WEB-01 | Remove `demoResponse` fallback / hard-coded `demoStats`; gate behind explicit `NEXT_PUBLIC_DEMO_MODE` with banner | S0 | May 12 – May 13 | 2 | — |
| WEB-02 | Move tokens out of localStorage → httpOnly cookies | S0 | May 14 – May 15 | 2 | #108–111 |
| WEB-03 | Auth pages: login, MFA, forgot/reset, session timeout (per HIPAA) | S1 | May 18 – May 22 | 5 | #108–111 |
| WEB-04 | Manual-screening admin UI (prospect list, approve/reject, eligibility note) | S2 | Jun 1 – Jun 5 | 5 | #4–6 |
| WEB-05 | Patient onboarding wizard (web parity with mobile for first-touch) | S2 | Jun 1 – Jun 9 | 7 | #7–22 |
| WEB-06 | Provider portal dashboard + patient panel + clinical view + AI-brief panel placeholder | S3 | Jun 15 – Jun 19 | 5 | #117, #118, #122, #131 |
| WEB-07 | **Care plan canvas:** create plan, add phases/interventions/pathways, tracked-changes by care champion, MD sign-off | S3 | Jun 15 – Jun 24 | 8 | #119–125 |
| WEB-08 | Care Champion portal (panel, alerts, outreach queue, message threads, suggest-care-plan-edit) | S3 | Jun 17 – Jun 26 | 8 | #126–138 |
| WEB-09 | Messaging UI (3 threads, multimedia attach, internal-only thread) | S3 | Jun 22 – Jun 26 | 5 | #51–55, #65–68 |
| WEB-10 | Membership page (dates, agreement, next charge, cancellation UI per CA law) | S4 | Jun 29 – Jul 3 | 4 | #93–100 |
| WEB-11 | AI brief render + recommendation accept/reject/edit with justification capture | S4 | Jul 1 – Jul 10 | 8 | #150, #151, #156 |
| WEB-12 | Wellness score widget; pathway progress visuals | S4 | Jul 6 – Jul 10 | 4 | #34–37, #84–86, #155 |
| WEB-13 | UAT fix-pass | S4–S5 | Jul 7 – Jul 14 | 5 | — |
| WEB-14 | Production deploy + smoke | S5 | Jul 15 | 1 | — |

### 4.3 Mobile (2 engineers, RN one codebase)

| ID | Task | Sprint | Dates | Days | Excel refs |
|---|---|---|---|---|---|
| MOB-00 | Mobile env-driven API base URL; Keychain/EncryptedSharedPreferences for tokens; Face ID/Touch ID re-auth | S0 | May 13 – May 15 | 3 | #109, #110 |
| MOB-01 | Strip champion/provider tab stacks (per scope cut); patient-only RN navigator | S1 | May 18 – May 19 | 2 | — |
| MOB-02 | HealthKit + Health Connect native modules; permission prompts at onboarding | S2 | Jun 1 – Jun 10 | 8 | #41, #42 |
| MOB-03 | Omron BLE pairing + reading capture (BP cuff, scale, optional BGM) via SDK bridge | S2 | Jun 3 – Jun 12 | 8 | #43, #44 |
| MOB-04 | Patient onboarding UX (consent state pulled from Athena; HealthKit prompt; supplemental survey) | S2 | Jun 4 – Jun 12 | 7 | #7–22 |
| MOB-05 | Home screen: health score, to-dos, upcoming, threads, membership | S3 | Jun 15 – Jun 24 | 8 | #23–40 |
| MOB-06 | Three-thread messaging UI with attachments; push notifications | S3 | Jun 17 – Jun 26 | 8 | #51–55, #38–40 |
| MOB-07 | Care plan view + pathway content + reminders + readings | S3 | Jun 22 – Jun 26 | 5 | #80–86, #28–30 |
| MOB-08 | Membership page (mobile mirror) | S4 | Jun 29 – Jul 2 | 4 | #94–100 |
| MOB-09 | Push notification wiring (APNs + FCM) + reminder cadence honoring | S4 | Jun 30 – Jul 6 | 5 | Rules&Notifications |
| **MOB-10** | **Mobile dev branch hard-start (full assembly + integration with all backend APIs)** | **S4** | **Jul 2 – Jul 14** | **9** | All |
| MOB-11 | AI brief mobile render (recommendations on care plan); wellness score widget | S5 | Jul 15 – Jul 20 | 4 | #150–155 |
| MOB-12 | Offline-queue persisted to MMKV (with encryption); retry-on-reconnect | S5 | Jul 15 – Jul 17 | 3 | #105 |
| MOB-13 | iOS TestFlight build for internal UAT | S5 | Jul 21 – Jul 23 | 3 | — |
| MOB-14 | Android Closed Track Play Console build | S5 | Jul 24 – Jul 27 | 3 | — |
| MOB-15 | UAT-2 fix-pass | S5–S6 | Jul 28 – Jul 31 | 4 | — |
| **MOB-16** | **Mobile go-live (both stores, AI-integrated)** | S6 | Aug 3 | 1 | — |

### 4.4 AI Integration / Intelligence (1 backend + 1 ML engineer = AI pod)

| ID | Task | Sprint | Dates | Days | Constraint |
|---|---|---|---|---|---|
| AI-01 | Feature catalog + AIBrief data contract definition | S3 | Jun 22 – Jun 24 | 3 | Schema only (allowed pre-Jul-1) |
| AI-02 | Eval harness scaffolding (test cases for brief, recs, wellness score) | S3 | Jun 25 – Jun 30 | 4 | Allowed pre-Jul-1 |
| AI-03 | Retrieval layer (raw Athena pull + HealthKit features + check-ins) — non-AI scaffolding | S3–S4 | Jun 22 – Jun 30 | 5 | Allowed pre-Jul-1 (data prep, not AI) |
| **AI-04** | **AI brief generator live** (rule-based + retrieval-augmented) | **S4** | **Jul 1 – Jul 6** | **4** | Strict window start |
| **AI-05** | **Recommendation engine** (rules-based suggestion catalog → ranked recs with reason) | **S4** | **Jul 2 – Jul 9** | **6** | Strict window |
| **AI-06** | **Wellness score algorithm** (Sarah defines weights; we implement) | **S4** | **Jul 6 – Jul 10** | **5** | Strict window |
| **AI-07** | **Feedback loop persistence** (accept/reject/edit + reason) | **S4** | **Jul 9 – Jul 13** | **3** | Strict window |
| AI-08 | UAT fix-pass on AI surfaces | S4 | Jul 13 – Jul 14 | 2 | — |
| AI-09 | Mobile AI surfaces stabilization | S5 | Jul 21 – Jul 28 | 6 | Post web go-live |

### 4.5 Athena Integration (1 backend dev, leads to BE-06 above)

Already covered in §4.1 BE-06 (Sprint 1, May 25 – Jun 2). Dependent on AS-3 (access by May 25). Webhook router from BE-02. Athena domain split: orders, labs, imaging, results, consents, demographics, appointments, HIE. Conflict resolution rule TBD per Question F16. Required Open Questions to be answered: Excel Open Questions #1, 2, 4, 25.

### 4.6 Spruce Integration (1 backend dev, leads to BE-05 above)

Already covered in §4.1 BE-05 (Sprint 1, May 20 – May 27). Spruce trial enrolled this week; production credentials by May 22 (AS-4). API + webhooks docs already analyzed. Required Open Questions: Excel #3, #13, #14, #15.

### 4.7 Keragon Integration

**Recommendation: deprecate from Phase-1.** Session-1 confirmed Omron + HealthKit direct integration. Keragon was in the prior plan as an EHR-wearable middleware. Spend zero engineering days on Keragon. If Sarah wants it preserved as a future option, re-evaluate post-launch (P2/P3).

### 4.8 Auth / Security

Covered in BE-01, BE-13, WEB-02, WEB-03, MOB-00. Specifically:
- MFA (TOTP) for all clinician roles; optional for members (Q7 decision pending Sarah).
- Face ID / Touch ID re-auth on mobile foreground after configurable timeout.
- httpOnly cookies for web; Keychain/EncryptedSharedPreferences on mobile.
- Audit log every PHI read & write.
- Boot-time secret validation (no `dev-only-change-me` fallback in prod).
- 7-year retention strategy: warm tier in Postgres for 18 months, S3 Glacier afterward.

### 4.9 Infrastructure / DevOps (1 part-time engineer)

| ID | Task | Sprint | Dates | Days |
|---|---|---|---|---|
| INF-01 | AWS HIPAA-eligible account + BAA; KMS keys; Secrets Manager wiring | S0–S1 | May 13 – May 22 | 5 |
| INF-02 | Terraform for dev/staging/prod; multi-AZ Postgres; Redis; ECS Fargate; SES | S1 | May 22 – Jun 5 | 8 |
| INF-03 | GitHub Actions CI: lint + typecheck + prisma validate + unit tests | S0 | May 13 – May 15 | 3 |
| INF-04 | Logging (CloudWatch or Datadog), tracing (OpenTelemetry), error tracking (Sentry) | S2 | Jun 1 – Jun 9 | 5 |
| INF-05 | Backup + PITR; restore drill | S3 | Jun 18 – Jun 22 | 3 |
| INF-06 | Prod cutover runbook + DNS + WAF | S4 | Jul 8 – Jul 14 | 5 |
| INF-07 | Mobile distribution: TestFlight + Play Console pipelines | S4–S5 | Jul 8 – Jul 23 | 6 |

### 4.10 QA / Testing (1 SDET, plus dev-time unit tests)

| ID | Task | Sprint | Dates | Days |
|---|---|---|---|---|
| QA-01 | Test plan + UAT scenarios per Excel feature ID | S0–S1 | May 13 – May 27 | 7 (interleaved) |
| QA-02 | Smoke + regression suite (Playwright web, supertest backend) | S1 | May 18 – Jun 1 | 8 |
| QA-03 | Integration tests against Spruce sandbox + Athena sandbox | S1–S2 | May 25 – Jun 12 | 10 (interleaved) |
| QA-04 | Cross-role functional + RBAC | S3 | Jun 15 – Jun 26 | 8 |
| QA-05 | UAT-1 support during web shell UAT (Jul 1 – Jul 14) | S4 | Jul 1 – Jul 14 | 10 |
| QA-06 | AI surface eval review with Sarah + clinical | S4 | Jul 9 – Jul 14 | 4 |
| QA-07 | Web prod smoke + regression | S5 | Jul 15 – Jul 17 | 3 |
| QA-08 | Mobile (Detox or Maestro) iOS + Android | S5 | Jul 15 – Jul 31 | 12 (interleaved) |
| QA-09 | UAT-2 mobile support | S5–S6 | Jul 29 – Aug 3 | 4 |

### 4.11 UAT Support (parallel to dev from Jul 1)

| ID | Task | Sprint | Dates | Days |
|---|---|---|---|---|
| UAT-1 | Web shell UAT cycle with Sarah/Bhairavi/clinical team — bug intake, triage, fix, retest | S4 | Jul 1 – Jul 14 | 10 |
| UAT-2 | Mobile UAT cycle | S5–S6 | Jul 29 – Aug 3 | 4 |

### 4.12 Deployment / Release Prep

| ID | Task | Sprint | Dates | Days |
|---|---|---|---|---|
| DEP-01 | Web prod release rehearsal in staging | S4 | Jul 10 | 1 |
| DEP-02 | Web prod release (Jul 15) | S5 | Jul 15 | 1 |
| DEP-03 | iOS TestFlight → public release (Jul 23 → Aug 3) | S5 | Jul 23 – Aug 3 | (Apple review = up to 48h, plan for it) |
| DEP-04 | Android Closed → Open Beta → Production (Jul 27 → Aug 3) | S5 | Jul 27 – Aug 3 | (Play review faster, plan 24h) |

**Critical:** Apple TestFlight → App Store production review can take 24–48 hours. Submitting on Aug 1 is too late if Aug 3 is the hard ship date. **iOS production submission must happen by EOD Wed Jul 29.** This forces all iOS UAT issues to be closed by Tue Jul 28.

---

## 5. Resource & Parallelization Analysis

### 5.1 Stream Mapping (where each task lands by week)

| Week | Backend (2) | Web FE (2) | Mobile (2) | AI Pod (2) | DevOps (1) | QA (1) | Sarah | Bhairavi | Eric |
|---|---|---|---|---|---|---|---|---|---|
| W May 12 | BE-01,02,03 | WEB-01,02 | MOB-00 | — | INF-01,03 | QA-01 | Conflict reso + Athena onboard | Aug 3 vs Aug 15 reconcile | Contract update |
| W May 18 | BE-04,05,06 | WEB-03 | MOB-01 | — | INF-01,02 | QA-02 | Athena access | — | — |
| W May 25 | BE-05,06,07 | WEB-03 | MOB-02 | — | INF-02 | QA-02,03 | Nomenclature freeze | — | — |
| W Jun 1 | BE-07,08,09,11 | WEB-04,05 | MOB-03,04 | — | INF-02,04 | QA-03 | Care-plan structure | — | — |
| W Jun 8 | BE-09,10,12,13 | WEB-05 | MOB-04 | — | INF-04 | QA-03 | Pathway content #1 | — | — |
| W Jun 15 | BE-14 | WEB-06,07,08 | MOB-05,06 | — | INF-05 | QA-04 | Pathway content #2 | — | — |
| W Jun 22 | BE-14,15,16 | WEB-07,08,09 | MOB-06,07 | AI-01,02,03 | — | QA-04 | AI brief spec | — | — |
| W Jun 29 | BE-17,18,19 | WEB-10 | MOB-08,09 | AI-03 | — | QA-04 | UAT prep | — | — |
| **W Jul 1** | **BE-20** | **WEB-11** | **MOB-10** | **AI-04,05** | **INF-06** | **QA-05** | **UAT-1** | — | UAT oversight |
| W Jul 6 | BE-20,21 | WEB-11,12 | MOB-10 | AI-05,06 | INF-06 | QA-05 | UAT-1 | — | — |
| W Jul 13 | BE-21 | WEB-13 | MOB-10 | AI-07,08 | INF-06,07 | QA-05,06 | UAT-1 close | — | Go-live decision |
| **W Jul 15** | BE-21,22 | **WEB-14** | MOB-11,12 | AI-09 | INF-07 | QA-07 | — | — | Web go-live |
| W Jul 20 | BE-22,23 | — | MOB-13 | AI-09 | — | QA-08 | — | — | — |
| W Jul 27 | BE-24 | — | MOB-14,15 | — | — | QA-08,09 | UAT-2 | — | — |
| **W Aug 3** | BE-24 | — | **MOB-16** | — | — | QA-09 | — | — | Mobile go-live |

### 5.2 Parallelization Map

**Can run in parallel (independent or buffered):**
- Backend integration adapters (Athena, Spruce) — independent of FE
- Web FE auth + admin tool — independent of backend integrations as long as contracts are mocked
- Mobile shell + auth — independent of backend integrations
- DevOps and QA test infra — orthogonal to feature work
- AI pod schema/contract/eval work pre-Jul-1 — independent of feature delivery
- UAT-1 and AI integration both inside Jul 1–14 — share team but distinct streams

**Cannot run in parallel:**
- Care plan UI (WEB-07) must precede AI brief render (WEB-11). Sequenced inside Sprint 3 → Sprint 4.
- Real Athena adapter (BE-06) blocks patient state sync, patient onboarding, AI retrieval. Until BE-06 lands, mocks everywhere.
- Real Spruce adapter (BE-05) blocks messaging end-to-end test.
- AI-04..AI-07 cannot start until Jul 1 (user constraint).
- Mobile MOB-10 (full assembly) cannot meaningfully start until backend APIs from Sprint 3 are stable.
- iOS app store submission must precede iOS prod release by ≥48h.

**Risky parallel sessions (resource overload):**
- Sprint 4 (Jun 29 – Jul 14): backend doing wearables + membership + AI integration + UAT fixes; FE doing UAT fixes + AI brief render + wellness widget; mobile starting; QA running UAT-1; DevOps doing prod cutover prep. **Every single role is pegged at 100%**. Any holiday, sickness, or external blocker = slip.

### 5.3 Resource Dependency Map (text form)

```
Sarah → (Athena access, nomenclature, pathway content, AI brief spec, wellness algo,
        eligibility criteria, alert thresholds, refund policy)
Bhairavi → (Aug 3 vs Aug 15 reconcile, payments BAA decisions, BAAs list approval)
Eric → (contract, scope cuts, escalations)
Tech Lead → (architecture decisions, code review, demo fallback removal sign-off)
Backend 1 → (Athena adapter, Patient state, Care plan, Membership)
Backend 2 → (Spruce adapter, Messaging, Notifications, Workers)
Web FE 1 → (Auth, Provider portal, AI brief render)
Web FE 2 → (Admin screening, Care Champion portal, Membership UI)
Mobile 1 → (RN navigator, HealthKit, Home/Care plan)
Mobile 2 → (Health Connect, Omron, Messaging UI)
AI Engineer → (AI-01..AI-09; pre-Jul-1 = data prep only)
DevOps → (Infra, CI, prod cutover, mobile pipelines)
QA → (Test suites, regression, UAT support)
```

### 5.4 High-Risk Overload Periods

| Period | Overloaded roles | Mitigation |
|---|---|---|
| **W Jul 1 – Jul 14 (Sprint 4 final weeks)** | Backend, Web FE, AI pod, QA, Sarah | (a) Sarah's UAT items are pre-prepared with test scripts ready Jun 26; (b) AI pod work is reduced to integration only (no model training surprises); (c) defect budget capped at 30 critical/high across web shell — if exceeded, web go-live moves to Jul 17 |
| **W Jul 20 – Jul 27** | Mobile, QA, DevOps | iOS and Android in parallel risk; mitigate by single RN codebase + Detox/Maestro shared test runs |
| **W Aug 3 (final week)** | QA, Mobile, DevOps, Sarah | iOS prod-store approval lead time. Submit Wed Jul 29. If Apple rejects, escalation path = next-day resubmit with hot-fix |

---

## 6. Risk Table

| ID | Risk | Impact | Probability | Mitigation | Owner |
|---|---|---|---|---|---|
| **R-01** | Aug 3 vs Aug 15 conflict — user has not formalized Aug 3 with Sarah/Bhairavi | **CRITICAL** | High | Eric to confirm with Bhairavi by EOD May 13. If Aug 15, this plan rebases 9 working days; if Aug 3, scope cuts mandatory | Eric |
| **R-02** | Athena access slips past May 25 | Critical | Medium | Daily Slack check-in from May 13; pre-built Athena fake-client with realistic schema mirroring; if slipped > 5 working days, escalate to drop mobile parity from Aug 3 | Sarah |
| R-03 | AI window (Jul 1–14) too short to integrate brief + recs + wellness + feedback | High | High | Pre-Jul-1 scaffolding (AI-01..03) front-loads contracts/eval; AI pod ringfenced; if missing Jul 14, AI launches Jul 22 on web only and mobile launches without AI Aug 3 then OTA Aug 10 | Tech Lead + Sanjeev |
| R-04 | Provider portal care-plan UX not designed → no Figma by May 22 | High | Medium | Reserve UX time in Sprint 0 and Sprint 1; Sudipta to confirm wireframes exist or budget for them | Sudipta |
| R-05 | Mobile parity in 23 working days unattainable for 84 patient features | High | High | Cut to "mobile P1 subset": exclude any clinician-mobile screens (Champion/Provider mobile already dropped); defer wellness score widget if needed | Sudipta |
| R-06 | Apple TestFlight → App Store review delays | High | Medium | Submit iOS prod build by Wed Jul 29 EOD. Have 1 hot-fix slot ready Jul 30–31 | Mobile lead |
| R-07 | Code's anti-patterns (demo fallback, fake clients silent fallback) carry into UAT | High | Medium | Sprint-0 hygiene is non-negotiable; PR checklist enforces "no fake-client fallback in NODE_ENV=production" | Tech Lead |
| R-08 | Care-plan UX evolves during UAT and breaks AI integration timing | High | Medium | Lock care-plan data model by Jun 19 (M-06); UI iterations after that touch presentation only | Sudipta + Sarah |
| R-09 | Three-thread vs two-thread (Session-1 vs Session-2) ambiguity | Medium | High | Resolve by EOD May 13 with Sarah; this plan assumes Session-2 model (provider↔champion internal-only; champion↔patient direct; provider never DMs patient) | Sarah |
| R-10 | Sarah's clinical content (pathway copy, education, reminder text) not authored in time | High | High | Sarah commits to: Weight Loss pathway content delivery by Jun 12; Perimenopause by Jun 19; both already partially scaffolded in xlsx Care Pathways sheet | Sarah |
| R-11 | Hint integration via Athena requires Athena-specific config that hasn't been confirmed | Medium | Medium | Verify at Athena tech kickoff; fall-back is read-only payment status pull (sufficient for Phase 1) | Backend lead |
| R-12 | HIPAA BAAs not signed for SendGrid/SES/Sentry/etc by go-live | High | Low | Bhairavi to assemble BAA list this week; default to SES, Sentry (HIPAA tier), CloudWatch (no third party) | Bhairavi |
| R-13 | Omron SDK Android maturity unknown; could require fallback to manual entry | Medium | Medium | Engineering spike in Sprint 1 (1 day) to confirm Omron Connect Android SDK availability and BLE direct path | Mobile lead |
| R-14 | Audit log + addendum-only correction model is novel — backend implementation overrun | Medium | Medium | Pattern locked in BE-13 (Sprint 2); same pattern reused for care plan + alerts | Backend lead |
| R-15 | UAT bug volume exceeds 30 critical/high in week 1 | Critical | Medium | Pre-UAT smoke test from QA in Sprint 3 closes 80% of trivial defects before UAT-1 starts; defect-budget circuit-breaker | Eric + QA |
| R-16 | Push notification compliance / TCPA / 10DLC for SMS | Medium | Medium | Spruce handles 10DLC; SES does not send PHI; pre-register 10DLC during Sprint 1 | Backend + Sarah |
| R-17 | Care Coordinator role scope undefined (Q23 in Excel) | Low | High | Plan ships without Care Coordinator role (Phase 1); add P2 | Sarah |
| R-18 | Multi-role-per-user (Session-2 decision) clashes with prior PRD enum role assumption | Medium | Medium | Schema: `User` has many `UserRole`. Refactor in Sprint 1 | Backend lead |
| R-19 | The remaining 24 PR-#-resolution items in `CFW_OPEN_QUESTIONS.md` get answered too slowly | Medium | High | Eric runs an open-questions standing meeting Tue/Thu 30 min until all P0/P1 closed (~Jun 10 target) | Eric |
| R-20 | Compressed Aug 3 ship → no time for clinical safety review by external clinician | High | Medium | Schedule clinical safety review in last 3 days (Jul 30–Aug 1) of mobile cycle, in parallel with regression | Sarah |

---

## 7. Reality Check

### 7.1 Unrealistic Expectations to Surface Now

1. **Aug 3 vs the team's actual May-12 agreement of Aug 15.** This is the single biggest reality issue. The team committed to Aug 15 mobile delivery in Session-2 today. The user is asking us to plan to Aug 3. If both client and program leadership do not agree on Aug 3 in writing **before Sprint 1 starts (May 18)**, the team will plan against Aug 15 informally and miss Aug 3. Recommendation: Eric must reconcile with Bhairavi **this afternoon, May 12**, and either (a) get Aug 3 commit, or (b) revert to Aug 15.
2. **158 features over 60 working days = 2.6 features/day.** That is unrealistic if features are net-new. It is achievable only because: (i) feature inventory is highly clustered (e.g., 11 auth features = 1 milestone), (ii) 7 AI/Data features compress into 10-day window, (iii) mobile is RN parity not re-implementation, (iv) ~30 features are admin/CMS/configuration that take less than a day each. If even 20 of the 118 P1 features turn out to be heavier than estimated, schedule slips.
3. **Mobile beating regression and prod-store approval in the final week.** Apple App Store review window is 24–48h typically. Android Play Store closed → open → production cascade takes 24–72h. A defect found Jul 31 is a real risk to Aug 3.
4. **Sarah is on the critical path for non-engineering inputs:** nomenclature, eligibility criteria, pathway content, AI brief structure, wellness score weighting, alert thresholds, refund policy. Sarah cannot also be the screening-decision human in production at launch — that workflow must be capacitated for 2+ reviewers by Aug 3.
5. **The current code is at ~14% completion** (per the forensic audit), not at the "skeleton ready" state v1 assumed. **Sprint 0 must invest 4 working days in hygiene before Sprint 1 truly starts.**

### 7.2 Dates That Are Highly Compressed (and what to watch)

| Date | Why compressed | Watchpoint |
|---|---|---|
| Jun 30 (M-10 web shell) | 36 working days for ~111 P1 features minus AI | Defect-budget check on Jun 22; if web shell at <70% functional, web shell goes to Jul 7, web go-live to Jul 22 |
| Jul 14 (M-13 AI complete) | 10 working days; AI pod must integrate, validate clinically, fix UAT-1 bugs | If AI brief not demoable Jul 8, AI launches web-only Jul 22 and mobile launches Aug 3 without AI then OTA |
| Jul 15 (M-14 web go-live) | Depends on UAT-1 defect close | Cut-line: 0 critical, ≤5 high open at go-live |
| Aug 3 (M-19 mobile go-live) | Apple/Google review window; 23 working days of dev | iOS prod build EOD Jul 29 is the real internal deadline |

### 7.3 Assumptions That MUST Hold for Aug 3

- **AS-1 team size ≥ 9 FTE engineering.** If less, plan rebases.
- **AS-3 Athena creds by May 25.** Worst case May 27 still survivable; May 29+ does not.
- **AS-4 Spruce production creds by May 22.** If not, web shell loses messaging completeness by Jun 30.
- **AS-8 mobile = RN parity, not native rewrite.**
- **R-01 resolved: Aug 3 vs Aug 15 in writing by May 13.**
- **R-10 Sarah's clinical content lands on schedule** (Weight Loss pathway by Jun 12; Perimenopause by Jun 19; nomenclature by May 22; refund policy by Jun 26).
- **Zero scope creep on AI** beyond the 7 AI/Data P1 items.
- **No interruption from US Memorial Day (May 25) or Juneteenth (Jun 19)** on dev side — they are India team work days.

### 7.4 Recommended Scope Prioritization (if any of the above slip)

Apply **in this order** if any milestone is endangered:

1. **Defer Care Coordinator role entirely** (Excel Q23). Save: 3 days FE.
2. **Defer multimedia attachment in messaging beyond images** (videos, links). Save: 4 days mobile + 2 days BE.
3. **Defer wellness score widget on mobile** (web only). Save: 4 days mobile + 2 days AI.
4. **Defer KPI/reporting dashboard for admin** (Excel #146). Save: 4 days FE.
5. **Defer compliance/quality view** (Excel #147). Save: 3 days FE.
6. **Defer push notification preference center** (per-category opt-out). Save: 3 days BE + 2 days FE.
7. **Defer Android first cut to Aug 10**, ship iOS only on Aug 3. Save: 5 days mobile + 2 days QA.
8. **Defer Athena write-back of clinical notes** (visit summary remains pulled, but our notes do not push back to Athena until Phase 2). Save: 4 days BE.

Total savings if all 8 deferred: ~33 person-days, recovering roughly 5 calendar working days for the highest-risk paths.

### 7.5 What Must Be Confirmed in Today's / Tomorrow's Sessions (May 12–13)

| Topic | Source | Owner |
|---|---|---|
| **Confirm Aug 3 vs Aug 15** | User constraint vs Session-2 agreement | Eric → Bhairavi |
| **Care plan structure and required fields** | Session-2 deferred to "tomorrow's session" + Excel Open Q #5 | Sarah |
| **Care pathway framework + alert thresholds + data viz requirements** | Session-2 next-meeting agenda | Sarah |
| **AI system architecture: brief format + context engine + chart consolidation** | Session-2 next-meeting agenda | Sarah + AI engineer |
| **Three-thread vs Session-2's "champion↔patient + champion↔provider internal"** (R-09) | Conflict between Session-1 and Session-2 | Sarah |
| **Multi-role-per-user (Session-2 decision)** schema impact (R-18) | Session-2 | Sarah + Tech Lead |
| **Athena access — sandbox + dev creds timing** | Sarah's Thursday onboarding call | Sarah |

---

## 8. Net Changes vs Prior Plan v1 (`CHFW – Detailed Execution Plan (Sprint Based).docx`)

| v1 element | v1 said | v2 says | Why changed |
|---|---|---|---|
| Sprint windows | Include weekends (e.g., 04 May – 15 May spans Sat+Sun) | Working days only | User's new constraint |
| Stabilization | 3 calendar days per sprint | 2 working days per sprint (last 2 WD) | User's new constraint |
| AI work | S2-01 (May 21–27) "Feature engine + care plan generator", S3-03 (Jun 22–23) "RAG retrieval baseline", S4-01 (Jun 29–Jul 2) "AI reasoning integration" | All AI work shifted to Jul 1–14 strict window | User's new "no AI May 18 – Jul 1" rule |
| Mobile track | Absent | Dedicated mobile track from Jul 2 | User's new Mobile-by-Aug-3 target |
| Sprint count | 6 sprints | 7 sprints (Sprint 0 hygiene + 6 main) | Required because current code is anti-pattern-laden, not "skeleton functioning" as v1 assumed |
| Web go-live | Implicit at Aug 3 | Explicit Jul 15 | User's new web-go-live-Jul-15 target |
| Mobile go-live | Aug 14 | Aug 3 | User constraint (and the principal reality-check item — see §7.1) |
| Production go-live | Aug 31 – Sep 2 | (web Jul 15, mobile Aug 3 — no separate prod-go-live row) | User collapsed go-live into the milestone dates |
| Keragon | Sprint 1 task S1-04 (1 day) | Removed | Session-1 confirms Omron + HealthKit direct, no Keragon |
| Authentication scope | "Auth + RBAC" generic | Itemized: MFA, biometric, Face ID re-auth, OTP optional, session timeout, audit | Session-1 NFR explicit |
| Care plan template | Single | Plural with pathways (Weight Loss + Perimenopause already scoped in xlsx) | Excel + Session-2 |
| Patient sign-off | Not mentioned | Flagged W1 conflict — Session-2 says no sign-off, MD builds with patient | New decision |

---

## 9. What Happens After This Document Is Approved

1. **Today (May 12 EOD):** Eric reconciles Aug 3 vs Aug 15 with Bhairavi. Document result in Slack.
2. **Wed May 13:** Sprint 0 starts. Sarah's Athena onboarding call. Care pathway / AI architecture session.
3. **Thu May 14:** Hygiene sprint mid-check; spike on Omron Android SDK availability.
4. **Fri May 15 (M-00):** Sprint 0 review. W1–W15 conflict log closed. Roles renamed. CI green. Demo fallback gone. Multi-role-per-user schema landed.
5. **Mon May 18:** Sprint 1 begins. AI work prohibited from this day until Jul 1.

— End of plan v2.

---

**Companion documents in this repo:**

- `CFW_FORENSIC_AUDIT.md` — current code state vs PRDs (the technical baseline this plan corrects).
- `CFW_SESSION_PREP.md` — connected story across PRDs ↔ charts ↔ Session-1 ↔ Spruce ↔ code.
- `CFW_OPEN_QUESTIONS.md` — 247 open questions and 15 explicit contradictions (W1–W15).
- `CHFW_EXECUTION_PLAN_v2.md` — **this document**.

**Source citations:**

- [Spruce API Overview](https://developer.sprucehealth.com/docs/overview)
- [Spruce Webhooks Overview](https://developer.sprucehealth.com/docs/webhooks-overview)
- [Spruce Integration Guide](https://developer.sprucehealth.com/docs/integration-guide)
