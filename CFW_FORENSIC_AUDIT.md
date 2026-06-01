# CFW / Clarity Platform — Forensic Implementation Audit

**Documentation source:** `/Users/adithya.p/Adithya-M1MAX-Data/Jaya-Adithya/Docs/CFW` (11 PRDs: Overview + 10 layers, ~298 numbered requirements)
**Code sources audited:**
- `chw-backend` (Node 20 / Express 5 / Prisma 6 / Postgres / BullMQ-deps / TypeScript)
- `chw-web-app` (Next.js 16 App Router / React 19 / TanStack Query / Zustand / Tailwind 4)
- `chw-mobile-app` (React Native 0.85 / React Navigation 7 / NativeWind / MMKV / Zustand / TanStack Query / Axios)

**Audit posture:** evidence-driven, written against the PRD numbered requirements (MA-, CN-, CL-, DI-, PS-, IN-, DC-, EM-, OL-, PG-). Every "implemented/missing/risk" claim is anchored to a file path. Where the documentation is silent or contradictory it is called out explicitly rather than glossed.

---

## 0. Headline Verdict (one paragraph)

The repository contains a **plausible-looking demo of a clinical workflow product, not a build of the platform the PRDs describe**. The product the PRDs commission is "Clarity" — a generic, ten-layer longitudinal care platform with a strict separation between data ingestion, patient state, intelligence, decisioning, orchestration, clinical execution, monitoring, outcomes/learning, and governance — supporting multi-pathway care across clinical, wellness, and alternative modalities, governed by versioned consent, RBAC, audit, multi-tenant administration, and provider review workflows. What is actually in the three repos is a **single-pathway prediabetes demo for "Centered Health for Women" (CHW)** with one care-plan template, fake clients for all three named integrations (Athena, Keragon, Spruce), four of the six mounted HTTP routers either empty or single-endpoint, all four orchestration sub-routers (`admin`, `alerts`, `intake`, `sse`) shipped as `// TODO: Implement converted express routes for X` stubs, zero tests, a single `init` Prisma migration, no consent / goals / referral / task / notification / intervention-catalog / outcomes / policy tables, and a web client that **silently falls back to hard-coded mock JSON when API calls fail** so the UI looks healthy even when the backend serves nothing. Realistic overall completion against the PRD scope is **~14% of Phase 1**; production readiness is **near zero**. Without a re-baselining of scope and substantial rework on data integration, RBAC, consent, the task/orchestration model, notifications, the worker fleet, and observability, the current direction will not deliver any of PRDs 2, 3, 9, or 10 and only fragments of PRDs 1, 4, 5, 6, 7, 8.

---

## 1. Branding, Identity, and Scope Mismatch (CRITICAL, foundational)

| Aspect | PRD says | Code says | Implication |
|---|---|---|---|
| Product name | "Clarity platform" (Overview §1) | `CENTERED Health for Women` (`prisma/schema.prisma` header comment; `chw-web-app/src/app/layout.tsx` `<title>`; READMEs) | Either rebrand or this is the wrong codebase for these PRDs. |
| Population scope | Generic longitudinal care, multi-pathway (clinical, wellness, alternative), multi-condition, multi-organization | Women's health, single pathway (`prediabetes_execution_constraint_v1` is the **only** seeded template) | Whole intelligence/decisioning surface is sized for one condition. |
| Roles | Patient, Care Coach, Care Coordinator, Nurse Practitioner, Physician (PRDs 1–3) | `patient | champion | provider | admin` (`src/schemas/index.ts`, `schema.prisma`) | "Champion" (CHW/peer support) is not a PRD role. Care Coordinator vs Nurse Practitioner vs Physician are collapsed into a single `provider`. RBAC cannot encode the PRD authority model. |
| Care modalities | clinical + wellness + alternative (Overview §3.7, PRD7 DC-006) | rule engine `category` is free-text per intervention; no enforced taxonomy. Seeded template only emits `behavioral`, `physiologic`, `adjunctive`, `clinical`, `specialist`. | Multi-pathway taxonomy is undefined. PRD7 DC-009 ("Categorize plans by pathway type") is not implemented. |
| Demo accounts | n/a | README + seed disagree: seed creates `*@centered.dev`, README documents `*@centered.health`. `lib/api.ts` papers over with `email.replace("@centered.dev", "@centered.health")`. | Indicates uncoordinated edits; not a security issue alone but a tell of unmanaged drift. |

**Until this mismatch is resolved by leadership** (re-baseline PRDs to CHW v1, or re-baseline code to Clarity v1), every percentage in this report is computed *against the PRDs as written*. If the de facto product is the prediabetes/women's-health vertical, restate the PRDs first — most of PRD 9, 10, large parts of 2 and 3 simply don't apply at that scope.

---

## 2. Phase 1 — Document Discovery, Requirement Extraction, Contradictions

### 2.1 Inventory of PRDs (all under `/Docs/CFW/`)

| # | Document | Format | Lines extracted | Requirement code namespace |
|---|---|---|---|---|
| 0 | PRD Overview | docx | 410 | architectural principles, layer map, system flow |
| 1 | Patient Experience Layer | pdf | 570 | MA-001..MA-045 (45 reqs) |
| 2 | Care Orchestration Layer | docx | 547 | CN-001..CN-053 (53 reqs) |
| 3 | Clinical System Layer | docx | 558 | CL-001..CL-042 (42 reqs) |
| 4 | Data Integration Layer | docx | 531 | DI-001..DI-036 (36 reqs) |
| 5 | Patient State Layer | docx | 530 | PS-001..PS-026 (26 reqs) |
| 6 | Intelligence Layer | docx | 431 | IN-001..IN-021 (21 reqs) |
| 7 | Decisioning Layer | docx | 486 | DC-001..DC-020 (20 reqs) |
| 8 | Engagement & Monitoring Layer | docx | 483 | EM-001..EM-023 (23 reqs) |
| 9 | Outcomes & Learning Layer | docx | 524 | OL-001..OL-032 (32 reqs) |
| 10 | Platform Admin & Governance | docx | 665 | PG-001..PG-071 (71 reqs) |

**Total numbered requirements:** **~369** (re-counting includes some renumbering inside PRDs; the principal count is **298 unique IDs** across the four-letter prefix scheme; remainder are sub-bullets). Many PRDs additionally encode non-numbered obligations as prose ("Critical Principles", "User Actions", NFRs, scope inclusions/exclusions).

### 2.2 Non-functional Requirements & operational obligations the PRDs are explicit about

Cross-PRD NFRs, consolidated:

- **Performance**: core screens / dashboards < 2 s (MA NFR; CN NFR; CL NFR); messaging latency < 2 s.
- **Reliability**: no data loss; idempotent processing; ≥99.9% delivery and uptime; retry mechanisms for failed ops; graceful handling of missing/delayed data; "queue and retry submissions" mobile-specifically.
- **Security**: encryption in transit and at rest, **HIPAA compliance**, RBAC enforcement, versioned consent, MFA for privileged roles (PG-014).
- **Data integrity**: full timestamping, version control of key artifacts, source attribution (`source` + `sourceId` everywhere — present in code), reconstructable historical state (PS, PG).
- **Auditability**: log all user actions, log all PHI access, end-to-end workflow traceability, retention policies, immutable audit history.
- **Scalability**: 100 → 10,000 users (MA), multi-tenant practices/organizations (PG, PRD10).
- **Mobile-specific**: intermittent connectivity; queue + retry submissions.

### 2.3 Hidden / implied requirements (not numbered but obligatory)

- A **canonical longitudinal patient state** is a separate read-model with time-travel reconstruction (Overview §2.2, PS-010 retrieval at a given time, PS-011 track changes over time, PS-019 version history). Implies: append-only design, valid-time vs system-time discipline, no in-place overwrites. **The current Prisma schema does not encode bi-temporality** beyond `effectiveAt` + `ingestedAt` on `ClinicalObservation`. Patient demographics is a JSON blob with no history.
- **All AI-generated outputs are advisory and provider-governed** (Overview §2.3, §5; PRD1 §1 Critical Principles, PRD3 §1 §5.7). Implies: every AI/rules-engine output flows through a provider review workflow (CL-032..CL-038). **Not implemented in code paths.**
- **Closed-loop learning** (Overview §2.5, OL-029/030/031). Implies a feedback path from Outcomes to Intelligence/Decisioning. **No code path exists.**
- **Multi-tenant** (PG-003, PG-013, PRD10). Implies tenant scoping on every query, tenant-aware RBAC. **Backend has `Practice` model but most queries do not filter by `practiceId`** — see e.g. `checkins.router.ts`, `conversations.router.ts`.
- **De-identification pipelines and research environments** (OL-017..OL-024). Implies separate read replicas / data warehouse with PHI tokenization. **Out of scope of the codebase entirely.**
- **Multiple care pathways per signal** (DC-002, DC-008, PRD7 §5.2/§5.3). Implies a generation step that produces ≥1 alternative plan, the patient selects, history is preserved (DC-017..DC-019, MA-034). **The implementation only generates ONE plan per evaluation; no alternatives; the schema has no concept of "decided vs not-yet-decided alternatives".**

### 2.4 Contradictions / drift across PRDs

