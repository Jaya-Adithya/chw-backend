# CHW — Session Prep & Cross-Source Synthesis
**Sources analyzed:** 11 PRDs (CFW/), 6 Lucid SVG flows (CFW/lucid-charts/), session-1 transcript (110 KB, ~1,911 lines) + summary (session-discussions/), Spruce Public API + Webhooks + Integration Guide (developer.sprucehealth.com), and the three current codebases (chw-backend, chw-web-app, chw-mobile-app).

**Purpose:** to walk into today's (provider + care coach workflow) and tomorrow's (algorithm/data workflow) sessions with (a) the full chain of evidence connected end-to-end, (b) a confidently-known starting line for the build, (c) a categorized list of things we still need from the client, and (d) the items I believe are already-wrong or already-misunderstood in the current code.

---

## 0. Headline (one paragraph)

The session-1 transcript fundamentally changes — and substantially clarifies — what the PRDs were ambiguous about. We now know: the product is **"Centered Health for Women"** (membership concierge medicine, $8,500/yr, single tier with toggleable architecture), **Athena is the EHR system of record** (consents, payments via Hint, appointments, labs, visit summaries), **the care plan is OUR artifact (not Athena's) created by the MD in OUR provider portal**, **Spruce handles communications (virtual phone numbers + secure messaging + possibly video for care coaches)**, **Omron Bluetooth devices** are shipped to every member, **HealthKit** runs in the background, **three separate message threads per member** (Care Coach, NP, MD), **manual screening is the front door** (Sarah approves before Athena/app invites are sent), and **launch is September 2nd at the earliest** (UAT-inclusive). The current code does **not** model any of this correctly: roles are wrong, integrations are fakes, no Spruce wiring, no consent/payment/membership/screening/pathway/health-score/Omron/HealthKit models, and the web app silently masks failures with hard-coded mock JSON. The PRDs and the lucid flows are **not enough by themselves** to start clean implementation. We have **enough to start the foundation** (auth, identity, the membership lifecycle gate, the Spruce skeleton, the Athena identity-link, the dual-account-creation flow) **now**, and the next two sessions plus a dedicated Wednesday algorithm session will close the remaining critical unknowns. The Lucid SVG export they sent is **vector-outline text** (zero machine-readable labels); we need a re-export.

---

## 1. The Lucid charts they sent (and why we cannot ingest them in the current format)

| Chart filename | Likely flow content (inferred) | Maps to session-1 section | PRD layers |
|---|---|---|---|
| `Acquisition & Onboarding.svg` | Ad → landing-page form → manual screening → Athena account creation → invite emails (Athena portal + app) → app account creation → HealthKit prompts → supplemental survey | §"Initial Patient Journey" | PRD1 §5.1, PRD10 PG-019..026 (consent), PRD2 CN-047..053 (membership ops) |
| `Patient Flow.svg` | End-to-end member life: home screen / health score / pathways / reminders / scheduling / messaging / monitoring / renewal | §"Ongoing Engagement", §"Membership Lifecycle" | PRD1 §5.6 |
| `Care Concierge Flow.svg` | Care Coach daily loop (panel, queue, outreach, messaging, care-plan-change proposal → MD sign-off) | §"Provider/care coach" (tomorrow's session) | PRD2 §5.1..5.8 |
| `Initial NP Visit.svg` | First-visit telehealth: lab/imaging orders in Athena, scheduling MD follow-up, results acknowledgement, AI baseline | §"Appointment Scheduling & Care Planning" | PRD3 §5.4..5.6 |
| `_Initial MD Visit.svg` | Care plan visit: provider reviews AI baseline → builds care plan + pathways → patient app shows plan | §"Appointment Scheduling & Care Planning" (cont.) | PRD3 §5.7 + PRD7 entire |
| `High Level Flow.svg` | Whole-system orchestration: identity, data flow, integrations, escalations | Architectural | All PRDs |

### Critical practical problem
All 6 SVGs were exported from Lucid as **outline-text** (every label is rendered as `<path>` shapes referenced via `<use>` from `<defs>`). There are **zero** `<text>`, `<tspan>`, `aria-label`, `<title>`, or `<desc>` elements in any of them. The PNG rasterization renders text as solid black blocks because the system fonts don't match. We have the chart **structure** (boxes, swimlanes, arrows) but **none of the labels**.

**To fix, ask Sarah to re-export each chart one of these ways (any one will do):**
1. **PDF** — Lucid PDF preserves a real text layer and `Read` can parse it directly.
2. **JSON** ("Save as JSON of shape data" in the same export menu) — gives us nodes/edges/labels as structured data; the highest-fidelity machine-readable option.
3. **PNG/JPEG with "Render text as text" option enabled** (the default raster behavior — they may need to verify in export settings) so OCR / Claude vision can read it.
4. **Lucid view-only share links** — we can open them ourselves in the browser.

If we don't get a re-export, the transcript covers ~90% of `Acquisition & Onboarding`, `Patient Flow`, and `Initial NP Visit` verbally. `Care Concierge Flow`, `_Initial MD Visit`, and the orchestration `High Level Flow` are mostly **unreadable** without a re-export — and those are exactly the flows for the next two sessions.

---

## 2. What the session-1 transcript ADDS / DECIDES that the PRDs do not say (or contradicts)

| # | Decision / fact (from session 1) | PRD says | Implication |
|---|---|---|---|
| D1 | **Product is "Centered Health for Women"** (membership concierge, $8,500/yr) | PRDs say "Clarity" (generic platform) | The code's "Centered Health for Women" branding is the correct one. **Stop trying to read the PRDs as a generic platform spec; read them as the requirements for this specific concierge product.** |
| D2 | **Athena = EHR system of record** (demographics, consents, payment via Hint, appointments, labs, imaging, visit summaries, HIE pulls) | PRD3 §2 notes Athena as an *open question*; PRDs nowhere commit | Schema decision in `chw-backend` (athena*Id fields) is correct. The fake `AthenaFakeClient` must be replaced with the real client once dev creds arrive (early next week per Sarah). |
| D3 | **Hint** is the payment platform, integrated through Athena | PRDs don't mention Hint | We pull payment confirmation **from Athena**, not directly from Hint. Schema has no `Membership`/`Payment` model — we need one. |
| D4 | **Manual screening front-door** (Sarah / care concierge team reviews each form before granting Athena+app invites) | PRDs nowhere mention this | This is the entry state machine: `prospect → screened_ok → invited → athena_started → athena_complete → app_invited → app_started → app_complete → ready_to_schedule`. None of this exists in code. |
| D5 | **Patient matching needs ≥3 HIPAA-compliant identifiers** (MRN + name + DOB; email alone is insufficient) | PS-004 says "support identity resolution"; doesn't specify | The intake service in code uses email + name + DOB; needs to also key off Athena MRN. |
| D6 | **Consents + payment block scheduling and messaging** (cannot do either until both done) | MA-005 says block access until consent done; doesn't tie payment in | Add a `MembershipState` machine; backend route guards must enforce it. |
| D7 | **One membership tier at launch, but build with toggleable tier architecture** (per-feature gating by tier) | PRDs don't mention tiers | Need a `tier_id` + `feature_flags_by_tier` data model. |
| D8 | **Care plan is OUR artifact, created by the MD in OUR provider portal** (Athena does not build it) | PRDs are ambiguous; PRD3 §5.7 implies provider creates/approves in CHW | Confirms backend's `CarePlan` model is in the right place. Athena round-trips: orders, labs, visit summaries, demographics. |
| D9 | **Care plan triggers "care pathways"** in the patient app (weight loss, BP monitoring, etc.) — rules-based content/reminders/trackers/educational material | PRD7 hints at "multi-pathway" but not the per-condition-pathway concept | We need a `Pathway` + `PathwayContent` + `PathwayTracker` data model. The code's `CarePlanIntervention` is close but not the same — interventions are line items inside the plan; pathways are reactive modules in the app. |
| D10 | **AI baseline** = 2–3 weeks of HealthKit + history → algorithm produces "AI brief" presented to MD before care plan visit | PRD6 talks generically about signals/trajectories | The "AI brief" is a concrete artifact (a PDF? a screen?). Whole Wednesday session is dedicated to defining this. |
| D11 | **Algorithm proposes interventions to MD; MD accepts/rejects; if rejected, we collect rejection reason and feed it back to the algorithm** | PRD6 IN-021 mentions retraining; doesn't define this loop | Concrete feedback loop. Need `AIBrief`, `InterventionSuggestion`, `SuggestionDecision`, `RejectionReason` tables. |
| D12 | **Three message threads per patient** — Care Coach, NP, MD — modeled like a phone's text-app inbox, NOT per-topic | PRD1 §5.4 and PRD2 §5.6 don't specify thread cardinality | Backend `Conversation.channel` enum (chat/sms/voice/video) is the wrong axis; **the right axis is which clinician role the thread is with.** Need to change. |
| D13 | **Care Coach has working-hours SLA (8–5 ish, 2-hour reply SLA), NP/MD are 24/7 for urgent** | PRD2 has "<24h SLA"; doesn't role-split | Need a per-role + per-hour business-rule table for SLAs. |
| D14 | **No email for clinical communication** — all clinical comms in app (push + SMS). Email allowed only for "results available, log in to view" non-PHI alerts. | PRDs don't say | Disable any clinical email path; ensure push + SMS infrastructure. |
| D15 | **Omron blood pressure cuff and scale** shipped to every patient, Bluetooth-connected; BG monitor for some | PRDs don't mention any device vendor | New integration. Omron SDK / direct Bluetooth + HealthKit bridge. Schema has no `Device` model. |
| D16 | **Variable monitoring schedules per care plan** — healthy patient might log BP only pre-appointment; hypertensive twice daily | PRDs say monitoring frequency configurable; not by-patient | Care-plan-level schedule needs to render to the patient as reminders + acceptance window for readings. |
| D17 | **Three scheduling pathways**: (a) patient self-service from app/web/Athena portal, (b) provider/coach schedules during call, (c) care coordinator via phone (most likely voicemail callback) | PRDs don't enumerate | All three pathways deep-link to **the same** Athena scheduling templates with pre-blocked availability windows. |
| D18 | **Lab orders flow via Athena; LabCorp results return via Athena; LabCorp visit-completion is NOT integrated** — patient must mark "lab visit complete" in the app, with overdue flag to care coach | PRDs ambiguous | New `LabOrder` + `LabAcknowledgement` model; care-coach task on overdue. |
| D19 | **Membership management page in the app** — view dates, agreement, next charge, cancellation; **California law: cancellation must be as easy as signup** | PRDs nowhere mention | New `Membership`, `Renewal`, `CancellationRequest` model + UI. |
| D20 | **Renewal reminders multi-step starting ≥30 days before** (Sarah wants several reminders; cadence TBD) | PRDs nowhere mention | TBD; ask Sarah to commit cadence. |
| D21 | **Lapsed-member flow**: lock features (scheduling, messaging) during grace period; proactive outreach; eventual full lockout; win-back messaging | PRDs nowhere mention | New `MembershipStatus` lifecycle (active, grace, lapsed, offboarded). |
| D22 | **7-year HIPAA retention post-offboarding**; patient owns their data, request process TBD | PRDs nowhere quantify | Add retention policy + data-export request workflow. |
| D23 | **MFA + session timeouts + Face ID re-auth required** | PG-014 mentions MFA for privileged roles; session-1 says it's universal | Mobile needs Face ID/Touch ID re-auth; web needs session timeout. Backend has none of this. |
| D24 | **"Members"** is Sarah's preferred term; team to decide nomenclature | PRDs say "patient" | Decide naming: members on the consumer side, patients in the clinical record. Both terms surface in UI. |
| D25 | **"Care Champion" vs "Care Coach"** — Eric used "champion" once in the call, but Sarah consistently said "care coach". The code uses `champion` role. | PRD2 calls them "Care Coach" | Naming inconsistency. **Either rename code role from `champion` → `care_coach`, or formally adopt "Care Champion"**. Pick one and propagate. |
| D26 | **AI chatbot for FAQs is "nice to have," NOT day-one**; symptom-like questions must route to provider | PRDs talk about "AI coaching" Post-Launch | Confirmed: NOT Phase 1. |
| D27 | **Spruce free 14-day trial; team can self-enroll**; Spruce will be evaluated for messaging + virtual phone numbers + possibly video for care coaches | PRDs say "messaging system" | Engineering should self-enroll in Spruce **today** to evaluate. Athena handles video for NP/MD visits; Spruce for care-coach video TBD. |
| D28 | **Launch date: September 2nd at the earliest** (UAT-inclusive). Originally July 1, then August 1, now Sep 2. | PRDs say `Status: Draft / Final` placeholder | Recompute all sprint plans against Sep 2. |
| D29 | **Athena dev credentials expected early next week** (after Sarah's onboarding Wed/Thu this week). BAA-gated. | PRDs don't track this | Engineering blocked on real Athena until then. Use the time for skeleton work. |

There are no flat-out **contradictions** between session-1 and the PRDs — the session-1 transcript primarily *commits* to vendor choices, workflow specifics, and Phase-1 trims that the PRDs left open. The two main *new* concepts the session adds that the PRDs do not contain are: (a) the **membership lifecycle** (screening → consent → payment → grace → cancellation → 7-yr retention) and (b) the **care pathway** runtime construct (a rules-driven module in the app that activates when a particular care-plan condition is added).

---

## 3. End-to-end flow (consolidated single picture)

Below is the canonical patient lifecycle as it should be implemented, derived from PRDs + transcript + Spruce API + code:

```
┌───────────── ACQUISITION ─────────────┐
│ 1) Marketing ad → landing page form    │
│ 2) Form post → email to                │
│    info@centeredhealth (→ Sarah for now)│
│ 3) Sarah reviews → eligibility check    │
│    (age, location, etc.) — OFFLINE     │
└──────────────────┬─────────────────────┘
                   │ approved
                   ▼
┌──── DUAL ACCOUNT BOOTSTRAP (CHW backend) ────┐
│ 4) Sarah creates Athena patient via our      │
│    admin tool (POST → Athena patients API)   │
│    → Athena MRN returned                     │
│ 5) CHW backend persists IdentityMapping      │
│    (athenaPatientId, MRN, name, DOB, email)  │
│ 6) Backend triggers TWO emails:              │
│    a) Athena portal invite (Athena does this)│
│    b) App download invite (our SendGrid/SES) │
│ 7) Backend creates Spruce Contact:           │
│    POST /v1/contacts {givenName, familyName, │
│    phoneNumbers, dateOfBirth, gender}        │
│    + integration link (custom, externalId =  │
│    our patient.id, url=admin link)           │
│    + customContactFields: MRN, primaryConstraint
│    → spruceContactId persisted               │
└──────────────────┬───────────────────────────┘
                   │ patient receives 2 emails
                   ▼
┌───── ATHENA PORTAL (patient) ─────┐    ┌── APP (patient) ──┐
│ - Medical history forms           │    │ - Sign up with    │
│ - Allergies                       │    │   matching email  │
│ - Social history                  │    │ - Verify email    │
│ - Consents (versioned, signed)    │    │ - HealthKit       │
│ - Membership agreement            │    │   permission grant│
│ - Payment ($8,500 via Hint)       │    │ - Supplemental    │
│                                   │    │   "non-traditional│
│                                   │    │   record" survey  │
│                                   │    │   (preferences,   │
│                                   │    │   dietary, etc.)  │
└──────────────────┬────────────────┘    └──────────┬────────┘
                   │                                │
                   │ via Athena pull / webhook      │
                   ▼                                │
┌──── CHW backend reconciles ──────────────────────┘
│   - patient.intakeCompletedAt set                 │
│   - membership status → active                    │
│   - features unblocked: schedule, message         │
└──────────────────┬────────────────────────────────┘
                   │
                   ▼
┌──── INITIAL NP VISIT (chart 4) ──────┐
│ 8) Patient schedules NP via deep-link │
│    to Athena scheduling template      │
│    (app, web, Athena portal — same    │
│    template) — multi-day lead time    │
│    enforced by template availability  │
│ 9) Telehealth via Athena              │
│ 10) NP orders labs + imaging          │
│    (Athena Order API)                 │
│ 11) NP schedules follow-up MD visit   │
│    DURING the visit (not patient)     │
│ 12) Patient gets app reminder to      │
│    visit lab (no LabCorp integration) │
│    → patient marks "completed"        │
│ 13) Lab results return → Athena       │
│    → CHW backend pulls + deep-link    │
│    notification "results available"   │
└──────────────────┬────────────────────┘
                   │
                   │ over 2-3 weeks: HealthKit + clinical pull
                   │
                   ▼
┌──── AI BASELINE BRIEF (Wednesday session) ─────┐
│ - Backend feature engine recomputes nightly    │
│   + on data ingestion event                    │
│ - 24-72h before MD care-plan visit, generate   │
│   AIBrief                                      │
│ - Brief presented in provider portal           │
│ - Rule-based suggested interventions w/ reason │
└──────────────────┬─────────────────────────────┘
                   │
                   ▼
┌──── INITIAL MD VISIT (chart 5) ────────────────┐
│ 14) Telehealth via Athena                      │
│ 15) MD builds care plan WITH the patient in    │
│     OUR provider portal (multi-pathway:        │
│     allopathic / wellness / alternative)       │
│ 16) MD accepts/modifies/rejects each AI        │
│     suggestion (rejection → reason captured    │
│     → feedback to algorithm)                   │
│ 17) MD signs off → care plan status: active    │
│ 18) Backend activates pathways automatically:  │
│     e.g. "weight loss" pathway → tracker,      │
│     reminders, education content               │
│ 19) Care plan + pathways pushed to patient app │
└──────────────────┬─────────────────────────────┘
                   │
                   ▼
┌──── ONGOING ENGAGEMENT ─────────────────────────┐
│ Patient home screen:                            │
│ - Overall health score (algorithm-derived)     │
│ - Clickable sections: weight trend, BP trend,  │
│   exercise, blood sugar, etc.                  │
│ - To-do list (next concrete actions)           │
│ - Upcoming appointments                        │
│ - 3 message threads: Care Coach / NP / MD      │
│ - Membership info & next charge                │
│                                                │
│ Background:                                    │
│ - HealthKit sync (Apple HealthKit / Google Fit)│
│ - Omron Bluetooth → BP cuff, scale, optionally │
│   BG monitor → readings stored in app & sent   │
│   to backend                                   │
│ - Variable monitoring schedule per patient     │
│ - Push notifications + SMS for reminders       │
│ - Care-coach proposes care-plan changes →      │
│   MD signs off → app updates                   │
│ - Adherence + outcomes signals continuously    │
│   feed monitoring evaluator → alerts → tasks   │
└──────────────────┬──────────────────────────────┘
                   │
                   ▼
┌──── MEMBERSHIP LIFECYCLE ────────────────────────┐
│ - Annual auto-charge via Hint+Athena            │
│ - ≥30-day renewal reminder cascade              │
│ - Cancellation as easy as signup (CA law)       │
│ - Lapsed → feature lock w/ outreach             │
│ - Offboarded → 7-yr data retention,             │
│   patient export-request process                │
└──────────────────────────────────────────────────┘
```

This is the picture we should walk into the next two sessions with.

---

## 4. Spruce API ↔ our domain mapping (the integration the code half-built)

Spruce (developer.sprucehealth.com) is now confirmed as the messaging / virtual-phone-number layer. The mapping that should drive the build:

| Concept in our system | Spruce object | Spruce field / shape | Our schema field (Prisma) |
|---|---|---|---|
| Patient | `Contact` (`entity_…`) | `category: "patient"`, `givenName`, `familyName`, `dateOfBirth`, `phoneNumbers`, `emailAddresses`, `organizationContactFields`, `integrationLinks` | `Patient.id` ↔ Spruce `entity_…` via `IdentityMapping.spruceContactId` ✓ |
| Patient ↔ Athena link | Custom Integration Link on Contact | `{type:"custom", externalId:"<athenaPatientId>", url:"<our admin URL>"}` | `IdentityMapping.athenaPatientId` (we should mirror this into Spruce as integration link too) |
| Patient ↔ CHW backend link | Custom Integration Link | `{type:"custom", externalId:"<our patient.id>", url:"<our backend admin URL>"}` | `IdentityMapping.userId` / `Patient.id` |
| MRN | Custom Contact Field | "MRN" → set per contact | (not stored in Spruce side currently — add) |
| Conversation thread | `Conversation` (`t_…`) | `type: "secure"` (in-app) or `"phone"` (SMS) or `"voice"` (call) | `Conversation.spruceThreadId` ✓ |
| Internal team member assigned | `internalMemberIds[]` on Conversation | Spruce member id | (not tracked currently — add) |
| Message / call / attachment | `ConversationItem` (`ti_…`) | `direction`, `text`, `attachments`, `author` | `Message.spruceMessageId` ✓ |
| Our idempotent send | `s-idempotency-key` header | derived from our `clientMessageId` | `Message.clientMessageId` ✓ (good!) |
| Patient sends SMS / replies | Webhook `conversationItem.created` (direction=inbound) | POST to our webhook URL with HMAC-SHA256 sig in `X-Spruce-Signature` | `WebhookDelivery` model exists ✓ but the spruce.webhook.router.ts is empty stub |
| Contact demographic change in Spruce | Webhook `contact.updated` | full Contact payload | Need to reconcile back to Athena or our backend |
| Contact merge (duplicates) | Webhook `contact.merged` | survivor contact + deletedContactIds | Need to handle by updating `IdentityMapping.spruceContactId` of merged records |
| Auth to Spruce API | `Authorization: Bearer base64(access_id:secret_key)` | per-org bearer | Add `SPRUCE_ACCESS_ID` + `SPRUCE_SECRET_KEY` env vars (the existing single `SPRUCE_API_KEY` is wrong) |

**Three-thread model in Spruce terms:** for each patient, we create 3 internal `Conversation` records (or use Spruce's thread-per-channel pattern) and the role of each thread is determined by which `internalMemberIds` are in it (the assigned NP, MD, or Care Coach team). For the patient app to render three separate threads, our backend just filters `Conversation` rows by the patient's `careCoachId / npId / mdId`. The schema currently exposes only `channel` (chat/sms/voice/video) — we should **add** an explicit `clinicianRole` enum (`care_coach | np | md`) on `Conversation`, because the same patient can have all three threads at once and they should not collide on `channel`.

**Concrete sequence for "patient sends a message to their care coach":**
```
1. Mobile: user types message → mobile POST /api/v1/conversations/:id/messages
   {body, clientMessageId}
2. Backend: create Message row (status="queued"), call SpruceAdapter.sendOutbound
   → POST https://api.sprucehealth.com/v1/conversations/{spruceThreadId}/items
     Headers: Authorization Bearer ..., s-idempotency-key: <clientMessageId>
     Body: {text, direction:"outbound"}
3. Spruce: 200 with ti_… → backend updates Message.spruceMessageId, status="sent", sentAt=now
4. Care Coach: replies in Spruce web app
5. Spruce: webhook POST to our /api/v1/integrations/spruce/webhook
   Header X-Spruce-Signature
   Body: {type:"conversationItem.created", data:{...direction:"inbound", conversationId, text...}}
6. Backend: verify HMAC-SHA256 → claim idempotency → upsert Message row → emit
   `message.received` outbox event → SSE push to mobile + push notification
```

**The current `conversations.router.ts` bypasses Spruce entirely** — it writes a Message row directly with `status:"sent"` and never calls Spruce. This is the single biggest "looks right but isn't" finding outside the demo-fallback.

---

## 5. PRDs ↔ Charts ↔ Sessions ↔ Code ↔ Spruce — connected gap matrix

| Concept | PRD | Lucid chart | Session-1 says | Spruce gives us | Currently in code | Gap |
|---|---|---|---|---|---|---|
| Manual screening / eligibility | (silent) | Acquisition&Onboarding | Form → email → Sarah review → approval | n/a | None | **Need admin tool + state machine + email-routing** |
| Athena patient creation | PRD4 DI-001 | Acquisition&Onboarding | We create from admin, Athena returns MRN | n/a | `IntakeService` has logic; **fake client**; router is stub | Real Athena client; mount route; admin UI |
| Email matching app ↔ Athena | (silent) | Acquisition&Onboarding | App login email must match Athena email at first signup | n/a | None | Add reconciliation step on first app login |
| Consent capture | MA-003..005, PG-019..026 | Acquisition&Onboarding | In **Athena portal**, not in our app | (pull from Athena) | No `Consent` model | Add Athena consent-status pull; expose "consent state" to app |
| Membership / payment | (silent) | Acquisition&Onboarding | Hint → Athena, $8,500 annual; toggleable tiers; CA cancellation rules | n/a | None | Add `Membership`, `Renewal`, `CancellationRequest` |
| HealthKit / Google Fit | MA-012..014 (Phase 2 in PRD!) | Patient Flow | **Phase 1 — activated at onboarding** | n/a | None | Add HealthKit (iOS) / Google Fit (Android) SDKs |
| Omron Bluetooth devices | (silent) | Patient Flow | Everyone gets BP cuff + scale; Bluetooth; some get BG | n/a | None | Bluetooth device pairing + readings ingestion (likely Omron SDK or HealthKit bridge) |
| Three-thread messaging | PRD1 §5.4 / PRD2 §5.6 (ambiguous) | Patient Flow / Care Concierge | **One thread per role** (CC, NP, MD); inbox-of-people not inbox-of-topics | `Conversation` per thread, role via `internalMemberIds` | `Conversation.channel` enum is wrong axis | Add `clinicianRole`; ensure exactly one open thread per (patient, role) |
| Spruce messaging | (silent / Phase 1 messaging) | Care Concierge | Spruce for virtual numbers + secure messaging; possibly video for CC | Contact / Conversation / ConversationItem; webhooks | `SpruceFakeClient`; `conversations.router.ts` bypasses Spruce; webhook router empty | Wire real adapter; mount webhook route + signature verify; rebuild message-send path through Spruce |
| Scheduling (3 pathways) | (PRD2 §5.4) | Patient Flow / Care Concierge | App/web/Athena portal — all deep-link to same Athena scheduling templates; coach can schedule from Athena; coordinator phones back | n/a | Nothing routed; no scheduling endpoints | Add Athena scheduling adapter; deep-link UX everywhere |
| Care plan in OUR system | PRD7 + PRD3 §5.7 | _Initial MD Visit | MD creates in **our provider portal**, not Athena | n/a | `CarePlan` model exists; only `/careplans/me` GET routed; no admin/MD UI | Add MD UI; expose generate/approve routes |
| Care pathways (runtime) | (PRD7 implies multi-pathway) | Patient Flow | Per-condition modules that activate from care plan items | n/a | No `Pathway` model | Add `Pathway`, `PathwayActivation`, `PathwayContent` |
| AI baseline brief | PRD6 entire | _Initial MD Visit / High Level | 2-3 weeks of HealthKit + history → brief to MD pre-visit | n/a | Feature engine + rule engine exist, but no `AIBrief` artifact | Add `AIBrief` table + provider portal rendering |
| MD feedback to algorithm | PRD6 IN-021 | (likely _Initial MD Visit) | MD accepts/modifies/rejects; rejection reason captured + fed back | n/a | None | Add `SuggestionDecision` + retraining loop (Phase 2 retraining itself can wait) |
| Health score | (PRD9-ish) | Patient Flow | Single number on home screen; clickable per-component | n/a | None | Add `HealthScore` (computed feature) + UI |
| Reminders / to-dos | MA-040, CN-016 | Patient Flow | Prominent home-screen module; reminders + nudges; specific cadences TBD | n/a | None | Add `Task` model + reminder engine + scheduler; **PRD2's whole task system is missing in code** |
| Push + SMS notifications | MA-021/044/045 | Patient Flow | Push, SMS via Spruce; **no email for clinical content**; email only for non-PHI "results available" | Spruce SMS via Conversation type=phone | None on push; conversations bypasses Spruce | Add APNs/FCM; add a non-PHI email vendor for results-available alerts (or use SMS) |
| Telehealth video | PRD3 §5 | (Initial NP/MD Visit) | NP/MD via **Athena telehealth**; care-coach video TBD on Spruce | n/a | None | Athena telehealth deep-link in app/web; possibly Spruce video for CC |
| Roles | PRD2/3 | Care Concierge | Care Coach, NP, MD, Care Coordinator, Admin | Spruce `internalMemberIds` | Code: `patient|champion|provider|admin` | **Rename `champion`→`care_coach`; split `provider` into `np|md`; add `care_coordinator`** |
| RBAC + panel-based permissions | PG-006..010 | Care Concierge | NP/MD only see their panel; coverage mode for cross-panel; admin sees all | n/a | `requireAuth` only — no role guard | Add `requireRole(...)`, `scopeToPanel` middleware |
| Lab order acknowledgment | (silent) | Initial NP Visit | Patient marks "lab visit completed" in app; care-coach flag if overdue | n/a | None | Add `LabOrder`, `LabAcknowledgement`, overdue task |
| Membership management page | (silent) | Patient Flow | View dates/agreement/auto-charge/cancel | n/a | None | Add Member screens + APIs |
| Lapsed / offboarding | (silent) | Patient Flow / membership | Grace period feature lock, outreach, 7-yr retention, export request | n/a | None | Add lifecycle state machine + export workflow |
| MFA / Face ID / session timeout | PG-014 | (membership state implied) | All required for HIPAA | n/a | Password + JWT only; no MFA; no session-timeout enforcement; no biometric | Add MFA at backend; Face ID / Touch ID re-auth in mobile; session expiry in mobile/web |
| Coverage mode | (PG implies) | Care Concierge | NP/MD shouldn't see everyone all the time; coverage mode for temporary cross-panel access | n/a | None | Add coverage assignment + audit |

---

## 6. The mistakes in the current code (with what to do about them)

These are the items that need a decision *or* a code change *before* serious feature work begins. Items already covered in my previous `CFW_FORENSIC_AUDIT.md` are abbreviated here.

| # | Mistake | Severity | Fix |
|---|---|---|---|
| M1 | **`role = "champion"`** is not a session-1 or PRD term. Sarah says "Care Coach"; PRDs say "Care Coach"; Eric used "champion" once. | Naming/blocking | Decide and rename `champion → care_coach`. Also split `provider → np | md`. Add `care_coordinator`. |
| M2 | **Web `lib/api.ts demoResponse` fallback** returns mock JSON when backend fails — UI looks alive while backend is dead. | UAT-blocking | Remove fallback or gate behind `NEXT_PUBLIC_DEMO_MODE` with banner. **Must be removed before any client-facing UAT.** |
| M3 | **`conversations.router.ts` outbound path bypasses Spruce entirely** — writes `status:"sent"` directly, no real send. | Functional/blocking | Rebuild send path through `SpruceAdapter.sendOutbound`; pass `clientMessageId` as `s-idempotency-key`. |
| M4 | **All three integration clients are fakes with `"Real X client not implemented — falling back to fake"`** | Functional/blocking | Implement real Athena client once creds arrive (next week). Spruce is doable now via 14-day trial. Keragon: re-decide — session-1 only mentions Omron + HealthKit, *not* Keragon. Keragon may be unnecessary scope. |
| M5 | **Empty `// TODO` routers**: `admin`, `alerts`, `intake`, `messages`, `sse`, all three webhook routers | Functional/blocking | Implement each. Webhooks first (Spruce), then alerts, then intake, then admin. |
| M6 | **No `workers.ts`** despite `npm run dev:workers` script | Build/release blocking | Create workers entrypoint; BullMQ queues for: athena sync, monitoring evaluator, notification dispatch, lab-acknowledgment overdue check, renewal reminders. |
| M7 | **JWT secrets default to literal `"dev-only-change-me"` at runtime** | Security/blocking | Fail-fast at boot if `JWT_*_SECRET` is unset/default. |
| M8 | **`requireAuth` is the only middleware** — no role guard, no tenant scope | Security/blocking | Add `requireRole`, `scopeToPanel` middlewares; default-deny pattern. |
| M9 | **Tokens in browser localStorage / unencrypted MMKV** | Security/HIPAA | Web: httpOnly secure cookies. Mobile: Keychain (iOS) / EncryptedSharedPreferences (Android), or MMKV with `encryptionKey` from Keychain. |
| M10 | **No `Task`, `Goal`, `Consent`, `Notification`, `Referral`, `Report`, `Membership`, `Pathway`, `HealthScore`, `LabOrder`, `Device`, `AIBrief`, `InterventionSuggestion`** in Prisma schema | Schema/blocking | One migration per concept, with discipline. |
| M11 | **Mobile retry queue is in-memory only** (lost on restart) | Reliability | Persist to MMKV; flush on connectivity restore. |
| M12 | **Mobile points to `http://localhost:3001` hardcoded** | Release-blocking | `react-native-config` + per-env build config. |
| M13 | **No CI, no tests** | Quality/blocking | At minimum: GitHub Actions running `tsc --noEmit` + `prisma validate` + lint on every PR. Real tests for auth and care plan generation. |
| M14 | **`Patient.demographics` is a Json blob** | Schema | Normalize to typed columns; keep raw blob as `rawIntake`. |
| M15 | **`Conversation.channel` enum (chat/sms/voice/video) is the wrong axis** for the three-thread model | Schema | Add `clinicianRole` (care_coach | np | md). Keep channel for the *transport*. |
| M16 | **Champion / Provider mobile screens exist** but session-1 confirms patient mobile is the only mandated mobile surface | Scope | Cut champion/provider mobile from Phase 1 unless explicitly requested. Web is the clinician surface. |
| M17 | **`Keragon` integration is in code** but session-1 names Omron + HealthKit directly. Keragon may be redundant or unnecessary middleware. | Scope/cost | Confirm with the team whether Keragon is the chosen middleware for wearables or whether we go direct (Omron SDK + HealthKit / Google Fit). |

---

## 7. Where to start — concrete sequenced plan we can begin TODAY

### Pre-session reading the engineering team should do (today, before tomorrow's session)
1. The session-1 transcript (110 KB) — required.
2. This document (sections 3 + 5).
3. Spruce API Overview + Webhooks + Integration Guide (3 short pages).
4. Both `CFW_FORENSIC_AUDIT.md` (already produced) and this file.

### Sprint 0 (this week, in parallel with the next two sessions)

| Stream | Work | Why it's safe to start now |
|---|---|---|
| **Hygiene** | Remove `demoResponse` mock fallback (or gate it). Add boot-time secret validation. Set up GitHub Actions (lint + typecheck + prisma validate). | No external info needed. Removes false-positive UAT signal. |
| **Naming / model decision** | Rename `champion → care_coach`; split `provider → np | md`; add `care_coordinator`. One migration. | Confirmed by session-1. |
| **Spruce skeleton** | Self-enroll in 14-day trial. Implement real `SpruceClient` (POST/PATCH/DELETE contact, POST conversationItem, list contacts). Wire `SpruceAdapter` (replacing fake). Wire **mounted** `spruce.webhook.router.ts` with HMAC-SHA256 signature verification and `WebhookDelivery` idempotency. | Spruce API is fully documented and public. No client dependency. |
| **Three-thread model** | Add `Conversation.clinicianRole`; allow one open conversation per (patient, role). Reroute the existing send path through Spruce. | Session-1 confirmed. |
| **Membership state machine** | Add `Membership` model (status: prospect/screened/invited/active/grace/lapsed/offboarded), `Renewal`, `CancellationRequest`. Backend route-guards: `requireMembershipActive()` for scheduling + messaging endpoints. | Session-1 confirmed. |
| **Manual screening admin tool** | Simple `/admin/prospects` page (web): list landing-page submissions, approve/reject; on approve → trigger Athena create + Spruce contact create + two invite emails. | Session-1 confirmed; can run against the Athena fake until creds land. |
| **HealthKit / Google Fit** | iOS: react-native-health permission + sample stream. Android: react-native-health-connect. Persist to backend as `WearableSample` (model exists). | Confirmed Phase 1 by session-1. |
| **Mobile auth hardening** | Move tokens to Keychain / encrypted MMKV; add Face ID / Touch ID re-auth on resume after timeout; implement password reset (placeholder screens replaced). | Confirmed by session-1 NFR. |
| **Push notifications** | Add APNs + FCM (Firebase or direct). Register on login. Deliver from a single backend `NotificationsService` (model + endpoint). Used for: appointment reminders, message arrived, results available, BP reading needed. | Confirmed by session-1. |
| **Care plan + pathway model expansion** | Add `Pathway`, `PathwayActivation`, `PathwayContent` (markdown + media). Hook pathway activation to `CarePlanIntervention` rows by category. | Confirmed by session-1. |

### Blocked until next sessions / external dependencies

| Stream | Blocked on |
|---|---|
| Real Athena patient/observation/order/result API | Athena dev creds (Sarah confirmed early next week) |
| Real Hint payment status | Athena's Hint integration; will pull from Athena |
| Omron Bluetooth integration | Hardware SDK choice (Omron Connect SDK vs direct BLE vs via HealthKit bridge) |
| AI brief, suggestion engine, health score algorithm | **Wednesday's algorithm session** + a follow-up next-week session on rules/cadences |
| Provider-portal flows (panel, queue, escalation, coverage) | **Today/tomorrow's session** (provider + care coach workflow) |
| Renewal reminder cadence | Sarah finalizing |
| Cancellation refund policy | Sarah finalizing |
| Lab-order acknowledgment overdue thresholds | Care-team SLA |
| Offboarding workflow details | Sarah finalizing |
| Care-coach work hours + SLA numbers | Sarah finalizing |
| AI chatbot scope (deferred to Post-Launch per session-1) | Not Phase 1 |
| Care-coach video (Spruce vs. Athena) | Sarah's evaluation of Spruce trial |
| Lucid chart re-export (PDF / JSON / readable PNG) | Sarah re-export — see §1 |

---

## 8. What to ask the client — categorized by session

### Today's session (Provider + Care Coach workflow)

**Care Coach (Care Concierge) workflow specifics:**
1. **Working hours**: exact local-time window? Multi-timezone? Holidays?
2. **SLA exact numbers**: in-hours response target (Sanjeev suggested 2h), after-hours (12h)? Confirm or override.
3. **Coverage mode**: how is it requested/granted (admin-only, peer-requestable, time-bounded)? Audit trail expected?
4. **Daily queue ordering rules**: who/what comes first — overdue tasks, escalations, then by appointment proximity? Or by manual priority?
5. **Bulk actions** the care coach needs (mark-as-handled, reassign to another coach, snooze)? **Specifically which actions?**
6. **Member panel size**: target patients per coach (PRD2 says ~100); soft cap or hard cap?
7. **Care plan change proposal flow**: care coach drafts → MD reviews — what does the **MD review queue** look like? SLA on MD turnaround?
8. **Care coach in Athena vs in our portal**: are they ever IN Athena directly, or do they only ever work in our portal? (Eric asked about deep-linking; clarify.)
9. **Care coach access to clinical notes** from NP/MD visits (read-only? full?)?
10. **Internal notes / annotations**: where do care-coach private notes live? Visible to NP/MD?

**Provider (NP/MD) workflow specifics:**
11. **Panel visibility rule**: NP only their panel; MD only their panel; admin all. **What if NP and MD share patients?** (Likely yes — same patient has both an NP and an MD.)
12. **MD review queue**: composition (pending care plans? pending care-plan amendments? abnormal lab results? escalations?)
13. **Care plan creation UI**: how detailed should the canvas be? Is the MD building "phases + interventions" (matches code model), or is the abstraction different?
14. **AI brief format**: what does the MD actually want to see — a 1-pager, a series of cards, a structured form with check-boxes per recommendation? **This shapes the entire algorithm UX.**
15. **Rejection reason taxonomy**: free-text only, or a fixed picklist + free-text? (Affects retraining loop quality.)
16. **Clinical notes**: does Athena handle these natively (likely yes — Athena is the EHR system of record)? Are we *displaying* Athena notes in our portal, or *creating* our own that we sync into Athena? PRD3 §5.3 says we create them; session-1 implies Athena handles documentation.
17. **Order placement**: when MD orders labs, is that purely an Athena workflow embedded in our portal, or do we have a wrapper UI?
18. **Telehealth join**: do NP/MD launch the visit from our provider portal or from Athena directly?
19. **Escalation matrix**: care coach → NP → MD? Or care coach → MD directly for clinical? What triggers escalation (severity? SLA breach? specific rule outputs)?
20. **Coverage during PTO**: who is the default backup for each role?

**Cross-cutting (today):**
21. **Patient vs Member terminology** in UI (Sarah noted she calls them "members").
22. **Care Coach vs Care Champion** — settle name once and for all.
23. **Sarah / admin role**: distinct from MD? Does admin have edit rights into any record, or read-only + workflow-management?
24. **Audit log retention**: 7 years to match data retention? Or shorter?
25. **Care plan versioning**: when MD modifies a plan, is the prior version archived (versioned, viewable) or replaced?

### Tomorrow's session (continuing or new — flag if it's actually Wednesday's algorithm session)

**Algorithm & data (Wednesday per session-1, but useful to start gathering today):**
26. **Data sources for AI brief**: HealthKit metrics list (which ones exactly — sleep duration, sleep stages, HRV, RHR, steps, active calories, exercise minutes, …?); clinical (which LOINCs); behavioral (which check-in fields).
27. **Time window**: confirm 2-3 weeks; is 3 weeks always the minimum, or do we run with whatever we have?
28. **Brief structure**: cards / sections (e.g., "Lifestyle baseline", "Risk indicators", "Suggested interventions")? Multi-page?
29. **Suggestion engine rules**: is the catalog of conditions+interventions fixed up-front, or does the team plan to add over time?
30. **Health score algorithm**: weighting (adherence X%, biometrics Y%, engagement Z%, outcomes W%)? Range 0–100? How does it move?
31. **Pathway content authoring**: who writes pathway content (educational copy, reminder text)? Where is it stored (DB? CMS?)? Versioning?
32. **Reminder cadences**: per-pathway (e.g., post-meal walk reminder time = patient-configurable?) Or per-care-plan-template default?
33. **Alert thresholds**: who sets them — global default vs per-care-plan override vs per-patient override?
34. **Renewal reminder cadence**: e.g., 60d, 30d, 14d, 7d, 1d, day-of?
35. **Lab-order acknowledgment overdue threshold**: how many days before care coach is flagged?
36. **Offline behavior**: what features still work offline (read-only of cached state, check-in compose with queue)? What blocks until reconnect?

### Outside the sessions — to follow up with Sarah / leadership

37. **Lucid charts**: re-export as PDF or JSON with text preserved (see §1 above). Without this we're working from transcript only — fine for today/tomorrow because Sarah will walk through verbally, but we need it for engineering reference.
38. **Athena BAA + dev kickoff**: Sarah's onboarding Wed/Thu; technical kickoff call scheduling (Sarah committed); team needs **Athena sandbox tenant + API credentials**.
39. **Spruce account**: separately, confirm whether Sanjeev / Eric should procure the production Spruce Communicator subscription, or whether Sarah does and shares credentials.
40. **Hint integration**: do we need direct Hint API access ever, or only Athena's view of payment status? (Probably only Athena.)
41. **Omron device choice**: confirm specific model(s); confirm SDK (Omron Connect SDK is the most likely path; alternative is reading from HealthKit/Google Fit if Omron writes there).
42. **Email infrastructure**: SendGrid? SES? Postmark? Needed for the app-invite + non-PHI "results available" emails.
43. **Push notification keys**: APNs cert / FCM key handed to engineering.
44. **Domain names**: prod URL for app deep-links + Spruce webhook endpoint must be HTTPS (Spruce requires HTTPS); is `centeredhealth.com` (or similar) registered and DNS-controlled?
45. **App store accounts**: Apple Developer + Google Play registered? Under what entity?
46. **Membership agreement final text**: legal review status; refund clause; CA-specific cancellation language. Needed for the Athena consent docs.
47. **Versioned consent documents**: which versions exist; how Athena stores them; how we display "current version" to the patient (MA-004).
48. **PRD metadata sign-off**: every PRD shows `v0.1 / MM/DD/YYYY / Draft|Final`. Are these final? Who is the document owner?
49. **Branding & nomenclature pass**: settle "care coach" vs "care champion"; "member" vs "patient"; "care plan" vs "treatment plan"; "pathway" vs "module"; "health score" final name; "non-traditional health record" → final term (Eric flagged this in the call).
50. **Pilot / launch cohort size**: 10 members? 50? — affects what we can defer to manual ops.

---

## 9. Are the docs sufficient to start? (revised answer with sessions + Spruce factored in)

**Sufficient to start the foundation, yes.** With (a) the PRDs (architectural shape), (b) session-1 transcript (concrete vendor + workflow decisions), (c) Spruce API docs (the messaging integration in full), and (d) the existing code skeleton, we can begin **Sprint 0** today on:

- Naming/role corrections
- Removing the demo-mock fallback
- Spruce skeleton (client + adapter + webhook + idempotency)
- Membership state machine + manual screening admin tool
- HealthKit / Google Fit on mobile
- Auth hardening (MFA, biometric, secure storage)
- Push notifications wiring
- CI/CD + secrets hygiene

**Insufficient to fully implement, no.** We are missing — and the next sessions / Sarah's follow-ups should close — every item in §8. In particular: provider portal UX detail, AI brief structure, health-score formula, pathway content + cadences, renewal/lapse/offboarding specifics, MFA exact policy, offline behavior, and the membership-agreement legal text. **Without those, we will continue building scaffolding; we cannot finish features.**

**Risks if we wait for full clarity instead of starting Sprint 0:**
- Athena onboarding + dev creds is 5–10 working days, which is exactly the window where we should be writing the Athena adapter scaffold against the OpenAPI/HL7-FHIR specs.
- The September 2 target is **15 weeks away** as of today; every week not spent on the foundation increases UAT risk.
- The current `demoResponse` fallback **must** be removed before any UAT — if a stakeholder demo passes against fake data, the project is in immediate trust trouble. That cleanup costs hours; deferring it costs trust.

---

## 10. The single most important thing to walk into today's session knowing

**The care plan lives in OUR system, not Athena.** Athena owns demographics, consents, payments (via Hint), appointments, labs, imaging, visit summaries, and clinical notes. We own the care plan, the pathways, the AI brief, the health score, the to-dos, the patient engagement layer, and the messaging metadata mirror (with Spruce as transport). Knowing this division of ownership cleanly unblocks every other architectural question — including who builds the MD's care-plan UI (us, in the provider portal), who tracks adherence (us, off Athena + HealthKit + Omron + check-ins), and who's responsible for the "single source of truth" question (Athena for clinical record-of-record, us for care plan + behavioral + engagement).

— End of document.

---

**Sources:**
- [Spruce API Overview](https://developer.sprucehealth.com/docs/overview)
- [Spruce Webhooks Overview](https://developer.sprucehealth.com/docs/webhooks-overview)
- [Spruce Integration Guide](https://developer.sprucehealth.com/docs/integration-guide)
- `CFW/PRD Overview.docx` + PRD 1–10 (`/Users/adithya.p/Adithya-M1MAX-Data/Jaya-Adithya/Docs/CFW/`)
- `CFW/lucid-charts/` (6 SVG flows — text not extractable in current export)
- `session-discussions/trascrib-session1.txt` (full transcript)
- `session-discussions/Centered Health for Women_P2- Working Session 1 - 2026-05-11 18_33(GMT+5_30).md` (summary)
- `chw-backend/`, `chw-web-app/`, `chw-mobile-app/`