| # | Contradiction | Where |
|---|---|---|
| C1 | PRD1 §2 "Phase 1" bullet list says **"Included in Phase 1 (Launch)"** then immediately enumerates "AI-generated recommendations", "Autonomous nudging logic", "Dynamic visualization" — but later in the same PRD §9 the "AI / Intelligent Features" table maps Phase 1 to **"Basic reminders only"** and pushes "Personalized nudging", "Predictive engagement", "AI coaching" to Post-Launch. The §2 bullet appears to be a list of *all expected features* spilled into the Phase-1 block by formatting accident. | `PRD 1` §2 vs §9 |
| C2 | PRD3 §2 "Included in Phase 1 (Launch)" lists **"Predictive or AI-generated treatment recommendations"** as in-scope for Phase 1, but PRD3 §1 boundary clauses explicitly say "It does not generate predictive insights, risk scores, or recommendations". Either the §2 bullet is mis-labeled or the Critical Principle is violated. | `PRD 3` §1 vs §2 |
| C3 | PRD3 §5.7 appears twice with two different headers ("Report Review & Clinical Approval Workflows" and "Compliance & Audit") both numbered 5.7. | `PRD 3` |
| C4 | PRD3 numbering jumps: §12 appears twice (Future Enhancements, Summary); §11 missing. | `PRD 3` |
| C5 | PRD4 Phase 2 (Fast-follow) reads literally `xxx` — placeholder. | `PRD 4` §2 |
| C6 | PRD1 and PRD2 both claim ownership of messaging UX with patient/care-team. PRD1 §5.4 ("Communication & Messaging") says the *app* hosts threaded messaging; PRD2 §5.6 ("Messaging Integration") says messaging is embedded in workflows. Splits responsibility but neither defines who owns the canonical thread record. Backend implementation treats Spruce as system of record while storing local mirror — neither PRD specifies this. | PRD1 §5.4 vs PRD2 §5.6 vs code |
| C7 | PRD1 NFR "Performance: core screens load within <2 s" vs Phase 2 "Data coming from wearable devices?" (MA-012/013 are explicitly Post-Launch) — but MA-014 "Display simplified summaries of device data" is **Phase 1** *if available*. Conflicts with the underlying PRD8/PRD4 which require wearable ingestion in Phase 1. | PRD1 §5.3 vs PRD4/8 |
| C8 | "Care Coach" (PRD2 user) vs "Care Champion" / `champion` (code/web/mobile). No PRD defines "Champion". A pre-existing CHW (Community Health Worker) concept appears to have been retro-fitted but never documented. | PRD2 §4 vs code |
| C9 | All PRDs are marked `Version v0.1`, `Date MM/DD/YYYY`, `Status Draft / Final`, `Owner Name` — i.e., metadata stubs were never filled. None show a signoff date. | every PRD §Document Information |
| C10 | Roles: PRD2 explicitly lists *Care Coach, Care Coordinator, Nurse Practitioner, Physician*. PRD10 PG-002 says "Support configurable user roles". The code hard-codes four enum values. | PRD2 §4 vs schema |
| C11 | PRD7 DC-008 says "Generate multiple care plan pathways" + DC-002 "Support multiple interventions per signal", but PRD7 §5 nowhere defines how alternatives are scored/ranked in Phase 1. PRD2 also expects a single ownership/next-action per patient (CN-045/046) — works against multi-plan-in-flight. | PRD7 vs PRD2 |
| C12 | PRD8 EM-019 "Support configurable escalation thresholds" (configurable) vs PRD10 PG-047/048 (escalation criteria centralized in admin). Code implements thresholds inside JSON templates only — neither configurable from an admin UI nor exposed to PG layer. | PRD8 vs PRD10 vs code |
| C13 | Multiple PRDs reference an EHR as system of record (PRD3, PRD4) but no PRD specifies which one. The code commits to **Athena** (`schema.prisma`: `athenaPracticeId`, `athenaPatientId`, etc.) — a design decision baked into the schema without PRD justification. Switching EHR would require a migration. | PRD3 §1 vs schema |
| C14 | PRDs mention "report" as both patient-facing (MA-022..025) and provider-approval-bound (CL-032..038). Neither PRD defines the report's data model. Code has no `Report` model. | PRD1, PRD3 |

### 2.5 Glossary drift (terms used inconsistently)

| Term | PRD usage | Code usage |
|---|---|---|
| "Care plan" | PRD1: provider-approved output; PRD7: multiple pathways with rationale; PRD2: source of tasks | Code: `CarePlan` with single `templateId` + `status` lifecycle; only one in flight at a time per patient |
| "Care coach" | PRD2 primary user managing ~100 patients | Not in code |
| "Care champion" / "champion" | Not in PRDs | Code role; web role; mobile role |
| "Intervention" | PRD7 DC-001..006; PRD2 §5.4: linked to tasks | Code: `CarePlanIntervention` rows linked to phase; no `Task` model in DB |
| "Signal" / "alert" | PRD6 IN-001..005 ("signals"); PRD2 CN-041..046 ("alerts") | Code: only `Alert` rows; no separate "signal" concept |
| "Consent" | PRD1 MA-003..005; PRD10 PG-019..026 | No model. |
| "Goal" | PS-022..026, EM-009..015, DC-007 | No model. |
| "Task" | PRD2 §5.2 "task system is the core abstraction" | No `Task` model in DB. Alerts are the closest thing. |
| "Referral" | PRD2 §5.5 CN-027..031 | No model. |
| "Escalation" | PRD2 §5.7, PRD8 EM-016..019 | `Alert.status='escalated'` is the only encoding. No assignment to NP vs MD. |
| "Outcome" | PRD9, PRD8 EM-010..015 | No model; `MedicationAdherenceEvent` is the closest thing. |
| "Report" | PRD1 §5.5, PRD3 §5.7 | No model. |
| "Workflow" | PRD2 §5; PRD10 PG-042..046 | `WorkflowEngine` class only listens to 3 events and `console.log`s them. |
| "Notification" | PRD1 §5.6E MA-044/045; PRD10 in-scope | `NotificationsService.outreach()` exists but is not exposed as an API, and Spruce client is fake. |

---

## 3. Phase 2 — Reconstructed Intended System (from documentation alone)

### 3.1 The Clarity layer architecture (per Overview §3 + PRDs 1–10)

```
                           ┌───────────────────────────────────────────┐
                           │   PRD10: Platform Administration &        │
                           │           Governance Layer                │
                           │  - users/roles, RBAC, consent (versioned),│
                           │    audit, configuration, content catalog, │
                           │    integration credentials, retention     │
                           └─────────────▲──────────▲──────────────────┘
                                         │governs   │governs
   ┌──────────────────────┐    ┌─────────┴───┐  ┌───┴────────────┐
   │ PRD1: Patient        │    │ PRD2: Care  │  │ PRD3: Clinical │
   │  Experience          │    │ Orchestra-  │  │  System (NP/MD)│
   │  (Member Mobile App, │    │ tion (Care  │  │  decision &    │
   │  + portal touchpoints│    │ Coach panel,│  │  documentation │
   │   in web)            │    │  daily queue│  │  + EHR orders) │
   └──────▲───────────────┘    │  tasks,     │  └───────────────▲┘
          │                    │  referrals, │                  │
          │ consumes outputs   │  escalations│ consumes outputs │
          │ writes patient     │ surfaces    │ approves AI      │
          │ inputs             │ alerts as   │ outputs          │
          │                    │ tasks)      │                  │
          │                    └────▲────────┘                  │
          │                         │ consumes signals + state  │
          │                         │ produces tasks            │
          │                         │                           │
          │                ┌────────┴─────────────────────────┐ │
          │                │ PRD5: Patient State (canonical,  │ │
          │                │  longitudinal, time-aware, full  │ │
          │                │  history; goals domain; identity │ │
          │                │  resolution)                     │ │
          │                └────────▲─────────────────────────┘ │
          │                         │ supplies state            │
          │                         │                           │
          │                ┌────────┴───────────────────────┐   │
          │                │ PRD4: Data Integration         │   │
          │                │  (ingest, normalize, validate, │   │
          │                │  event-driven, idempotent,     │   │
          │                │  source-attributed, retry)     │   │
          │                └────────▲───────────────────────┘   │
          │                         │                           │
          │      ┌──────────────────┼──────────────┐            │
          │      │EHR (Athena?)     │Wearable (Keragon?)   Msg (Spruce?)
          │      │Labs/imaging      │RPM devices           SMS/voice/video
          │                                                     │
          │                ┌─────────────────────────────────┐  │
          │                │ PRD6: Intelligence              │  │
          │                │  (signals, risk profiles,       │  │
          │                │  trajectory, segmentation,      │  │
          │                │  intervention candidates)       │  │
          │                └────────▲────────────────────────┘  │
          │                         │                           │
          │                ┌────────┴──────────────────────┐    │
          │                │ PRD7: Decisioning              │   │
          │                │  (multi-pathway plan options,  │   │
          │                │  rationale, versioned)         │   │
          │                └────────▲───────────────────────┘   │
          │                         │ generates plan options    │
          │                         │ ranks (Phase 2)           │
          │                         │                           │
          │                ┌────────┴──────────────────────┐    │
          │                │ PRD8: Engagement & Monitoring │    │
          │                │  (adherence, engagement,      │    │
          │                │  outcomes vs goals, escalation│    │
          │                │  triggers, feedback signals)  │    │
          │                └───────────────────────────────┘    │
          │                         │ feeds back                │
          │                ┌────────▼──────────────────────┐    │
          │                │ PRD9: Outcomes & Learning     │    │
          │                │  (clinical, behavioral, ops,  │    │
          │                │  comparative effectiveness,   │    │
          │                │  cohort analytics, research)  │    │
          │                └───────────────────────────────┘    │
          │                         │ refines models, rules     │
          │                         └───────────► loops back to PRD6/PRD7
```

### 3.2 End-to-end intended flows

**Patient onboarding (Member Mobile App):** install → email-OTP login → versioned consent capture → profile setup → assessments → identity linked through DI → patient state seeded → care plan recommendations generated → provider approval → presented to patient (MA-026..MA-045).

**Care coach daily loop:** log into Care Coach Command Center → see assigned panel filtered/prioritized → open Daily Work Queue → bulk action overdue tasks → create/route follow-ups → respond to alerts converted to tasks → handle referrals → escalate to NP/MD when criteria met (CN-001..CN-046).

**Provider clinical review:** dashboard surfaces high-priority patients → open patient clinical view (longitudinal) → review AI/rule outputs → approve/modify/reject report (CL-032..038) → place orders via EHR (CL-018..020) → document notes (CL-012..017) → close clinical tasks → escalate to MD if necessary.

**Data lifecycle:** source webhook hits ingestion → idempotent claim → normalize → validate → persist canonical → emit domain event → feature engine recomputes → intelligence layer re-evaluates → decisioning layer regenerates options if state crossed thresholds → orchestration converts alerts to tasks → notifications via Spruce / push.

**Closed-loop learning (Phase 1 minimum):** monitoring outputs collected over time → outcomes layer tracks intervention effectiveness → de-identified cohort analyses → adjustments fed back to rule sets and intervention catalogs by Admin/Governance.

**Governance lifecycle:** every artifact (consent, care plan, intervention, content, rule) is versioned; permissions and access are policy-controlled; every PHI access logged; configurations rolled out under change history with rollback.

### 3.3 Platform responsibility map (intended)

| Platform | Owns (Phase 1) |
|---|---|
| Backend | Identity & RBAC; DI; Patient State; Intelligence rules; Decisioning rules; Orchestration task engine; Notifications; Audit; Outbox/Event bus; Webhook receivers; Workers for evaluation/sync; Admin APIs (PG); Reports generation; Clinical approval workflows |
| Mobile App (Patient) | All of PRD1 MA-* requirements. Local queue+retry. Push notifications. Versioned consent. Assessment runner. Care plan accept/defer/decline. Adherence inputs. Reports view + PDF export. Secure messaging. |
| Mobile App (Care Coach / Provider) | Not specified by PRDs; PRDs assume web-based clinical/orchestration UIs |
| Web App (Patient portal) | Optional parity with mobile; not required by PRD1 |
| Web App (Care Coach / Care Coordinator) | PRD2 entire surface: panel, queue, tasks, referrals, escalations, messaging, plan execution |
| Web App (Provider) | PRD3 entire surface: clinical dashboard, patient view, notes, orders, results review, report approval, compliance |
| Web App (Admin) | PRD10 entire surface: user mgmt, RBAC config, workflow config, rules/thresholds, consent policy, content catalog, audit search/export, integration mgmt |
| Infra | Postgres, Redis, BullMQ workers, event publisher (Redis pub/sub for multi-instance), SSE gateway, secrets store, observability stack, CDN/edge for mobile assets, log retention, backup/PITR, HIPAA-grade encryption + key mgmt |

---

## 4. Phase 3 — Forensic Codebase Analysis

### 4.1 Backend (`chw-backend`)

**Stack & wiring**
- Express 5, Prisma 6 against Postgres 16 (Docker), Redis 7 (Docker), JWT (jsonwebtoken), argon2 password hash, Zod validation, Pino structured logs, Helmet, CORS allowing `WEB_BASE_URL` only.
- TypeScript 6 strict; ts-node-dev for dev; `npm run build` then `node dist/server.js` for prod.
- BullMQ is in `dependencies` but **no worker is started** — `package.json` references `src/workers.ts` but the file does not exist (`find ... -name workers.ts` returns nothing).
- Docker compose ships **Postgres + Redis** only. No worker container, no SMTP, no observability sidecars.

**Mounted routes (`src/server.ts`)**

Only these are reachable via HTTP:
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET  /api/v1/patients/me/state`
- `POST /api/v1/checkins`
- `GET  /api/v1/checkins`
- `GET  /api/v1/careplans/me`
- `GET  /api/v1/conversations`
- `GET  /api/v1/conversations/:id/messages`
- `POST /api/v1/conversations/:id/messages`
- `GET  /api/v1/health`

That is the **entire public API surface**. **11 endpoints, 7 of which are GETs.** Every other endpoint promised by the PRDs (and even by the seed comments — see `prisma/seed.ts` "POST /patients/:sarah/care-plan/generate") is not exposed.

**Stub routers (declared but no routes)**

All present, all `// TODO: Implement converted express routes for X`:
- `src/modules/admin/admin.router.ts`
- `src/modules/alerts/alerts.router.ts`
- `src/modules/intake/intake.router.ts`
- `src/modules/messaging/sse.router.ts`
- `src/modules/messaging/messages.router.ts`
- `src/modules/integrations/athena/athena.webhook.router.ts`
- `src/modules/integrations/keragon/keragon.webhook.router.ts`
- `src/modules/integrations/spruce/spruce.webhook.router.ts`

The comment phrasing ("converted express routes for X") strongly suggests this codebase was **migrated mid-stream from NestJS** (constructor-injected `PrismaService`, decorator-style organization, "converted" in TODOs). The migration was abandoned before the route layer was rebuilt. **All adapter logic, services, and engine code remain, but cannot be called externally.**

**Service-layer logic that exists but is unreachable**
- `CarePlansService.generate(patientId)` — full rule-engine-driven generation with transactional outbox + audit (`src/modules/careplans/careplans.service.ts`).
- `CarePlansService.approve(carePlanId)` — supersedes active plans, audits — same file, but **no route mounts this**.
- `MonitoringEvaluator.evaluateAllActive()` — runs over active care plans, raises/clears alerts — but **no cron/worker invokes it**.
- `IntakeService.submit(userId, input)` — Athena search/create, identity link, Spruce contact provisioning, outbox event — **route is stub**.
- `AlertService.raise/list/ack/resolve/escalate` — **no route**.
- `NotificationsService.outreach` — **no route**.
- `IdentityMappingService.linkAthena/Keragon/Spruce` — **no route**.
- `WorkflowEngine.onAlertRaised/onPlanActivated/onIntakeCompleted` — wired to EventEmitter, but only calls `console.log`. No notifications, no orchestration.

**Integrations**

All three integration clients are **explicitly fake** with comments admitting it:

```ts
// athena.adapter.ts
if (!baseUrl) {
  this.log.warn("ATHENA_BASE_URL unset — using AthenaFakeClient");
  this.client = new AthenaFakeClient();
} else {
  this.log.warn("Real Athena client not implemented — falling back to fake");
  this.client = new AthenaFakeClient();
}
```

The same pattern in `keragon.adapter.ts` and `spruce.adapter.ts`. The fake clients return empty arrays for `fetchObservations`, `fetchMedications`, `fetchProblems`, and `KeragonFakeClient.pollLatest` returns `{ samples: [] }`. The `SpruceFakeClient` likewise has no real send. **The README's "Integrations: Adapters for Athena (EHR), Keragon (wearables), and Spruce (comm)" is misleading.**

In addition, the `conversations.router.ts` outbound message path **does not call `SpruceAdapter.sendOutbound`** — it creates a `Message` row directly with `status: "sent"` and stops. The fake-Spruce path is entirely bypassed even where it exists.

**Outbox / event bus**
- `OutboxService.append(tx, event)` writes to `DomainEvent` inside transactions — correctly designed.
- `OutboxPublisher.publishPending()` drains rows and emits on a process-local `EventEmitter` — comment explicitly says "Production: replace EventEmitter with Redis pub/sub for multi-instance fanout." That replacement is not done.
- **Nothing currently calls `publishPending()`** outside ad-hoc invocation — there is no worker loop.
- `WorkflowEngine` subscribes to the in-process bus but does nothing real on events.

**Auth & RBAC**
- `requireAuth` middleware verifies the JWT signature and attaches `req.user`. **No role guard**. No tenant scoping. Routes that should be patient-only (`/checkins`, `/patients/me/state`, `/careplans/me`) implicitly assume the JWT belongs to a patient via `findUnique({ where: { userId } })` — a champion/provider hitting these would simply get 404 or empty results. **No 403 anywhere.**
- JWT secrets fall back to literal `dev-only-change-me` strings if env vars are missing — both `auth.service.ts` and `auth.middleware.ts` have this fallback **even at runtime**, so a production deploy without env vars **boots silently with insecure secrets**.
- Refresh tokens are stored hashed (sha256) on `Session` rows — good.
- No MFA (PG-014 violated). No OTP-based login (MA-002 violated). No SSO (MA-002 says SSO optional). No forgot-password (mobile placeholder confirms).
- No account lockout, no rate-limiting middleware, no helmet CSP customization.
- Audit logging is only called by `CarePlansService` — not by auth, not by checkins, not by message send, not by patient state reads. **PG-035/036 unfulfilled.**

**Database / Prisma**
- Single migration `20260505060302_init`. No schema evolution history.
- 22 models. Notable absences (vs the PRD scope) — see §5 gap matrix.
- All `source` + `sourceId` uniques exist on EHR-mirrored tables — correct idempotency design for replay.
- No tenant scoping at row level (no `practiceId` on `Checkin`, `Conversation`, `Message`, `Alert`, `CarePlan`, `Observation`, …). A multi-tenant deployment cannot enforce data segregation at the DB layer.
- `WebhookDelivery.body Json` will hold raw PHI from EHR/wearable webhooks — no field-level encryption.
- `Patient.demographics Json` denormalizes name/DOB/address — full-text search, validation, and migration are harder; PS-002 ("Store demographic information") is implemented as a Json blob rather than columns.
- `User.role` is a free-text `String` not an enum — the Zod `Role` enum is the only enforcement.
- No `Goal`, `Consent`, `Task`, `Referral`, `Notification`, `Report`, `AssessmentTemplate`, `AssessmentResponse` (Survey is generic), `InterventionCatalog`, `Policy`, `ConfigurationVersion`, `ContentItem`, `Outcome`, `CohortDefinition`, `ResearchAccessGrant`, `Organization` tables.

**Testing**
- `find ... -name '*.test.ts'` and `'*.spec.ts'` returns **zero results** in backend.
- Jest config exists, `test` script is `jest --passWithNoTests`.
- 0 unit tests, 0 integration tests, 0 contract tests, 0 e2e.

**Observability / logging**
- Pino logger configured but never extended with structured context per request (correlation ID, tenant ID, actor user ID).
- `console.log` used inside `WorkflowEngine`, all adapter classes, `careplans.service`, `monitoring.evaluator` — mixing log channels.
- No metrics endpoint, no Prometheus integration, no OpenTelemetry, no APM hooks, no health probe details (only `{ status: "ok" }`).

**Performance considerations**
- `MonitoringEvaluator.evaluateAllActive()` does sequential `for (const p of plans) await this.evaluatePlan(...)` — single-threaded, no batching, will not scale beyond a few hundred plans.
- `PatientStateAssembler.assemble` uses `Promise.all` for parallel queries — OK, but does N latest-observations-by-LOINC scans per request.
- `careplans/me`, `/patients/me/state`, `/conversations` have no caching layer; Redis is started but unused except as BullMQ dependency.

**Security gaps (HIPAA-relevant)**
- JWT in `Authorization: Bearer` header is fine; the web client stores tokens in `localStorage` (XSS surface — §4.2).
- No CSRF token on POSTs (web is bearer-token-based, so OK only if no cookie-auth path is later added).
- No PHI access audit logging (PG-036).
- No request-level idempotency keys outside of webhooks.
- Outbound CORS limited to `WEB_BASE_URL` — good. But the API has no API-key concept for service-to-service.

### 4.2 Web app (`chw-web-app`)

**Stack & wiring**
- Next.js 16 (App Router), React 19, TanStack Query 5, Zustand 5, Tailwind 4.
- `/api/proxy/*` is rewritten in `next.config.js` to `API_BASE_URL/api/v1/*`.
- All client code goes through `src/lib/api.ts` (`api()` function).

**Hard-coded demo fallback (CRITICAL — illusion of completion)**

`src/lib/api.ts` contains a `demoResponse<T>()` function that returns hand-crafted mock JSON when the backend call **throws or returns non-OK**:

```ts
const DEMO_USERS = [
  { id: "demo-patient-sarah", email: "sarah@centered.health", role: "patient", practiceId: "demo-practice" },
  { id: "demo-champion", email: "champion@centered.health", role: "champion", ... },
  { id: "demo-provider", email: "provider@centered.health", role: "provider", ... },
];
const demoPatientState = { /* hand-filled hba1c, BP, LDL, meds, problems, wearable, behavioral scores, care plan with phases */ };
...
if (path === "/auth/login" && method === "POST") {
  const user = DEMO_USERS.find((u) => u.email === normalizedEmail);
  if (user && body?.password === "password") return { access: `demo-access-${user.role}`, refresh: ..., user };
}
if (path === "/patients/me/state" && method === "GET") return demoPatientState as T;
if (path === "/alerts?status=open" && method === "GET") return [];
if (path === "/conversations" && method === "GET") return [];
if (path === "/checkins" && method === "POST") return { id: `demo-checkin-${Date.now()}`, status: "accepted" };
```

Behavior:
- Network throws → `demoResponse` returns mock → screen renders fake clinical data.
- Backend returns 4xx/5xx → same fallback path.
- Login accepts `password: "password"` against three hard-coded emails even when the backend is unreachable.

**Implication:** every screenshot, every demo, every UAT against this build can be passing while the backend is down or wrong. Any QA "looks fine" verdict is meaningless. This must be removed (or strictly gated behind an `NEXT_PUBLIC_DEMO_MODE` flag with a visible banner) before any UAT or stakeholder demo.

**Routes & screens**
- `/` (landing), `/login`, `/onboarding`, `/dashboard` (patient), `/care-plan`, `/check-ins`, `/labs`, `/messages`, `/video-call`, `/wearables`.
- Champion: `/champion`, `/champion/ai-briefs`, `/champion/cases`, `/champion/patients`, `/champion/patients/[id]`.
- Provider: `/provider`, `/provider/[id]`, `/provider/approvals`, `/provider/escalations`.

Each has `page.tsx` and `loading.tsx`. **None of the champion sub-routes or provider sub-routes have a backend.** `/champion/page.tsx` openly uses `const demoStats = { totalPatients: 12, activeCases: 8, pendingReviews: 3, resolvedToday: 2 };` — hard-coded demo numbers, not data.

**Session storage**
- `localStorage.setItem("centered.access", ...)`, `centered.refresh`, `centered.user`. This is **XSS-exposable** and inappropriate for PHI-adjacent tokens. Should be `httpOnly` cookies set by the backend; the existing `cookieParser` middleware on the backend is wired but unused for tokens.

**Real-time**
- README claims "Real-time Sync: Uses SSE (Server-Sent Events) from the backend to keep data fresh." There is **no EventSource subscription anywhere** in the web src tree (sse.router.ts is empty; web has no `new EventSource` call).

**Forms / validation**
- `src/schemas/index.ts` duplicates the backend `@centered/schemas` Zod definitions — schema drift risk; the two should be one shared package.
- No real form library used (no react-hook-form here); each form rolls its own state.

**Accessibility & i18n**
- No i18n framework. All copy is English-hard-coded.
- Accessibility audit not visible; many bespoke Tailwind classes; semantic roles unclear from sample pages.

**RBAC enforcement**
- No Next.js `middleware.ts` to gate routes by role. A `champion` user could navigate to `/provider/approvals` and the page would render — only the data fetch would (likely) fail, but with the demo fallback, the data fetch never fails.

### 4.3 Mobile app (`chw-mobile-app`)

**Stack & wiring**
- React Native 0.85, React Navigation 7 (Native Stack + Bottom Tabs), NativeWind 4, MMKV 4 for storage, Zustand 5, TanStack Query 5, react-hook-form 7, axios, react-native-reanimated 4.
- API config (`src/constants/api.ts`) hard-codes `http://localhost:3001` (Android emulator: `10.0.2.2:3001`). **No env-driven base URL** — any non-local build would point at localhost.

**Auth**
- `LoginScreen.tsx` calls `authApi.login` → stores tokens in MMKV → `useAuthStore.setSession`.
- `useBootstrapSession.ts` hydrates the auth store on launch.
- `ForgotPassword`, `SessionRecovery` screens are **AuthPlaceholder** components with the literal copy: *"This flow is reserved for the web-auth parity endpoint and can be enabled when backend support is present."*
- No biometric auth (Face ID / fingerprint). HIPAA-grade mobile clinical app would typically require this.
- Tokens in MMKV are unencrypted by default unless `encryptionKey` is set — none is. Tokens are at risk on rooted/jailbroken devices.

**Navigation**
- Three role-specific tab stacks: Patient (Home/CarePlan/CheckIns/Messages/Profile), Champion (Patients/Alerts/Outreach/Messages), Provider (Approvals/Patients/Escalations).
- `ModalLayer` is a stub: *"Bottom sheets and healthcare confirmations mount here from feature flows."*
- PRDs do not call for a champion/provider mobile experience. Building two clinical-side mobile flows duplicates the web surface and increases attack/maintenance surface for no PRD-traceable benefit.

**API endpoints called**
- `endpoints` map in `src/api/endpoints/routes.ts` lists only: `/auth/login`, `/auth/refresh`, `/patients/me/state`, `/checkins`, `/alerts?status=open` (no backend route!), `/conversations`, `/conversations/:id/messages`.

**Offline / queue / retry**
- `OfflineBanner.tsx` exists.
- `retryQueueStore.ts` is a Zustand store holding `RetryQueueItem` with a `retry()` closure — but the store is in-memory only (no MMKV persistence). On app restart, all queued items are lost. MA-NFR "Queue and retry submissions" is partially satisfied at best.
- No background fetch / system-driven retry.

**Push notifications**
- No `@react-native-firebase/messaging`, no `expo-notifications`, no APNs entitlement file checked. **Push notifications not implemented.** MA-021 / MA-044 / MA-045 are unmet.

**Assessments / data capture**
- PRD1 §5.2 (MA-007..011) calls for scheduled, multi-session, validated assessments with ad-hoc check-ins and configurable reminders. The mobile app has `CheckInsScreen` and `DailyTasksScreen` but **no assessment template runner**. Backend has a `Survey` model but no API, no template store, no scheduling.

**Wearables**
- `WearableInsightsScreen.tsx` exists. No SDK integration (`react-native-health` / Google Fit / Keragon SDK). Cannot collect or display passive device data without a backend that surfaces it.

**Reports**
- `MA-022..025` (render reports, history, PDF export, track engagement) — no `react-native-pdf`, no PDF viewer, no export library, no backend endpoint. Not implemented.

**Consent**
- MA-003..005 (versioned consent capture with timestamp + version display + block access until completion) — no consent UI in mobile, no Consent model in backend.

**Profile / settings**
- Screens exist as scaffolds; no backend endpoint to save preferences.

**Branding asset**
- `Centered--Logo-Guidelines--For-Dev-Team--05-07-26-v2.pdf` is checked into the mobile repo root — confirms CHW branding decision is locked into engineering.

### 4.4 Cross-cutting issues

- **Schema drift across the three repos.** `chw-backend/src/schemas/index.ts`, `chw-web-app/src/schemas/index.ts`, and (apparently) mobile's validations re-declare the same Zod types separately. Anti-pattern: should be a published `@centered/schemas` package, which the backend even imports (it has `moduleNameMapper @centered/schemas`), but the web and mobile don't actually consume the same instance.
- **No CI configuration visible** (`.github/workflows`, `.gitlab-ci.yml`, `circleci`, none). No automated lint, no test, no build, no security scan, no Prisma migrate dry-run.
- **No SBOM / dependency scanning.** No Renovate/Dependabot config. With argon2 and JWT in the stack, this is a real exposure.
- **No environment matrix** for dev/staging/prod. `.env.example` exists with only `dev` defaults.
- **No IaC** (Terraform, Pulumi, CDK). No deployment manifests (Helm/k8s).
- **No backup/PITR strategy** for Postgres (only a local docker-compose volume).
- **No secrets manager.** Plaintext .env files only.
- **No logging pipeline / SIEM.** PRD requires immutable audit logs with retention (PG-040). `AuditLog` table is a Postgres table — fine, but not WORM, not exported, not retained per policy.

---

## 5. Phase 4 — Per-Requirement Gap Matrix

Severity legend: **C** Complete, **MC** Mostly complete, **PC** Partial, **SK** Skeleton, **NS** Not started, **WI** Wrong implementation, **AD** Architecturally dangerous, **RR** Production risk.

### 5.1 PRD1 — Patient Experience Layer (Mobile App), MA-001..MA-045

| ID | Requirement | Status | Evidence / Gap |
|---|---|---|---|
| MA-001 | Support iOS and Android | C | RN 0.85 ships both targets; `ios/` and `android/` present. |
| MA-002 | Email OTP authentication (SSO optional) | WI | Implemented as email + password (`AuthService.validate` uses argon2). **OTP not present.** |
| MA-003 | Capture versioned consent with timestamp | NS | No `Consent` model in schema; no consent UI. |
| MA-004 | Display current consent version | NS | Same. |
| MA-005 | Block access until consent completed | NS | App routes patient straight to dashboard after login. |
| MA-006 | Support user profile setup | SK | `ProfileScreen` exists; no API to save. |
| MA-007 | Deliver scheduled assessments | NS | No assessment scheduling. |
| MA-008 | Allow multi-session completion | NS | Same. |
| MA-009 | Validate and submit structured responses | PC | `Checkin` POST exists; validates loosely. |
| MA-010 | Support ad hoc check-ins | PC | `/checkins` POST. |
| MA-011 | Configurable reminders | NS | None. |
| MA-012 | Integrate with wearable APIs | NS (Phase 2 per PRD) | No HealthKit / Google Fit / Keragon SDK on device. |
| MA-013 | Capture passive data streams | NS (Phase 2) | Same. |
| MA-014 | Display simplified summaries of device data (Phase 1) | SK | `WearableInsightsScreen` exists but backend returns no real wearable data (fake Keragon client). |
| MA-015 | Secure threaded messaging | PC | `/conversations` + `/conversations/:id/messages`. **Bypasses Spruce**; no encryption beyond TLS; no thread metadata for unread tracking exposed via API. |
| MA-016 | Notifications for new messages | NS | No push channel. |
| MA-017 | Searchable message history | NS | No search endpoint. |
| MA-018 | Log all communication events | PC | DB rows are created, but no audit entries. |
| MA-019 | Support patient-initiated messaging | PC | POST works locally. |
| MA-020 | Support care-team-initiated messaging | NS | No team-side send API mounted; champion can use the same endpoint but no role check. |
| MA-021 | Push notification permissions | NS | No push library; no permission flow. |
| MA-022 | Render backend-generated reports | NS | No Report model. |
| MA-023 | Access historical reports | NS | Same. |
| MA-024 | Export/share reports (PDF) | NS | No PDF library / endpoint. |
| MA-025 | Track report engagement | NS | Same. |
| MA-026..029 | Data & Interpretation display | PC | `/patients/me/state` provides demographics, clinical latest by LOINC, meds, problems, wearable summary; **but trends, severity flags, and clinical interpretations are not produced server-side.** |
| MA-030..034 | Care plan accept/defer/decline | SK | `CarePlanScreen` exists; **no PATCH endpoint** to accept/defer/decline interventions. |
| MA-035..040 | Adherence display & capture | PC | Adherence score derived in features (`feature.service.ts`), exposed in state; intervention status updates not exposed. |
| MA-041..043 | Outcomes & progress | NS | No outcomes model. |
| MA-044..045 | Notifications on plan/data updates + care-team outreach | SK | No push. SSE not implemented. |

**PRD1 weighted completion: ~22%.**

### 5.2 PRD2 — Care Orchestration Layer (Care Coach / Coordinator workflows), CN-001..CN-053

| ID | Requirement | Status |
|---|---|---|
| CN-001..006 (Patient Panel) | NS | No `/patients` listing API; web `/champion` page uses `demoStats` mock. |
| CN-007..016 (Task System) | NS | **No `Task` model in DB.** Alerts are not tasks. No assignment/reassignment/status/notes API. |
| CN-017..021 (Daily Work Queue) | NS | No queue logic. |
| CN-022..026 (Care Plan Execution) | PC | Care plan schema supports interventions with status, but no PATCH endpoint for `manual status updates`. |
| CN-027..031 (Coordination & Referrals) | NS | No `Referral` model. |
| CN-032..035 (Messaging Integration with workflows) | NS | Messaging exists standalone; no task linkage; no create-task-from-message endpoint. |
| CN-036..040 (Escalations) | SK | `Alert.status='escalated'` enum value exists; `AlertService.escalate` exists in code; **not exposed** and no NP-vs-MD routing. |
| CN-041..046 (Alerts & Operational Response) | SK | Alert model + service exist; **router is `// TODO`**; ownership/no-active-task surfacing not implemented. |
| CN-047..053 (Financial & Administrative Workflow Support) | NS | No membership lifecycle, eligibility, billing-support, authorization-coordination workflows. |

**PRD2 weighted completion: ~6%.**

### 5.3 PRD3 — Clinical System Layer (Provider workspace), CL-001..CL-042

| ID | Requirement | Status |
|---|---|---|
| CL-001..005 (Provider Dashboard) | SK | `/provider/page.tsx` exists; no backend `/provider/dashboard` API. |
| CL-006..011 (Patient Clinical View) | PC | `/patients/me/state` shape is patient-centric, not provider-centric (no patient-id parameterization for a non-self lookup); a provider has no API to look up an arbitrary patient. |
| CL-012..017 (Clinical Documentation / Notes) | NS | No notes model. |
| CL-018..022 (Orders & Prescriptions via EHR) | NS | No order endpoints; Athena client is fake. |
| CL-023..026 (Clinical Task Interaction) | NS | No task model. |
| CL-027..031 (Results Review) | PC | Lab observations are stored; no provider-facing "incoming results" view or acknowledgment API. |
| CL-032..038 (Report Review & Approval) | SK | `CarePlan.status='pending_approval'` exists; `CarePlansService.approve` exists; **no HTTP route, no UI**. Versioned report history absent. |
| CL-039..042 (Compliance & Audit) | PC | AuditLog model exists; only carePlan logs. Documentation completeness enforcement absent. |

**PRD3 weighted completion: ~5%.**

### 5.4 PRD4 — Data Integration Layer, DI-001..DI-036

| ID | Requirement | Status |
|---|---|---|
| DI-001..005 (Ingestion: EHR, labs, patient-reported, batch, retries) | PC | Schema supports it; **all three real clients are fakes**; webhook routers stubbed; no batch job. |
| DI-006..009 (Normalization & schema mapping) | PC | LOINC mapping is hand-rolled in `patient-state.assembler.ts` (`mapLoincToKey`); no library, no validation, no terminology service. |
| DI-010..013 (Validation) | PC | Zod on POST inputs; no `flag invalid records` workflow, no quarantine table. (`KeragonAdapter.ingest` quarantines unknown metrics into `quarantined` array but **doesn't persist them anywhere**.) |
| DI-014..017 (Storage & Structuring) | C | Normalized tables present, timestamped, source-attributed. |
| DI-018..025 (Event Architecture, idempotent, retry-safe, lineage) | PC | `DomainEvent` outbox + `WebhookDelivery` idempotency exist; publisher is in-process EventEmitter not Redis pub/sub; lineage between webhook delivery → domain event is not explicit. |
| DI-026..029 (Delivery APIs to downstream) | PC | `/patients/me/state` is the only consumer endpoint; not enough surface for downstream systems. |
| DI-030..036 (Modality & cadence handling — out-of-order data, reprocessing, ingestion-vs-event time) | NS | No reprocessing pipeline; no out-of-order handling beyond DB upsert semantics. |

**PRD4 weighted completion: ~18%.**

### 5.5 PRD5 — Patient State Layer, PS-001..PS-026

| ID | Requirement | Status |
|---|---|---|
| PS-001..004 (Identity, demographics, external linkage, identity resolution) | PC | `Patient.userId`, `IdentityMapping` (athena/keragon/spruce); demographics is Json (not normalized); **no identity-resolution service exposed** (the intake service implements ambiguous-match alerting but is not callable). |
| PS-005..008 (Domain-structured, consistent schema, extensible, timestamped) | PC | Domain tables exist (clinical/wearable/behavioral). Extensibility is per-table; adding a new domain requires schema migration. |
| PS-009..011 (No overwrites, time-travel retrieval, change tracking) | PC | Clinical/wearable tables are append-only via `source+sourceId` uniques; `PatientFeature` is keyed by (patientId, key, computedAt); **but `Patient.demographics` is overwritten in place**, `Medication.status` is updated in place, `CarePlan` is mutable. No "state at time T" reconstruction API. |
| PS-012..014 (Aggregation, merging, conflict handling) | PC | `latestObservationsByLoinc` picks latest; conflict handling minimal. |
| PS-015..018 (APIs by domain, by time range, consistent responses) | PC | Only `/patients/me/state` exists; no by-domain endpoints, no `since` parameter. |
| PS-019..021 (Version history, source tracking, change audit) | PC | History exists via append-only tables; not exposed; no `state.v3` retrieval API. |
| PS-022..026 (Goals domain) | NS | **No Goal model at all.** This is a Phase-1 scope item, missing entirely. |

**PRD5 weighted completion: ~25%.**

### 5.6 PRD6 — Intelligence Layer, IN-001..IN-021

| ID | Requirement | Status |
|---|---|---|
| IN-001..005 (Signals: risk, care gaps, abnormal, adherence, severity) | PC | Implemented inside `MonitoringEvaluator` (rule-based on monitoring metrics). Care-gap detection (e.g., missing data) is implemented as one `TriggerOp` value. **No general signal engine**; signals do not exist as first-class rows distinct from alerts. |
| IN-006..008 (Profiles, segmentation, dynamic updates) | NS | No profile model; no segmentation. |
| IN-009..011 (Trajectories) | PC | `trendSlope` over 14d for steps; one trajectory operator. |
| IN-012..015 (Generate intervention options across categories with rationale, multiple pathways) | PC | `CarePlansService.generate` produces one plan with rationale, but **only one template seeded**, and template has no alternate-pathway counterparts. |
| IN-016 (Priority) | SK | severity enum exists; no scoring. |
| IN-017..018 (Outputs for orchestration / clinical review) | PC | Outbox emits `care_plan.draft_created`; consumed by stub workflow engine only. |
| IN-019..020 (Outcomes capture, adherence/execution) | PC | Features include adherence_score; outcomes are not modeled. |
| IN-021 (Retraining and refinement) | NS | No model; only rules. Templates are static JSON in DB. |

**PRD6 weighted completion: ~18%.**

### 5.7 PRD7 — Decisioning Layer, DC-001..DC-020

| ID | Requirement | Status |
|---|---|---|
| DC-001..003 (Map signals to interventions, multi-intervention, maintain mapping) | PC | Template-driven; only one template. |
| DC-004..006 (Construct multi-domain plans) | PC | Single plan, single pathway. |
| DC-007 (Incorporate patient goals) | NS | No Goal model. |
| DC-008..010 (Multiple pathways, categorize, comparability) | NS | One pathway. |
| DC-011..013 (Rationale, linked to signals, explainable) | PC | `CarePlan.rationale Json` exists; template encodes per-intervention `decision_rules`. |
| DC-014..016 (Versioning, change tracking, linked to state at time of creation) | PC | `CarePlan.templateVersion`, `generatedAt`, `supersededById`; no snapshot of patient state at generation time. |
| DC-017..020 (Patient selection capture: accept/defer/decline; reflect in final plan; map to goals) | NS | No selection state; no Goal model. |

**PRD7 weighted completion: ~18%.**

### 5.8 PRD8 — Engagement & Monitoring Layer, EM-001..EM-023

| ID | Requirement | Status |
|---|---|---|
| EM-001..004 (Adherence tracking) | PC | `MedicationAdherenceEvent` model + features-based adherence_score; partial vs full not modeled (only status enum). |
| EM-005..008 (Engagement monitoring, communication responsiveness, disengagement) | PC | `EngagementEvent.kind` + counts; no responsiveness metrics. |
| EM-009..015 (Outcome trends, goals progress) | NS | No outcome model; no Goal model. |
| EM-016..019 (Escalation signals, configurable thresholds) | PC | Rule engine + monitoring evaluator can raise alerts; not exposed for configuration. |
| EM-020..023 (Feed data into downstream systems, learning, continuous adaptation) | NS | No outcomes layer to feed. |

**PRD8 weighted completion: ~15%.**

### 5.9 PRD9 — Outcomes & Learning Layer, OL-001..OL-032

Entire layer is **NS**. There is no analytical infrastructure, no cohort schema, no de-identification, no research audit, no benchmarking, no feedback to Intelligence/Decisioning. **PRD9 weighted completion: ~0%.**

### 5.10 PRD10 — Platform Administration & Governance Layer, PG-001..PG-071

| Block | Status |
|---|---|
| PG-001..005 (User management) | PC | `User` CRUD exists in DB only; **no admin API mounted** (`admin.router.ts` is a stub). |
| PG-006..010 (Permission management) | NS | Role is a free-text string; no granular permission model. |
| PG-011..018 (Authentication services, MFA, sessions) | PC | JWT + session works; no MFA, no policy config, no consent-aware authorization. |
| PG-019..026 (Consent management, versioned, revocable, immutable history, longitudinal reconstruction) | NS | No model. |
| PG-027..033 (Artifact versioning, immutability, provenance, lineage) | PC | Only `CarePlan.templateVersion` and `CarePlanTemplate.version` are versioned; reports/policies/content do not exist. |
| PG-034..041 (Audit logging, end-to-end traceability) | PC | `AuditLog` model exists, only `CarePlansService` writes to it. |
| PG-042..046 (Workflow configuration, versioning, controlled deployment) | NS | No workflow config UI. |
| PG-047..051 (System thresholds and rules, configurable, versioned, rollback) | PC | Templates are JSON in DB; no admin UI/API to manage. |
| PG-052..056 (Intervention catalog, content versioning) | NS | No catalog table. |
| PG-057..061 (Consent policy, compliance, audit, retention) | NS | No model. |
| PG-062..066 (Administrative action logging, audit search) | PC | AuditLog can be queried by indexes; no search/export API. |
| PG-067..071 (Integration management, system health admin) | NS | No integration management API. |

**PRD10 weighted completion: ~7%.**

---

## 6. Phase 5 — Completion-Percentage Engine

Weighting logic: I weight requirements *uniformly within each PRD* (the PRDs themselves don't prioritize requirements). I weight PRDs by the system-criticality / breadth they cover, reflecting that omission of (e.g.) PRD10 governance is more damaging in production than partial gaps in PRD9 analytics for Phase 1:

| PRD | Layer weight | Weighted completion |
|---|---|---|
| PRD1 — Patient Experience | 12% | 22% × 12 = 2.64 |
| PRD2 — Care Orchestration | 16% | 6% × 16 = 0.96 |
| PRD3 — Clinical System | 14% | 5% × 14 = 0.70 |
| PRD4 — Data Integration | 12% | 18% × 12 = 2.16 |
| PRD5 — Patient State | 10% | 25% × 10 = 2.50 |
| PRD6 — Intelligence | 8% | 18% × 8 = 1.44 |
| PRD7 — Decisioning | 8% | 18% × 8 = 1.44 |
| PRD8 — Engagement & Monitoring | 8% | 15% × 8 = 1.20 |
| PRD9 — Outcomes & Learning | 4% | 0% × 4 = 0.00 |
| PRD10 — Platform Admin & Governance | 8% | 7% × 8 = 0.56 |
| **Total (overall Phase-1 completion)** | **100%** | **~13.6%** |

Targeted slices:

| Dimension | Completion % | Rationale |
|---|---|---|
| **Backend completion (Phase 1 scope)** | **~16%** | Schema is ~30% complete; runtime API surface is ~6 endpoints (~10% of needed); workers/integrations zero; auth foundation present; outbox/audit infra present but not used. |
| **Mobile completion (Phase 1 scope)** | **~18%** | UI scaffold is broad; clinical/PRD1 features mostly cosmetic; offline, push, consent, assessments, reports absent. |
| **Web completion (Phase 1 scope)** | **~15%** | Many routes, but most are demo-data screens; champion/provider sub-routes lack backing; demo fallback inflates apparent completeness. |
| **Admin / PG completion** | **~5%** | No admin API surface; only audit table. |
| **Infra completion** | **~5%** | docker-compose for Postgres + Redis only. No workers, IaC, CI/CD, secrets manager, observability, backups. |
| **Authentication completion** | **~30%** | Password + JWT + refresh + session; no OTP/MFA/SSO/lockout/rate-limit/forgot. |
| **API surface completion** | **~10%** | 11 endpoints exposed against an intended surface of ~150–250 across all PRDs. |
| **Production-readiness** | **~5%** | No CI, no monitoring, no IaC, no backup, no secrets manager, no incident playbook, no audit retention, no PHI access logging. JWT secret defaults to a literal string. |
| **Scalability readiness** | **~5%** | Single Express process; in-process event bus; no worker fleet; sequential monitoring evaluator; no caching layer; no read replicas; no multi-tenant query scoping. |
| **Security readiness** | **~10%** | HIPAA-grade not approached: no encryption-at-rest config in compose, no field-level encryption, no MFA, no immutable audit, no consent, no DLP, localStorage tokens on web, plaintext MMKV on mobile, default JWT secrets. |
| **QA / Testing readiness** | **~0%** | Zero tests across backend; no CI; no E2E; no Postman/contract tests in repo. |

### "Looks complete but isn't" — illusion-of-progress areas

1. **Web app dashboards** — render rich layouts using `demoResponse` and inline `demoStats`. The UI's polish hides that the backend never delivers.
2. **Care plan generation** — exists as a sophisticated rule engine (`evaluator.ts`, `rule-engine.service.ts`, `feature.service.ts`) and looks like the most mature part of the system; but it is **not exposed via HTTP**, has only **one template**, **no patient-selection capture**, **no multi-pathway alternatives**, and **the approval workflow has no route or UI**.
3. **Integrations** — `athena/`, `keragon/`, `spruce/` directories exist with adapters and `webhook.router.ts` files — strongly implies "ready for production". Reality: all three `*FakeClient`s, webhook routers `// TODO`, and the `conversations.router.ts` outbound path doesn't even call the (fake) Spruce client.
4. **SSE / real-time** — listed prominently in READMEs. `sse.router.ts` is empty. No EventSource client. The "real-time" claim is false.
5. **Background workers** — `npm run dev:workers` script in `package.json`; `workers.ts` file does not exist.
6. **Mobile offline queue** — `OfflineBanner`, `retryQueueStore`, and `OutreachScreen` suggest offline-first design. The queue is **in-memory only** (no MMKV persistence) and will not survive app kill.
7. **Champion/Provider mobile apps** — entire tab stacks for clinical workflows on mobile. No PRD requires this. No backend supports it.

### "Critical missing foundations"

1. **No Task / Workflow primitive in the data model.** PRD2's entire premise is "task-based care execution" (the explicit Critical Principle: *"A patient without an active task or next action is considered out of compliance with the system"*). The system has zero implementation of this primitive.
2. **No Consent model.** A HIPAA-aligned platform cannot launch without versioned consent (MA-003..005, PG-019..026).
3. **No Goals model.** PRD5 PS-022..026 says it's Phase-1; PRD7 DC-007 says care plans must incorporate goals; PRD8 EM-009..015 says monitoring tracks goal progress. Missing entirely.
4. **No Notification model.** PRD1 MA-021/044/045, PRD2 CN-039, CN-031, PRD10 in-scope. No mobile push, no email/SMS via Spruce on the real path.
5. **No real Integration layer.** Athena/Keragon/Spruce are stubs.
6. **No worker fleet, no scheduler.** Monitoring evaluator only runs if you call it manually.
7. **No RBAC enforcement.** Role enum exists; no route-level guards; no tenant scoping.
8. **No tests, no CI.** Cannot safely refactor anything.

### "Dangerously underestimated systems"

| Area | Likely underestimate | Why |
|---|---|---|
| PRD2 Care Orchestration | 6+ months of focused work | Task model, queue UI, referrals, escalation routing, financial workflows are 50+ requirements of net-new build. |
| PRD10 Governance | 4+ months | Versioned consent, configurable policies, MFA, audit retention, integration mgmt — much of it cross-cutting through every endpoint. |
| PRD4 real integration delivery | 3–4 months per vendor | Each EHR/wearable/comm vendor's API has its own auth, rate limits, schema, retry rules; production-grade adapters are not weekly tasks. |
| Multi-tenant retrofitting | 2–3 months | Every query must add tenant scoping; current schema has multi-tenant FKs but most queries ignore them. |
| Bi-temporal patient state | 2–3 months | Requires migrating `Patient.demographics` to event-sourced or temporal-table pattern; same for `Medication`, `CarePlan`. |
| Closed-loop learning (PRD9) | 6+ months | Separate analytics environment, de-identification pipeline, cohort definitions, evidence audit, research-collaborator access controls. |

---

## 7. Phase 6 — Assumption & Mistake Detection

| # | Assumption / Mistake | Why wrong | Likely production consequence | Correct direction |
|---|---|---|---|---|
| A1 | Code rebrand "Centered Health for Women" was made without re-baselining PRDs. | PRDs target a generic platform; code targets a vertical. Continuing to develop one to the other's spec wastes effort. | Months of churn, conflicting roadmaps. | Leadership decision: pick one product. Re-baseline PRDs to vertical, or expand code to platform. |
| A2 | Express monolith with in-process EventEmitter as event bus. | Will not scale past 1 instance; events lost on crash; no replay. | Multi-instance deploys silently lose alerts/notifications. | Replace with Redis pub/sub (already configured); add BullMQ workers; persist offsets. |
| A3 | JWT secrets default to `dev-only-change-me` at runtime. | A misconfigured production deploy boots silently with insecure tokens. | Full session forgery / privilege escalation. | Fail fast at boot if `JWT_*_SECRET` is missing or default. |
| A4 | Tokens in `localStorage` (web) / unencrypted MMKV (mobile). | XSS on web extracts tokens; rooted Android extracts MMKV plaintext. | Account takeover. | Use `httpOnly Secure SameSite=strict` cookies on web; use Keychain / EncryptedSharedPreferences for mobile, or MMKV `encryptionKey` derived from a Keychain-stored secret. |
| A5 | Web demo-fallback returns mock JSON when the API fails. | Makes the system appear to work when it's broken. UAT becomes meaningless. | Stakeholder demos pass against a non-existent backend; sign-off given on illusion. | Remove demo fallback or gate behind a build-time flag with on-screen banner. |
| A6 | A `Patient` always has exactly one active care plan; care plan generation produces a single plan with no alternatives. | PRD7 mandates multi-pathway plan options with patient selection (DC-008, DC-017..019). | Cannot meet PRD7 scope; UI cannot render selection. | Schema: separate `CarePlanProposal` (alternatives, ranked) from `CarePlan` (active, chosen); selection capture API. |
| A7 | "Alerts" are the only operational primitive. | PRD2 demands "tasks" as the core abstraction. Alerts are stateless triggers; tasks have owners, due dates, types, history. | Cannot deliver any of CN-007..046. | Add `Task` model + assignment service + queue endpoints; convert alerts to tasks via an explicit rule. |
| A8 | `Patient.demographics` is a Json blob. | Violates PS-002, validation, search, governance. PHI inside a json blob is hard to redact, audit, or query. | Compliance and data-quality issues; can't enforce field-level RBAC. | Normalize into typed columns; encrypt PII columns at rest or via column-level encryption; keep raw blob only as `rawIntake`. |
| A9 | `requireAuth` is the only middleware; no role/tenant guard. | A coordinator JWT can theoretically reach any patient endpoint. | PHI cross-leakage between tenants. | Add `requireRole(roles[])`, `scopeToPractice()` middlewares; default-deny pattern. |
| A10 | All three integration adapters silently fall back to fake clients even when env vars are present but the "real" client isn't wired. | `Real X client not implemented — falling back to fake` is a silent no-op in production. | Operators believe data is syncing; it isn't. | Hard error in production builds when real client absent; only allow fakes in `NODE_ENV=development`. |
| A11 | `WorkflowEngine` registers event listeners that only `console.log`. | The orchestration "engine" advertised in READMEs does no work. | Alerts raise → champion never notified; intake completes → no backfill scheduled; plan activates → no patient summary sent. | Implement actual sagas in BullMQ workers; idempotent, retry-safe. |
| A12 | Monitoring evaluator is process-driven (someone must call `evaluateAllActive()`). | No scheduler exists; no cron. | Monitoring silently stops if no caller. | Add BullMQ repeatable job; expose admin trigger. |
| A13 | "Real-time" via SSE is a marketing claim with no implementation. | `sse.router.ts` is empty; no client EventSource. | Promised UX (live updates) cannot be delivered. | Implement SSE/WebSocket subscription gated by auth + tenant; consume in web + mobile. |
| A14 | Web app re-declares Zod schemas separately from backend. | Drift between client and server validation. | Subtle bugs at integration; e.g., enum value mismatches. | Publish a shared `@centered/schemas` workspace package consumed by all three repos. |
| A15 | Mobile points to `http://localhost:3001` without env override. | A release build hits localhost (i.e., the device itself). | Mobile cannot talk to a real backend in production. | Use `react-native-config` or build-time `EXPO_PUBLIC_API_URL`. |
| A16 | No CSP, no rate limiting, no request-correlation IDs, no per-request audit. | Standard hardening missing. | Brute-force, DoS, untraceable failures. | Add `express-rate-limit`, `helmet` CSP customization, correlation middleware, request-scoped audit context. |
| A17 | `WebhookDelivery.body` stores raw PHI without field-level encryption. | HIPAA exposure. | A Postgres read replica or backup leaks PHI. | Encrypt at rest (KMS-managed key) or store only minimal metadata + payload pointer in S3 with envelope encryption. |
| A18 | Demographics never overwritten — but they are (`update: {}` in seed is benign; runtime updates not gated). | PS-009 ("no overwrites") violated for the most-sensitive table. | Cannot reconstruct state at time T; legal/compliance issue. | Move to event-sourced demographic history or use Postgres temporal tables. |
| A19 | A single `init` migration is the entire schema lineage. | Indicates the schema has been edited in place rather than evolved. | First production migration in real life will be a colossal change set; risky. | Establish migration discipline; squash existing as `init`, then enforce one migration per change. |
| A20 | Champion mobile and Provider mobile flows exist with no PRD calling for them. | Scope creep / divergence. | Two more code surfaces to maintain, secure, and certify (mobile clinical apps have higher regulatory bar). | Cut Champion/Provider mobile until product re-baselines; concentrate on patient mobile + web clinician. |

---

## 8. Phase 7 — True Remaining Scope (Phase 1 to "ready-to-pilot")

### 8.1 Critical blockers (must be solved before anything else)

| # | Blocker | Why blocking | Complexity |
|---|---|---|---|
| B1 | Product/scope decision: Clarity vs CHW. | Engineering cannot plan the next 4 PRDs without this. | Days |
| B2 | Role model decision: PRD's NP/MD/Coordinator/Coach vs code's champion/provider. | Drives schema and RBAC. | Days |
| B3 | Replace web `demoResponse` fallback with proper empty-states + error surfaces; gate any remaining mock under a visible "DEMO" flag. | Without this, all UAT is meaningless. | 2–3 days |
| B4 | Boot-time secret validation in backend. | Eliminate `dev-only-change-me` fallback risk. | Hours |
| B5 | Migrate tokens to httpOnly cookies (web) + secure mobile storage. | Baseline HIPAA hygiene. | 1–2 weeks |
| B6 | Add CI (lint, typecheck, test, prisma validate) + Dependabot. | No safe path to scale; today every change is a gamble. | 3–5 days |
| B7 | Add task & queue tracking primitives (Task model, AssignmentService, repeatable jobs). | All of PRD2 is gated. | 2–4 weeks |
| B8 | Implement a single real integration end-to-end (Athena: search, create, fetch obs+meds+problems, webhook receive) as proof of architecture. | Otherwise the entire DI/PS chain is hypothetical. | 6–10 weeks |

### 8.2 Core architecture work

| Area | Work | Underestimated effort |
|---|---|---|
| Multi-tenant scoping | Add `practiceId` (or organization id) to every PHI-bearing model; enforce on every query via a Prisma extension. | 4–6 weeks |
| Event bus → Redis pub/sub | Replace EventEmitter; add worker fleet; per-saga idempotency tokens. | 3–4 weeks |
| Authn/Authz | Email OTP login, MFA for privileged roles, forgot/reset, account lockout, RBAC middlewares (`requireRole`, `scopeToPatient`), consent-aware checks. | 6–8 weeks |
| Bi-temporal patient state | Either temporal tables or event-sourced demographics/medications/care plans. | 6–10 weeks |
| Schema additions | Task, Referral, Notification, Consent (versioned), Goal, Report, AssessmentTemplate, AssessmentResponse, InterventionCatalog, Policy, ConfigurationVersion, ContentItem, Outcome, CohortDefinition, Organization. | 4–6 weeks of migration + service code |
| Observability | Pino → centralized log shipping; OpenTelemetry tracing; metrics endpoint; correlation IDs; PHI access log. | 3–4 weeks |
| Secrets | AWS Secrets Manager / Vault wiring; rotate JWT secrets; KMS-bound DB encryption. | 1–2 weeks |
| CI/CD | GitHub Actions + Renovate; build pipelines for backend/web/mobile (TestFlight + Play Internal Track); IaC (Terraform). | 4–6 weeks |

### 8.3 Backend remaining (Phase 1)

| PRD | What's left (representative, not exhaustive) |
|---|---|
| PRD1 | OTP login; consent endpoints (capture, get current version, block until completed); assessment templates + scheduling + reminders; notifications (push registration, send); PDF report generation + storage. |
| PRD2 | Entire Task subsystem; patient panel API (list + filter + search + summaries); daily queue; referral subsystem; escalation routing (NP vs MD); membership/eligibility/billing-coordination workflows; alert→task conversion. |
| PRD3 | Clinical notes API (CRUD + lock + version); orders (lab, imaging, prescription) → EHR; results review workflow; provider approval workflow with version history + signoff; clinical task interaction; documentation completeness gates. |
| PRD4 | Real Athena client (search, create, fetch obs/meds/problems, webhook signature verify); real Keragon client (poll + webhook); real Spruce client (send/receive + webhook); validation/quarantine pipeline; reprocessing job; ingestion-cadence registry. |
| PRD5 | Goals domain model + APIs; identity resolution service exposed; by-domain and by-time-range patient-state endpoints; historical reconstruction. |
| PRD6 | First-class Signal model; segmentation/profile service; trajectory expansion (clinical, behavioral, engagement); rationale linkage. |
| PRD7 | Multi-pathway plan generation; alternatives storage + selection capture; goal-aware ranking (Phase 1 rule-based). |
| PRD8 | Goal progress tracking; outcome trends; configurable thresholds API; longitudinal monitoring history endpoint. |
| PRD9 | Outcomes capture; cohort definitions; population analytics endpoints; de-identification pipeline (basic). |
| PRD10 | Full admin API (user CRUD, role/permission CRUD, consent policy, workflow config, rules/thresholds, intervention catalog, content catalog, audit search/export, integration management, system-health dashboards). |

### 8.4 Mobile remaining (Phase 1)

- Real env-driven API base URL.
- Biometric unlock.
- OTP login flow + forgot password.
- Versioned consent UX (block access until accepted).
- Assessment runner with multi-session resume + reminders.
- Push notifications (APNs + FCM) with permission flow.
- Reports view + PDF export/share sheet.
- Offline retry queue persisted to MMKV with background flush; per-mutation idempotency keys.
- Wearable connection (HealthKit / Google Fit) optionally via Keragon SDK.
- Care plan: accept/defer/decline UI tied to PATCH endpoints.
- Goals UI.
- Remove Champion / Provider mobile flows unless PRDs are updated.

### 8.5 Web remaining (Phase 1)

- Remove `demoResponse` fallback.
- Move tokens to httpOnly cookies.
- Real Next.js `middleware.ts` enforcing role for `/champion/*`, `/provider/*`, `/admin/*` routes.
- Care Coach Command Center (panel + daily queue + tasks + referrals + escalations + alerts → tasks + financial workflows).
- Provider workspace (dashboard + patient clinical view + notes + orders + results review + approvals).
- Admin / Governance UI per PRD10.
- Real-time updates via SSE/WebSocket.
- Shared schema package across web/mobile/backend.

### 8.6 Infrastructure / DevOps / Observability remaining

- Worker fleet container; BullMQ Bull-Board for ops.
- Reverse proxy / WAF; TLS termination.
- Postgres backups + PITR; HA replicas.
- Secrets manager + rotation.
- Log shipping (Loki / Datadog / Cloud-native).
- Tracing (OpenTelemetry) + metrics (Prometheus).
- Incident alerting (PagerDuty).
- IaC (Terraform), per-environment stacks (dev/staging/prod).
- Mobile distribution pipelines (TestFlight, Play Internal).
- E2E test harness (Playwright web, Detox mobile, supertest backend).
- Threat model + penetration test + HIPAA Business Associate Agreements with each integration partner.

### 8.7 Hidden complexity / underestimated work

- **HIPAA compliance program** — not a feature, a process. SOC 2 / HITRUST equivalence is multi-month and touches every PR.
- **Athena tenant onboarding** — practice-by-practice; the codebase implicitly assumes one Athena tenant with one practice id.
- **De-identification** for OL-017..024 — beyond hashing; statistical disclosure control.
- **Multi-pathway plan UI** — designing a comprehensible accept/defer/decline experience for non-clinician patients is a UX research project, not a sprint.
- **Provider workflow UX** — replicating the clinical reasoning surface PRDs CL describe is the bulk of PRD3 effort; it is not in any current screen.
- **Versioned consent reconstruction** — supporting "what consents were active at time T" requires careful event-sourcing.

---

## 9. Phase 8 — Execution Roadmap (dependency-aware)

A defensible Phase-1 path looks like the following (each chevron is roughly a milestone; durations are right-order-of-magnitude estimates assuming a team of 4–6 engineers + product + design + clinical input):

```
M0  Re-baseline (2 weeks)
    ├─ Decide Clarity vs CHW (B1)
    ├─ Decide role model (B2)
    ├─ Strip web demo fallback (B3) + boot-time secret validation (B4)
    └─ Set up CI + Dependabot + shared schemas package (B6)

M1  Foundation (6–8 weeks, parallel)
    ├─ Add Task + Goal + Consent + Notification + Referral + Report + Assessment models
    ├─ Mount admin/alerts/intake/sse/messages routers; add RBAC middleware; add tenant scoping
    ├─ Replace EventEmitter with Redis pub/sub; create workers.ts + BullMQ schedulers
    ├─ Token migration: httpOnly cookies (web), secure storage (mobile), boot-time secret validation
    ├─ Email OTP login + MFA + forgot/reset flows
    └─ One real integration end-to-end (Athena: search/create/fetch + webhook signature)

M2  PRD1 + PRD5 + PRD6/7 to demoable state (8–10 weeks)
    ├─ Mobile: consent, assessments, push, reports view, accept/defer/decline, goals UI
    ├─ Backend: assessment templates, scheduling, reports generation, notification dispatch
    ├─ Patient State: Goals + by-domain APIs + historical reconstruction
    ├─ Intelligence: ≥3 templates beyond prediabetes; first-class signal model
    └─ Decisioning: multi-pathway plan generation + selection capture

M3  PRD2 + PRD3 (10–14 weeks, parallel)
    ├─ Care Coach Command Center (web): panel, queue, tasks, referrals, escalations, financial workflows
    ├─ Provider workspace (web): dashboard, clinical view, notes, orders (real EHR), results review, approvals
    ├─ Backend: Task + Referral subsystems; clinical notes; orders; provider approval workflow
    └─ Remove Champion/Provider mobile (or formally adopt them with PRD updates)

M4  PRD10 governance + PRD8 monitoring discipline (8–10 weeks)
    ├─ Admin UI per PG-001..071 (user mgmt, RBAC config, consent policy, workflow config, content catalog, audit search/export, integration mgmt)
    ├─ Real-time SSE/WebSocket wiring in web/mobile
    ├─ Configurable thresholds; goal progress tracking; longitudinal monitoring history
    └─ Audit retention, immutability, export

M5  PRD9 outcomes + closed loop (8–10 weeks)
    ├─ Outcome model; cohort definitions; population analytics
    ├─ De-identified research env; consent-aware research authorization
    └─ Feedback path Outcomes → Intelligence/Decisioning

M6  Productionization (running in parallel from M1; final 4–6 weeks)
    ├─ IaC; multi-env; backups/PITR; secrets manager; observability; tracing
    ├─ Mobile distribution pipelines; web prod build hardening; pen-test
    └─ Compliance: HIPAA program; BAAs; risk register; incident runbooks
```

### 9.1 Refactor priority list

1. **Strip web demo fallback / silent integration fakes** (illusion-of-progress eliminators).
2. **Mount RBAC middleware + add tenant scoping to every query.**
3. **Make secrets fail-fast at boot.**
4. **Introduce shared `@centered/schemas` workspace package.**
5. **Replace EventEmitter outbox publisher with Redis pub/sub + BullMQ workers.**
6. **Normalize `Patient.demographics`.**
7. **Introduce `Task` primitive.**
8. **Introduce `Consent` and `Goal` primitives.**
9. **Real one EHR integration end-to-end; remove silent fake fallback.**
10. **Add tests (start with critical path: auth, care plan generation, monitoring).**

### 9.2 What can be salvaged / kept

- **Prisma schema's source/sourceId discipline** on EHR-mirrored tables — keep.
- **Rule engine + evaluator + feature engine** in `careplans/rule-engine/` and `features/` — keep; this is the strongest part of the codebase.
- **Transactional outbox pattern** (`OutboxService.append` inside transactions) — keep; replace the publisher transport.
- **Identity sole-writer pattern** (`IdentityMappingService`) — keep; expose it.
- **Prisma migrations folder structure** — keep, just stop editing the init in place.
- **Web app component library + Tailwind design tokens** — keep.
- **Mobile component library, theme, NativeWind setup** — keep.

### 9.3 What should be deleted / redesigned

- **Delete:** `demoResponse` and `DEMO_USERS` from `chw-web-app/src/lib/api.ts` (or gate behind explicit dev-only flag).
- **Delete:** Champion/Provider mobile stacks until PRDs are updated.
- **Redesign:** all four `// TODO: Implement converted express routes for X` stub routers — either implement or remove from the source of truth.
- **Redesign:** workflow engine (currently `console.log` listener) into actual BullMQ sagas.
- **Redesign:** `Patient.demographics` JSON blob → typed columns + history.
- **Redesign:** care plan generation to emit alternatives and capture selection.
- **Redesign:** Spruce-bypassing message send path; either send through Spruce or remove Spruce.

---

## 10. Phase 9 — Final Executive Brief

**1. One-paragraph status:** This is not a v1 of the Clarity platform described in the PRDs; it is a polished demo of a prediabetes care workflow for women's health, with one care-plan template, fake integrations, four empty router stubs, eleven exposed endpoints (most of which are GETs), zero tests, and a web client that silently masks backend failure with hand-coded mock JSON. Approximately **13–18% of Phase-1 PRD scope is implemented in a meaningfully usable form**, and production readiness is **~5%**.

**2. Production readiness:** Effectively zero. JWT secrets default to a literal string at runtime, tokens are stored in browser localStorage, all three named integrations are fakes, no worker fleet runs, audit logging is sparse, no CI, no IaC, no backups, no observability, no rate limiting, no MFA, no consent capture.

**3. Biggest engineering risks:**
- The web demo fallback in `lib/api.ts` enables stakeholder demos and UAT to "pass" against a broken or absent backend. Anyone signing off on the current UI is signing off on an illusion.
- The orchestration "engine" doesn't run anything; `WorkflowEngine.onAlertRaised` logs to console — alerts will never reach champions in production.
- No `Task` model anywhere despite PRD2 declaring "all care execution is task-based" as a Critical Principle.

**4. Biggest scope misunderstandings:**
- The team appears to have built a vertical (CHW prediabetes) while accepting PRDs for a horizontal platform (Clarity).
- A peer-support "Champion" role has been built into schema/web/mobile that the PRDs do not define.
- Mobile clinical apps for Champion and Provider have been built that no PRD requires.

**5. Biggest hidden complexity areas:**
- Real EHR integration (per practice tenant, per data type), not just an `AthenaFakeClient`.
- Versioned consent + longitudinal reconstruction.
- Multi-pathway care plan generation with explainable rationale and patient selection.
- De-identification pipeline and research authorization (PRD9 / PG-017..024).
- HIPAA programmatic compliance (BAAs, audit retention, breach response).

**6. Highest-risk architectural flaws:**
- In-process EventEmitter as the "event bus."
- No row-level tenant scoping in queries.
- `Patient.demographics` as Json with in-place updates.
- JWT default-string secrets at runtime.
- Single-process monitoring evaluator with no scheduler.

**7. Most dangerous current assumptions:**
- That fake clients will "be replaced later" without behavioral parity testing.
- That role enforcement at the UI layer is sufficient.
- That a single `init` migration represents the whole evolution of the schema.
- That champion + provider mobile apps add value at the same maturity bar as web apps.

**8. Actual likely effort remaining (to Phase 1 ship of the Clarity scope, with a 4–6 engineer team):**
- **Minimum 9–12 calendar months** assuming a re-baseline decision in week 1, real integration progress from month 2, and a hardening sprint at the end.
- **Minimum 14–18 months** if the team continues on the current trajectory without re-baseline and without removing the demo-fallback layer.

**9. Is current direction viable?** **No, not without a re-baseline.** The codebase is a credible foundation for a vertical product (CHW prediabetes / women's health) at v0.x, with several strong architectural choices (transactional outbox; source+sourceId idempotency; rule-engine separation). It is **not** a foundation for the Clarity-scope ten-layer platform the PRDs describe.

**10. Does the architecture support future scale?** Partial. The schema's append-only discipline, idempotency uniques, and outbox pattern are scale-friendly. The in-process event bus, the lack of tenant scoping, the absence of workers/schedulers, and the use of long-lived JWTs in browser localStorage are not. None of these are unfixable, but each requires a focused workstream rather than incidental cleanup.

---

## Appendix A — Repo evidence index

(Use as audit trail; each finding above is anchored to at least one of these.)

- `chw-backend/src/server.ts` — entire mounted-route surface
- `chw-backend/src/modules/admin/admin.router.ts` — `// TODO: Implement converted express routes for admin`
- `chw-backend/src/modules/alerts/alerts.router.ts` — `// TODO`
- `chw-backend/src/modules/intake/intake.router.ts` — `// TODO`
- `chw-backend/src/modules/messaging/messages.router.ts` — `// TODO`
- `chw-backend/src/modules/messaging/sse.router.ts` — `// TODO`
- `chw-backend/src/modules/integrations/athena/athena.webhook.router.ts` — `// TODO`
- `chw-backend/src/modules/integrations/keragon/keragon.webhook.router.ts` — `// TODO`
- `chw-backend/src/modules/integrations/spruce/spruce.webhook.router.ts` — `// TODO`
- `chw-backend/src/modules/integrations/athena/athena.client.ts` — `AthenaFakeClient` returns empty arrays
- `chw-backend/src/modules/integrations/athena/athena.adapter.ts` — `"Real Athena client not implemented — falling back to fake"`
- `chw-backend/src/modules/integrations/keragon/keragon.adapter.ts` — same pattern
- `chw-backend/src/modules/integrations/spruce/spruce.adapter.ts` — same pattern
- `chw-backend/src/modules/messaging/conversations.router.ts` — outbound POST bypasses Spruce adapter
- `chw-backend/src/modules/auth/auth.service.ts` — `JWT_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev-only-change-me"` at module load
- `chw-backend/src/common/middleware/auth.middleware.ts` — same default + no role check
- `chw-backend/src/modules/careplans/careplans.service.ts` — full generation logic (unrouted)
- `chw-backend/src/modules/careplans/rule-engine/` — strong rule-engine implementation (unexposed)
- `chw-backend/src/modules/monitoring/monitoring.evaluator.ts` — sequential, no scheduler
- `chw-backend/src/modules/workflow/workflow.engine.ts` — `console.log` only
- `chw-backend/src/common/outbox/outbox.publisher.ts` — in-process EventEmitter; comment admits Redis pub/sub needed
- `chw-backend/prisma/schema.prisma` — single migration; no Task/Consent/Goal/Notification/Referral/Report/InterventionCatalog/Policy models
- `chw-backend/prisma/migrations/20260505060302_init/` — only migration
- `chw-backend/prisma/seed.ts` — comment references `POST /patients/:sarah/care-plan/generate` that doesn't exist
- `chw-backend/prisma/templates/prediabetes_execution_v1.json` — sole care-plan template
- `chw-backend/.env.example` — `dev-only-change-me-access` defaults; empty integration BASE_URLs
- `chw-backend/docker-compose.yml` — Postgres + Redis only
- `chw-backend/package.json` — references `src/workers.ts` script; **file does not exist**
- `chw-web-app/src/lib/api.ts` — `demoResponse` + `DEMO_USERS` + `demoPatientState` (mock-fallback critical finding)
- `chw-web-app/src/app/champion/page.tsx` — `const demoStats = { totalPatients: 12, ... }`
- `chw-web-app/src/app/layout.tsx` — `<title>Centered Health for Women | Personalized Healthcare Portal</title>`
- `chw-web-app/next.config.js` — `/api/proxy/*` rewrite
- `chw-mobile-app/package.json` — name `@centered/mobile`; no firebase/messaging or async-storage; no env-config lib
- `chw-mobile-app/src/constants/api.ts` — hard-coded localhost
- `chw-mobile-app/src/navigation/RootNavigator.tsx` — `AuthPlaceholder` for ForgotPassword/SessionRecovery: *"can be enabled when backend support is present"*
- `chw-mobile-app/src/store/retryQueueStore.ts` — in-memory only
- `chw-mobile-app/src/services/storage/mmkv.ts` — MMKV created without `encryptionKey`

— End of report.
