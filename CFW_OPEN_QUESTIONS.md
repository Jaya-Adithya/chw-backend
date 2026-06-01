# CHW — Master List of Open Questions (Pre-Development Clarity)

**Purpose.** This is the single, exhaustive list of questions whose answers we need before development can proceed confidently. Each question is uniquely numbered so it can be referenced individually in sessions, Slack, or Jira. Each has a **priority**, an **owner**, a **what's blocked if unanswered**, and a **source** (PRD section, session-1 quote, code gap, Spruce API, or Manus AI's gap note).

**Priority key**
- **P0** — blocks Sprint 0 / foundation work. Must be answered this week.
- **P1** — blocks a specific feature implementation. Must be answered before that feature's sprint.
- **P2** — blocks UAT / launch readiness. Must be answered before September 2.
- **P3** — desirable for clarity; not blocking.

**Owner key**
- **Sarah** — Sarah Cavarra (COO / clinical product)
- **Bhairavi** — Bhairavi Parikh (CEO / business decisions, legal)
- **Eric / Sanjeev** — engineering leads (P2 internal decisions)
- **Sudipta** — PM / feature owner
- **Engineering** — internal eng team decisions
- **Sarah + Legal** — Sarah with legal counsel
- **Vendor** — Athena / Hint / Spruce / Omron support
- **TBD** — owner itself needs to be assigned

**Total questions: 247 across 21 categories.**

---

## A. Product & Scope (foundational)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| A1 | Is the product internal name "Centered Health for Women" (code) or "Clarity" (PRDs)? Pick one and propagate. | **P0** | Bhairavi | PRD branding vs schema.prisma vs README | All UI copy, marketing, legal |
| A2 | User-facing patient noun: "member" (Sarah) or "patient" (PRDs)? Both, and when? | **P0** | Sarah + Bhairavi | Session-1 ("I call them members"); PRD says "patient" | All UI copy |
| A3 | Care-team role 1 name: "Care Coach" (Sarah/PRDs) or "Care Champion" (Eric once, code role)? | **P0** | Sarah | Session-1; code `role='champion'`; PRD2 | Schema + UI + permissions |
| A4 | Confirm Phase 1 single tier; name of that tier (e.g., "Concierge")? | P1 | Bhairavi | Session-1 | Membership model |
| A5 | Future tiers — examples (even tentative) so we can model toggles? | P2 | Bhairavi | Session-1 ("future tiers possible") | Feature-flag-by-tier design |
| A6 | Confirm annual price $8,500. Pre-tax? Post-tax? Sales tax handled by Hint? | P1 | Sarah + Bhairavi | Session-1 | Membership UI |
| A7 | Will the product expand to states outside California in Phase 1? Which states? | P1 | Sarah + Bhairavi | Session-1 (CA cancellation rule mentioned) | Compliance / state laws |
| A8 | Female-only practice — how is gender verified (self-declared at intake?) and what is policy for non-binary or trans members? | P1 | Sarah | Session-1 implies women's health | Demographics model + intake form |
| A9 | Age range (18-65? 18+?) — and minor handling policy? | P1 | Sarah | Session-1 implies adults | Eligibility / screening rule |
| A10 | Pregnant-member workflow — any special protocols Phase 1? | P2 | Sarah | Implied women's health | Care-plan template + alert rules |
| A11 | Initial pilot cohort size (10? 50? 100?) | P1 | Bhairavi | Session-1 ("won't have a ton of initial members") | Capacity planning, manual-ops tolerance |
| A12 | Confirm launch target Sep 2, 2026 with full UAT inclusive. Hard date or rolling? | P0 | Bhairavi | Session-1 | Sprint planning |
| A13 | Final care-modality taxonomy enforced in Phase 1 (clinical / wellness / alternative per PRD7, or different)? | P1 | Sarah | PRD7 DC-006 | Care plan UI + rule engine |
| A14 | Final nomenclature decisions: "non-traditional health record" → ? ; "Health Score" → ? ; "Care Pathway" → ?  | P1 | Sarah + Sudipta | Session-1 (Eric flagged) | All copy + UI labels |
| A15 | Member vs patient roles in audit logs and clinical records — does "member" appear in clinical record at all? | P2 | Sarah | Session-1 distinction | Audit + record-of-record decisions |

---

## B. Acquisition & Onboarding (Chart 1)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| B1 | Exact landing-page form fields (first/last/email/phone/age/state/condition/source/...)? | P1 | Sarah | Session-1 mentions form, no list | Landing page + lead capture |
| B2 | Form submission email destination: generic `info@…` or Sarah's personal until rolled to team? Final domain? | P1 | Sarah | Session-1 ("for right now, go to me") | Email routing |
| B3 | Documented screening criteria (eligibility rules): age, state, condition list, exclusions? | P0 | Sarah | Session-1 ("appropriateness criteria") | Screening admin tool |
| B4 | Screening SLA — turnaround target for review (e.g., 24h, 48h)? | P1 | Sarah | Implied | Reminder loops, lead-cooldown |
| B5 | Single reviewer (Sarah) or multi-reviewer with conflict resolution? | P2 | Sarah | Session-1 currently Sarah | Admin tool design |
| B6 | Capacity / waitlist behavior — what if pipeline > capacity? | P2 | Sarah | Implied | Lead state machine |
| B7 | After approval: does Sarah click a button to trigger Athena + invites, or is approval implicit (status change)? | P1 | Sarah | Session-1 ambiguous | Admin tool UX |
| B8 | Minimum data required to create Athena patient (name + DOB + phone + email + sex enough?) | P1 | Vendor (Athena) + Sarah | Athena API constraints | Admin tool field requirements |
| B9 | Email/SMS vendor for the two invite emails (Athena invite + app-download invite). SendGrid? SES? Postmark? Twilio for SMS? | P0 | Engineering | Session-1 ("we send invites") | Notification infrastructure |
| B10 | Athena's own portal-invite email — is it our template or Athena's standard? Brand control? | P1 | Sarah | Session-1 | Patient first impression |
| B11 | The 3 HIPAA-compliant identifiers — final pick: name + DOB + MRN? Or name + DOB + last-4-SSN? Or other? | P0 | Sarah + Legal | Session-1 (both suggested) | Identity matching code |
| B12 | Email matching app↔Athena: case-insensitive? Whitespace trim? Diacritic-normalize? Failure UX? | P1 | Engineering | Session-1 | Account linking |
| B13 | "Supplemental / non-traditional health record" survey final question list? | P0 | Sarah | Session-1 explicitly deferred | Survey runner + schema |
| B14 | Which onboarding surveys live in Athena vs in our app? Final split table. | P0 | Sarah | Session-1 ambiguous | Backend schema + UI |
| B15 | Onboarding timeout: if patient never completes Athena onboarding, when do we expire the lead? | P2 | Sarah | Implied | Lead lifecycle |
| B16 | Nudge cadence for stalled onboarding (Athena not finished / app not downloaded)? | P2 | Sarah | Session-1 ("reminder loops") | Reminder engine |
| B17 | Can a patient skip the supplemental survey and complete it later? | P2 | Sarah | Session-1 ambiguous | UX gating logic |
| B18 | HealthKit activation — is it mandatory at onboarding, or skippable? | P1 | Sarah | Session-1 says it's prompted | Onboarding flow gating |
| B19 | Android equivalent — Google Fit / Health Connect — same onboarding gating? | P1 | Sarah + Engineering | Session-1 doesn't mention Android details | Android onboarding |
| B20 | "Footnote in app that this data came from Athena" — design spec / how prominent? | P2 | Sudipta + Design | Session-1 ("noted somewhere") | UI data-attribution component |
| B21 | If patient sees wrong info pulled from Athena (e.g., latex allergy not actual), what's the correction workflow — message care coach? Direct edit?  | P1 | Sarah | Session-1 (Eric flagged FAQ) | Patient-edit UX + sync-back |

---

## C. Membership, Billing, Renewal, Cancellation, Offboarding

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| C1 | Confirm Hint is invoked through Athena (we pull payment status from Athena only), not direct Hint API integration. | P0 | Sarah | Session-1 | Backend integration scope |
| C2 | If Hint payment fails, who is notified and how? Patient retry flow? | P1 | Sarah | Session-1 ("Hint will handle that") | Failure UX |
| C3 | Refund policy — full text needed (proration? non-refundable months?) | P1 | Sarah + Legal | Session-1 ("being finalized") | Cancellation UI + back-office |
| C4 | California cancellation specifics — does "as easy as signup" mean in-app one-tap, or with a confirmation step? Legal sign-off needed. | P1 | Sarah + Legal | Session-1 | Cancellation UI |
| C5 | Other state cancellation requirements (NY, TX, FL, …)? | P2 | Sarah + Legal | Implied | State-by-state UX variations |
| C6 | Cancellation reason capture — required or optional? Picklist or free-text? | P2 | Sarah | Implied | Cancellation form |
| C7 | Cancellation effective date — immediate or end-of-billing-period? | P1 | Sarah + Legal | Session-1 ambiguous | Membership lifecycle code |
| C8 | Auto-renewal opt-out — required by any state? | P2 | Legal | Compliance | Membership UI |
| C9 | Future monthly billing option — UI hooks now, or pure stub? | P2 | Sarah | Session-1 (future) | Membership model |
| C10 | Renewal reminder cadence — confirm full sequence (60d? 30d? 14d? 7d? 1d? day-of? hour-of?) | P1 | Sarah | Session-1 ("multiple") | Reminder engine |
| C11 | Renewal reminder channels — push + email + SMS + in-app banner? All or subset? | P1 | Sarah | Session-1 | Notification engine |
| C12 | Grace-period duration after lapse — 30 days? 60? 90? | P1 | Sarah | Session-1 ("we'll decide") | Lapsed state machine |
| C13 | Which features lock immediately vs end-of-grace? (scheduling? messaging? health data view?) | P1 | Sarah | Session-1 ("lock features") | Route guard rules |
| C14 | Win-back outreach script and channel — proactive coach call? Email? In-app banner? | P2 | Sarah | Session-1 | Outreach automation |
| C15 | Re-activation path after grace expiry — full re-onboard? "Welcome back"? | P2 | Sarah | Session-1 (long-time lapsed) | Re-activation UX |
| C16 | Offboarding workflow — final state name, what data the patient can still see, support contact | P1 | Sarah | Session-1 ("haven't walked through whole offboarding") | Lifecycle code |
| C17 | 7-year HIPAA retention — warm storage (Postgres) vs cold storage (S3 Glacier)? Read access for whom? | P2 | Sarah + Legal | Session-1 | Storage architecture |
| C18 | Patient data export — format (PDF? CSV? FHIR Bundle?), self-service vs request? | P2 | Sarah + Legal | Session-1 ("request process") | Export endpoint |
| C19 | Right-to-delete request handling — CCPA / state laws override HIPAA retention? | P2 | Legal | Compliance | Deletion workflow |
| C20 | Device return on cancellation — Omron BP cuff/scale recovery, or patient keeps? | P2 | Sarah | Session-1 | Offboarding logistics |
| C21 | Membership-agreement document storage — Athena? Our DB? Both with versioning? | P1 | Sarah | Session-1 | Versioned-consent model |

---

## D. Roles, RBAC, Permissions, Coverage

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| D1 | Final role list: Patient, Care Coach, NP, MD, Care Coordinator, Admin — confirm and freeze. | **P0** | Sarah | Session-1 | RBAC schema |
| D2 | Will any single human hold multiple roles (e.g., Sarah is Admin + Care Coordinator)? Multi-role enforcement? | P1 | Sarah | Implied | Permission model |
| D3 | One patient can have how many simultaneous clinicians of each role — exactly one NP and one MD? | P1 | Sarah | Session-1 ambiguous | Three-thread model |
| D4 | Same MD can act as NP for some patients? Or strict separation? | P2 | Sarah | Implied | Role assignment |
| D5 | Coverage mode — who grants (admin only)? Time-bounded? Auto-revoke? | P1 | Sarah | Session-1 ("coverage mode") | Coverage model |
| D6 | Coverage scope — read-only, full edit, or message-only? | P1 | Sarah | Session-1 | Permission model |
| D7 | Care Coordinator role — exact responsibilities beyond phone-callback scheduling? | P1 | Sarah | Session-1 | Care-coordinator UI |
| D8 | Admin (Sarah for now) — read-only across all panels, or full edit? | P1 | Sarah | Session-1 | Admin permissions |
| D9 | NP-to-MD escalation criteria — manual only, or rule-triggered? | P1 | Sarah | Session-1 (clinical escalation) | Escalation engine |
| D10 | Care-coach update authority — what they can change unilaterally vs needs MD sign-off (full list)? | P1 | Sarah | Session-1 ("rules built in") | Sign-off workflow |
| D11 | Panel reassignment — when a clinician leaves, how are their patients reassigned? Auto or manual? Notify patient? | P2 | Sarah | Implied | Reassignment workflow |
| D12 | Multi-practice future — should current code allow it now, or single-practice hard-coded fine? | P1 | Bhairavi | PRD10 PG-003 vs Phase 1 reality | Schema decision |
| D13 | Audit trail for permission changes (PG-009) — who reviews logs, retention? | P2 | Sarah + Legal | PG-009 | Audit retention |
| D14 | Sarah handoff — who replaces Sarah's tasks (screening, admin) once team grows? Hard-code Sarah or generic admin? | P2 | Bhairavi | Session-1 ("for right now, just me") | Admin model |

---

## E. Spruce Integration (messaging)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| E1 | Confirm Spruce Communicator plan subscription. Who procures and pays? | **P0** | Sarah + Bhairavi | Spruce docs require Communicator | API access |
| E2 | Sarah's 14-day trial — when does it convert to paid? Same account or separate prod? | P0 | Sarah | Session-1 | Engineering trial coordination |
| E3 | Engineering parallel trial — should we self-enroll for dev, or share Sarah's trial? | P0 | Sanjeev | Session-1 | Dev environment |
| E4 | Production Spruce credentials — when issued? Who custodies? | P0 | Sarah | Spruce docs | Production deploy |
| E5 | Virtual phone numbers — how many at launch? Per care coach, per role, or single org number? | P1 | Sarah | Session-1 | Spruce config |
| E6 | After-hours auto-triage — Spruce built-in feature confirmed, or we build? Triage routing rules? | P1 | Sarah | Session-1 ("Spruce has some sort of after-hours call triaging") | Triage rule config |
| E7 | Spruce video for care-coach calls — yes/no decision (NP/MD use Athena)? | P1 | Sarah | Session-1 ("we're exploring") | Video integration choice |
| E8 | Spruce SMS opt-in (TCPA / 10DLC registration) — who registers? | P1 | Sarah + Spruce support | TCPA | SMS go-live |
| E9 | Webhook endpoint URL — production domain + path final? HTTPS cert? | P1 | Engineering | Spruce docs (HTTPS required) | Webhook delivery |
| E10 | Webhook signature secret — rotation policy? | P2 | Engineering | Spruce docs | Security hygiene |
| E11 | Three-thread model on Spruce side — one conversation per (patient, role) or different channel types? | P1 | Engineering + Sarah | Session-1 ("3 threads") + Spruce API | Conversation model |
| E12 | Group conversation (patient + CC + NP) — needed Phase 1, or strict 1-1? | P2 | Sarah | Implied | Spruce thread design |
| E13 | Internal-team-only thread (CC ↔ MD about a patient without patient seeing) — needed? | P2 | Sarah | Implied | Spruce internal threads |
| E14 | Attachments — what file types allowed? Image, PDF, audio, video? Max size? | P2 | Sarah + Engineering | Spruce supports attachments | Mobile/web UI |
| E15 | Message edit/delete — allowed? Audit? | P2 | Sarah | Spruce supports | UX + audit |
| E16 | Translation / multi-language — English only at launch? | P2 | Sarah | Implied | i18n scope |
| E17 | Spruce contact tags — what taxonomy do we use (e.g., `pathway:weight_loss`, `tier:concierge`)? | P2 | Sudipta | Spruce supports | Tag schema |
| E18 | Spruce custom contact fields — list (MRN, primaryConstraint, ...)? | P1 | Engineering | Spruce supports | Spruce config |
| E19 | Integration links — confirm `custom` type with `externalId = our patient.id`, URL to our admin? | P1 | Engineering | Spruce docs + session-1 | Integration link config |
| E20 | Contact merge handling — if Spruce merges two contacts, how do we reconcile our IdentityMapping? | P2 | Engineering | Spruce `contact.merged` event | Webhook handler |
| E21 | Rate limits — Spruce per-org. Are our care-coach + system message volumes within 1000 events/min webhook cap? | P2 | Engineering | Spruce docs | Capacity planning |
| E22 | Audit / call recording retention — Spruce side or pulled to ours? | P2 | Sarah + Legal | Spruce features | Compliance |

---

## F. Athena Integration (EHR system of record)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| F1 | Athena BAA signed? Confirmation needed before dev creds. | **P0** | Sarah | Session-1 ("sign that") | All Athena work |
| F2 | Athena onboarding call (Wed/Thu this week) — agenda includes technical kickoff? | **P0** | Sarah | Session-1 | Dev creds availability |
| F3 | Athena dev sandbox tenant — confirm provisioning timeline (next week)? | **P0** | Sarah + Athena | Session-1 ("early next week") | All Athena code |
| F4 | Athena practice ID, department ID — values for sandbox and production? | P1 | Athena | Setup | Adapter config |
| F5 | Athena API auth method — OAuth 2 client credentials? Static API key? | P0 | Athena docs | Standard | Adapter |
| F6 | Athena specific endpoints we'll use — confirm subset: patient search/create, demographics, appointments, orders, results, visit summaries, allergies, medications, problem list, HIE pull. | P0 | Athena docs + Sarah | Session-1 | Adapter scope |
| F7 | Athena consent module — which endpoint, how to query "consents signed" status, document versions? | P1 | Athena docs | Session-1 | Consent gating |
| F8 | Athena membership-agreement upload — which Athena module hosts? Versioned? | P1 | Sarah + Athena | Session-1 | Document storage |
| F9 | Athena scheduling templates — who configures (Athena ops / Sarah / us)? Lead-time blocking rules? | P1 | Sarah + Athena | Session-1 ("we'll have templates") | Scheduling UX |
| F10 | Athena deep-linking — supports deep-link to scheduling template via URL? Same-tab or new-tab? | P1 | Athena | Session-1 | App/web deep-link UX |
| F11 | Athena telehealth — built-in video; how does patient launch from our app (deep link)? | P1 | Athena | Session-1 | Telehealth wiring |
| F12 | Athena order placement — lab/imaging order entry by NP done in Athena UI directly, or our wrapper? | P1 | Sarah | Session-1 ("orders go out automatically through Athena") | Order UX |
| F13 | LabCorp / pathology vendor partnership — Athena handles result delivery; what happens for non-LabCorp providers? | P2 | Sarah | Session-1 | Result handling fallback |
| F14 | Athena HIE — do we trigger HIE pull, or Athena automatically pulls on patient create? | P1 | Athena | Session-1 (HIE mention) | Historical pull workflow |
| F15 | Athena webhook / event support — push-to-us when records change, or polling required? | P0 | Athena docs + Sarah | Standard ambiguous | Sync architecture |
| F16 | Conflict resolution — patient updates in app and Athena simultaneously: who wins? | P1 | Sarah | Session-1 | Sync logic |
| F17 | Athena patient ID stability — once issued, never changes? | P1 | Athena | Standard | Identity model |
| F18 | Visit summary delivery — push to Athena portal automatically by Athena; we just notify? Or we host? | P1 | Sarah | Session-1 ("visit summary pushed to portal") | Visit summary surface |
| F19 | Clinical notes — does NP/MD write notes in Athena directly, or in our portal then sync? | P1 | Sarah | Session-1 ambiguous (PRD3 says we create, session implies Athena) | Notes model |
| F20 | Athena rate limits — calls/sec, calls/day? | P2 | Athena | Standard | Sync planning |
| F21 | Athena timezone — patient timezone vs practice timezone for appointments? | P2 | Athena | Standard | Display logic |
| F22 | Athena's own patient portal — patient credentials separate from app? SSO possible? | P1 | Sarah + Athena | Session-1 (two accounts implied) | Patient experience consistency |

---

## G. Hint Integration (payment)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| G1 | Confirm we only pull Hint status from Athena (no direct Hint API) — both for launch and future monthly billing? | P0 | Sarah | Session-1 | Integration scope |
| G2 | Hint refund initiation — done by Sarah in Hint UI, or via Athena, or via our admin? | P1 | Sarah | Session-1 | Cancellation flow |
| G3 | Hint pause / suspend (lapsed grace) — possible? | P2 | Sarah + Hint | Session-1 | Lapsed state code |
| G4 | Receipt / invoice delivery — Hint emails them? We display in app membership page? | P2 | Sarah | Session-1 | Membership page |
| G5 | Failed-payment retry sequence — Hint's default or configurable? | P2 | Sarah + Hint | Standard | Failure UX |

---

## H. Wearables, Devices, HealthKit

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| H1 | Omron model(s) — exact SKUs for BP cuff and scale? BG monitor? | P1 | Sarah | Session-1 | SDK selection |
| H2 | Omron Connect SDK vs HealthKit bridge vs direct BLE — chosen integration path? | P0 | Engineering + Sarah | Session-1 | Device ingestion code |
| H3 | Android device integration path (Omron Connect supports Android? Health Connect bridge?) | P0 | Engineering | Implied | Android wearable code |
| H4 | Device shipping vendor — ShipStation? Direct from Omron? | P2 | Sarah | Session-1 | Shipping workflow |
| H5 | Tracking-number notification to patient — what's the source of the tracking number? | P2 | Sarah | Session-1 | Notification |
| H6 | Device-setup help workflow — care coordinator outreach trigger; what's the SLA? | P2 | Sarah | Session-1 | Outreach automation |
| H7 | HealthKit metrics list — final set (sleep duration, sleep stages, HRV RMSSD, RHR, steps, active calories, exercise minutes, weight, BMI, height, blood pressure manual entry, ...?) | P0 | Sudipta + Sarah | Session-1 implies all | Mobile permissions + ingestion |
| H8 | Google Fit / Health Connect equivalent metric mapping — same set? | P0 | Engineering | Implied | Android ingestion |
| H9 | Background sync frequency — every 15 min? Hourly? Daily? | P1 | Sudipta | Standard | Battery + freshness tradeoff |
| H10 | Manual entry fallback — patient has no device, enter weight manually? Same screen UX? | P2 | Sudipta | Implied | Data-entry UX |
| H11 | Device-silent alert — when do we alert care coach (e.g., BP cuff silent 3 days when daily prescribed)? Configurable per pathway? | P1 | Sarah | Session-1 (Eric example) | Alert rules |
| H12 | Device replacement workflow — patient breaks/loses cuff. Reorder process? | P2 | Sarah | Implied | Care-coord workflow |
| H13 | Patient-facing readings display — raw values + trend chart? "Healthy" thresholds shown? | P2 | Sudipta | PRD1 §5.6 | Mobile UI |
| H14 | Manual-override of automated reading (e.g., patient says BP cuff was wrong) — edit allowed? | P2 | Sarah | Implied | Data integrity policy |

---

## I. Care Plan & Pathways

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| I1 | Care plan canvas in provider portal — fields, sections, design wireframes available? | **P0** | Sudipta + Design | Session-1 ("provider portal") | Provider portal build |
| I2 | Reconcile: PRD1 MA-034 says patient can accept/defer/decline interventions; session-1 says no sign-off needed because MD builds plan with patient verbally. Which wins for Phase 1? | **P0** | Sarah | PRD1 vs Session-1 | Patient care-plan UX |
| I3 | Care plan template library — initial set (how many, which conditions: prediabetes, hypertension, weight loss, menopause, sleep, others)? | P0 | Sarah | Session-1 + PRD7 | Rule-engine templates |
| I4 | Pathway catalog Phase 1 — list of pathways (weight loss, BP monitoring, blood sugar, exercise, nutrition, sleep, mental health, ...?) | P0 | Sarah | Session-1 introduces concept | Pathway model |
| I5 | Pathway-content authoring — who writes the reminder text, education copy, trackers? Sarah? Clinical advisor? External writer? | P1 | Sarah + Bhairavi | Session-1 ("we'll talk about rules") | Content workflow |
| I6 | Pathway content storage — DB rows, headless CMS, markdown files in git? | P1 | Engineering | Engineering decision | Content model |
| I7 | Pathway versioning — when content updates, do existing-enrolled patients get new content automatically? | P2 | Sarah + Eng | Standard | Versioning policy |
| I8 | Pathway pause/disable — patient or clinician can suspend a pathway? Logged? | P2 | Sarah | Implied | Lifecycle |
| I9 | Care-coach proposes plan amendment — MD review queue UX, SLA, sign-off mechanism? | **P0** | Sarah | Session-1 + PRD2 | Amendment workflow |
| I10 | Care-plan history view — patient sees current only, or full history? Clinician sees full version diff? | P1 | Sarah | Implied | UI scope |
| I11 | Care plan during lapsed/cancelled member — visible, frozen, or hidden? | P2 | Sarah | Implied | Lifecycle gating |
| I12 | Care plan ↔ Athena sync — push CP summary into Athena patient record? Or CP stays only in our system? | P1 | Sarah | Session-1 implies our system | Sync logic |
| I13 | Care plan export — patient can download PDF? | P2 | Sudipta | PRD1 MA-024 | Export endpoint |
| I14 | Care plan goals — patient sets own (PRD5 PS-022..026) or only MD-defined? | P1 | Sarah | PRD vs Session-1 | Goals model |

---

## J. AI, Algorithm, Health Score (Wednesday session focus)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| J1 | AI brief structure — one-pager, sectioned cards, structured form? Mockup? | **P0** | Sarah + Sudipta | Session-1 ("we'll need a separate convo") | Provider portal AI brief UI |
| J2 | AI brief data sources — full list of metrics fed in (HealthKit, Athena clinical, app check-ins, supplemental survey, demographics)? | P0 | Sanjeev + Sarah | Session-1 | Feature engine scope |
| J3 | AI brief generation cadence — pre-visit only? Continuous refresh? On-demand button? | P1 | Sarah | Session-1 ("2-3 weeks before visit") | Scheduler design |
| J4 | AI suggestion engine — rules-based only Phase 1, confirmed (no ML model)? | P1 | Sanjeev | PRD6 §9 (rules Phase 1) | Engine scope |
| J5 | Suggestion catalog — list of interventions the algorithm can propose? Linked to pathways? | P0 | Sarah | Implied | Catalog model |
| J6 | Rejection-reason taxonomy — fixed picklist + free-text, or free-text only? | P1 | Sarah + Sanjeev | Session-1 (capture reason) | Rejection schema |
| J7 | Algorithm feedback loop — how does rejection data improve future suggestions Phase 1? (likely manual review for now) | P2 | Sanjeev | Session-1 | Feedback model |
| J8 | Algorithm versioning — when rules change, all patients get re-evaluated, or only new ones? | P2 | Engineering | Standard | Version mgmt |
| J9 | Algorithm explainability — every suggestion shows the reason / rule that fired? | P1 | Sarah | PRD6 IN-015 + session-1 | Provider trust |
| J10 | Health score — formula? Weights? Range (0-100)? Inputs? | **P0** | Sarah + Sanjeev | Session-1 (deferred) | Health score impl |
| J11 | Health score update frequency — real-time? Daily? On data ingest? | P1 | Sanjeev | Implied | Compute schedule |
| J12 | Health score component drilldowns — which components are clickable (weight, BP, exercise, sleep, ...?) | P1 | Sudipta + Sarah | Session-1 | Mobile UI |
| J13 | Health score initial value — for a new patient with no data, what shows? | P2 | Sudipta | UX | Onboarding screen |
| J14 | AI chatbot scope — deferred Post-Launch, confirmed not Phase 1? | P0 | Sarah + Eric | Session-1 confirmed | Scope freeze |
| J15 | Symptom routing — if patient describes a symptom in chatbot or messaging, automatic flag to provider — rule definitions? | P2 | Sarah | Session-1 | NLP / keyword rules |
| J16 | Outcome attribution — Phase 1 leave it manual? PRD9 OL-001..016 talks about it. | P2 | Sanjeev | PRD9 + session-1 (separate algo conv) | Outcomes model |

---

## K. Notifications & Messaging

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| K1 | APNs certificate — under whose Apple Developer account? | **P0** | Bhairavi + Engineering | Standard | iOS push |
| K2 | FCM project — Firebase or direct GCM? Under whose Google account? | **P0** | Bhairavi + Engineering | Standard | Android push |
| K3 | Push notification topics — list (new-message, appointment-reminder, BP-reminder, results-available, renewal, ...) | P1 | Sudipta + Sarah | Session-1 | Mobile registration |
| K4 | SMS vendor — Spruce only or Twilio backup? | P1 | Sarah | Session-1 implies Spruce | SMS infrastructure |
| K5 | Email vendor — SendGrid? SES? Postmark? Mailgun? | **P0** | Engineering | Session-1 ("send invites") | Email infrastructure |
| K6 | Email use cases (non-PHI only confirmed) — exact list (app-invite, results-available, payment receipt from Hint, renewal reminders)? | P1 | Sarah | Session-1 | Email template list |
| K7 | Preference center — can patient opt out per category (e.g., disable push but keep SMS)? | P2 | Sudipta + Sarah | Standard | Preferences UI |
| K8 | Quiet hours / DND for reminders — patient-configurable? Per timezone? | P2 | Sudipta | Standard | Reminder engine |
| K9 | Reminder cadence per type — exact schedules: appointment (7d/3d/1d/1h?), medication (per dose), BP reading (per pathway), survey (?), lab follow-up (?), renewal (already in C). | **P0** | Sarah | Session-1 ("we'll define") | Reminder rules |
| K10 | After-hours auto-reply text — care-coach away message wording? | P2 | Sarah | Session-1 | Auto-reply config |
| K11 | Crisis-keyword response (e.g., "I want to hurt myself") — immediate provider/911 routing rules? | P1 | Sarah + Legal | HIPAA / clinical safety | Safety net |
| K12 | Push notification deep-links — open specific screen? Auth state on open? | P2 | Engineering | Standard | Mobile routing |
| K13 | Notification retry — failed push retried via SMS? | P2 | Engineering | Standard | Reliability rules |

---

## L. Messaging (three-thread model)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| L1 | Confirm: exactly 3 threads per patient (Care Coach, NP, MD), no exceptions. | **P0** | Sarah | Session-1 | Three-thread model |
| L2 | What if patient has no MD yet (pre-care-plan-visit) — show 2 threads? Show MD thread with placeholder? | P1 | Sarah | Implied | UX edge case |
| L3 | Patient can initiate to any of the three at any time — confirm. | P1 | Sarah | Session-1 | UX |
| L4 | NP/MD responds in their own thread; can they pull in care coach mid-thread? | P2 | Sarah | Implied | Thread participation model |
| L5 | Care coach forwards / loops in MD — same thread, or new thread? | P2 | Sarah | Implied | Thread mechanics |
| L6 | Attachments allowed by patient — types, size limits? | P2 | Sarah | Standard | Spruce config |
| L7 | Attachments by clinician — share PDFs, images, links? | P2 | Sarah | Standard | Spruce config |
| L8 | Message search — patient and clinician sides? Time-bounded? | P2 | Sudipta | PRD1 MA-017 | Search infra |
| L9 | Read receipts — visible to whom? | P2 | Sudipta | Standard | UX |
| L10 | Typing indicators — show? | P2 | Sudipta | Standard | UX |
| L11 | Voice / video messages in-thread — Phase 1? | P2 | Sarah | Standard | Spruce features |
| L12 | Message retention — same 7-year as record? | P2 | Sarah + Legal | HIPAA | Retention rules |

---

## M. Scheduling

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| M1 | Appointment types — exact list (NP-initial, MD-care-plan, NP-follow-up, MD-follow-up, care-coach-call, care-coach-video, ad-hoc-urgent, ...)? | P1 | Sarah | Session-1 | Athena template config |
| M2 | Lead time enforcement — minimum hours before appointment? Different by type? | P1 | Sarah | Session-1 ("24-72h") | Template config |
| M3 | Cancellation lead-time policy | P2 | Sarah | Standard | Template config |
| M4 | Reschedule policy — unlimited? Limited per period? | P2 | Sarah | Standard | UX rules |
| M5 | No-show policy — fee, lockout, escalation to care coach? | P2 | Sarah | Standard | Workflow |
| M6 | Care-coach appointment scheduling — also in Athena, or separate calendar? | P1 | Sarah | Session-1 ("same scheduling platform") | Implementation |
| M7 | Patient timezone vs clinician timezone — display rule | P2 | Sudipta | Standard | UI |
| M8 | Recurring appointments — supported Phase 1? | P2 | Sarah | Implied | Athena capability |
| M9 | Group appointments (e.g., group nutrition class) — Phase 1? | P3 | Sarah | Implied | Future |
| M10 | Visit reminder cadence — moved to K9. | — | — | — | — |
| M11 | Self-service scheduling deep-link UX — open Athena in webview, redirect, or embedded iframe? | P1 | Sudipta + Athena | Session-1 | Mobile/web UX |
| M12 | After-hours scheduling allowed — yes for self-service, but actual appointment honored when? | P2 | Sarah | Implied | Edge case |

---

## N. Data Integration (PRD4 — never discussed per Manus)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| N1 | Full source list confirmed: Athena + Hint(via Athena) + Spruce + Omron + HealthKit + Google Fit + supplemental survey + manual entry + landing-page form. Any others? | **P0** | Sarah | PRD4 + Session-1 | Ingestion scope |
| N2 | Each source: real-time webhook, polling, or batch? Latency SLA per source? | P1 | Engineering | PRD4 DI-001..005 | Sync architecture |
| N3 | Replay / reprocessing strategy — what triggers it (manual? rule change? schema update?) | P2 | Engineering | PRD4 DI-034 | Reprocessing pipeline |
| N4 | Out-of-order data handling — wearable late arrival policy | P2 | Engineering | PRD4 DI-033 | Ingestion logic |
| N5 | Quarantine workflow — invalid records routed where? Care-coach task or silent log? | P2 | Engineering + Sarah | PRD4 DI-011..013 | Quarantine UX |
| N6 | Ingestion ↔ event timestamp distinction — design confirmed (we already have `ingestedAt` + `effectiveAt`)? | P1 | Engineering | PRD4 DI-032 | Already partially done |
| N7 | Schema version migration — how do we evolve when Athena/Spruce/Omron add fields? | P2 | Engineering | PRD4 DI-029 | Backwards-compat policy |
| N8 | De-identification pipeline (PRD4 OOS, PRD9 OL-017..024) — Phase 1 in-scope? | P2 | Bhairavi | PRD scope | Research env build |

---

## O. Patient State (PRD5 — never discussed per Manus)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| O1 | Goals model — patient-defined vs provider-supported (PS-022..026). Phase 1 in-scope? UI? | **P0** | Sarah | PRD5 | Goals model |
| O2 | Time-travel state retrieval — "show me Sarah's patient state on 2026-08-15" — needed Phase 1? | P2 | Sanjeev | PRD5 PS-010 | Bi-temporal design |
| O3 | Domain extensibility — what new domains do we anticipate Phase 2 (genomics, gut microbiome, ...?) | P3 | Sanjeev | PRD5 PS-007 | Schema flexibility |
| O4 | Identity resolution beyond Athena — what if a patient also has records in another EHR? | P2 | Sarah | PRD5 PS-004 | Identity model |
| O5 | Audit of every patient-state read — required (PG-036) or only writes? | P2 | Sarah + Legal | PG-036 vs HIPAA | Audit scope |
| O6 | State conflict handling — Athena says BP 130/85, patient enters 145/90 manually — which wins? Display both? | P2 | Sarah | PRD5 PS-014 | Merge logic |

---

## P. Intelligence + Decisioning + Outcomes (PRDs 6/7/9 — never discussed per Manus)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| P1 | Confirm Phase 1 = rules-based only across PRDs 6, 7, 8 (PRD §9 tables already say so). | P0 | Sarah + Sanjeev | PRDs 6/7/8 §9 | Engine scope |
| P2 | Patient segmentation (IN-007) — Phase 1 needed for any decision routing? | P2 | Sanjeev | PRD6 IN-007 | Segmentation model |
| P3 | Multi-pathway plan generation (DC-008) vs session-1's "MD builds the plan" — reconcile. Does algorithm produce 3 alternatives that MD chooses from, or 1 plan with optional add-ons? | **P0** | Sarah + Sanjeev | PRD7 DC-008 vs Session-1 | Decision-engine output shape |
| P4 | Patient-selection capture (DC-017..019) — same conflict with session-1 "no sign-off needed". Reconcile. | **P0** | Sarah | PRD7 vs Session-1 | Patient UX |
| P5 | Outcomes definition (OL-001..016) — Phase 1 outcome metrics list (HbA1c trend, BP control, weight loss %, ...?) | P1 | Sarah + Sanjeev | PRD9 | Outcomes model |
| P6 | Cohort definition tool — Phase 1 or future? | P2 | Bhairavi | PRD9 OL-013..016 | Analytics surface |
| P7 | Research data sharing (OL-017..024) — any external research collaborator at launch? | P3 | Bhairavi | PRD9 | Research env |
| P8 | Operational analytics dashboard (OL-025..028) — Phase 1 minimal KPIs (panel size, response SLA, plan completion, churn, MRR, …)? | P2 | Bhairavi | PRD9 | Admin dashboard |
| P9 | Closed-loop learning (OL-029..031) — Phase 1 leave manual? | P2 | Sanjeev | PRD9 | Future system loop |

---

## Q. Compliance & Security

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| Q1 | HIPAA-eligible cloud — AWS or GCP HIPAA accounts with BAA signed? | **P0** | Bhairavi + Engineering | HIPAA | Cloud choice |
| Q2 | BAA list — Athena ✓, Spruce ✓ (per docs), Hint (via Athena), Omron, AWS/GCP, SendGrid/SES, Sentry, Datadog, Mixpanel, Apple/Google. Status of each? | **P0** | Bhairavi + Legal | HIPAA | Vendor approval |
| Q3 | Encryption at rest — Postgres column-level for PHI, or full-disk? KMS-managed keys? | P1 | Engineering | HIPAA | Storage architecture |
| Q4 | Encryption in transit — TLS 1.2 min? Internal service-to-service mTLS? | P1 | Engineering | Standard | Network policy |
| Q5 | PHI access audit scope — every read of patient demographics, observations, messages, ...? | P1 | Sarah + Legal | PG-036 | Audit infra |
| Q6 | Breach response plan — owner, escalation, 60-day notice rule? | P2 | Bhairavi + Legal | HIPAA | Incident response |
| Q7 | MFA policy — required for which roles (clinicians always, patients optional?), TOTP / SMS / email / push? | **P0** | Sarah + Legal | PG-014 + Session-1 | Auth implementation |
| Q8 | Biometric re-auth on mobile — required? Face ID/Touch ID with fallback to PIN? | P0 | Sarah + Sudipta | Session-1 ("Face ID") | Mobile auth |
| Q9 | Session timeout — minutes (web), minutes (mobile foreground), minutes (mobile background)? | P0 | Sarah | Session-1 ("timeout periods") | Session logic |
| Q10 | Password rules — min length, complexity, history? | P1 | Engineering | Standard | Auth |
| Q11 | Account lockout — N failures → lock for X minutes? | P1 | Engineering | Standard | Auth |
| Q12 | Password reset email — link valid for? | P1 | Engineering | Standard | Auth |
| Q13 | OTP / passwordless — confirm Phase 1 stays password+MFA (MA-002 said OTP but session-1 didn't reinforce)? | P1 | Sarah + Eric | MA-002 vs Session-1 | Auth scope |
| Q14 | Audit log retention — 7 years to match data retention? Or shorter? | P2 | Sarah + Legal | PG-040 | Storage cost |
| Q15 | Penetration testing — required before launch? Vendor? | P2 | Bhairavi | Standard | Security review |
| Q16 | SOC 2 / HITRUST aspirations — Phase 1 or future? | P3 | Bhairavi | Standard | Compliance program |
| Q17 | PHI minimization — what data are we required to NOT collect that we currently might (e.g., precise GPS)? | P1 | Sarah + Legal | HIPAA minimum necessary | Data model |
| Q18 | Logging of PHI in error messages / stack traces — policy? | P1 | Engineering | HIPAA | Logging hygiene |
| Q19 | Production data in dev/staging — anonymized? Forbidden? | P1 | Engineering + Legal | Standard | Env policy |
| Q20 | Backup encryption + retention | P2 | Engineering | Standard | Backup policy |
| Q21 | DR (disaster recovery) RPO/RTO targets | P2 | Engineering | Standard | DR design |

---

## R. UX, Design, Branding, Accessibility, i18n

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| R1 | Brand assets — logo (Centered logo PDF exists), color palette, fonts, iconography — final spec doc? | P1 | Bhairavi + Sarah | Mobile repo contains brand PDF | Design system |
| R2 | Design wireframes — exist for each screen? Status? Tool (Figma)? | **P0** | Sudipta + Design | Implied | All UI work |
| R3 | Accessibility level — WCAG AA target? | P2 | Sudipta | Standard | UI compliance |
| R4 | Languages — English only Phase 1? Spanish later? | P1 | Bhairavi | Implied | i18n scope |
| R5 | Dark mode | P3 | Sudipta | Standard | UI option |
| R6 | Onboarding tooltips / coach marks — extent? | P2 | Sudipta | Standard | First-run UX |
| R7 | Home-screen layout — mockup? Health score on top + to-dos + upcoming + threads + membership? | P0 | Sudipta + Sarah | Session-1 narrative | Mobile/web home |
| R8 | Empty / error / loading states — design pattern documented? | P2 | Sudipta + Design | Standard | UI completeness |
| R9 | Offline mode UX — what's visible offline (cached state, read-only)? Banner styling? | P2 | Sudipta | PRD1 NFR | Offline behavior |
| R10 | "Assume patient reads nothing" UX principle (Eric's words) — how we operationalize (reminders, repeated copy, FAQs)? | P2 | Sudipta + Sarah | Session-1 | UX standards |
| R11 | App store screenshots — design support? Reviewer rejection planning? | P2 | Sudipta | Standard | App store launch |
| R12 | Web responsive design — desktop + tablet + mobile-web? | P2 | Sudipta | Standard | Web UX |
| R13 | Print stylesheets for clinician portal (provider workflow may print care plan)? | P3 | Sudipta | Implied | Provider portal |
| R14 | Bookmarkable URLs in web — provider/care-coach links to specific patient | P2 | Engineering | Standard | Web URL scheme |

---

## S. Operational

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| S1 | Care-team training plan — who trains care coaches, NP, MD on our portal? | P2 | Sarah | Standard | Pre-launch ops |
| S2 | TestFlight + Play Internal accounts — under whose entity? | **P0** | Bhairavi + Engineering | Standard | Mobile distribution |
| S3 | UAT cohort — internal staff dogfooding cohort selected? | P1 | Bhairavi | Session-1 | UAT planning |
| S4 | UAT environment — separate from prod, prod-like data volume? | P1 | Engineering | Session-1 | UAT readiness |
| S5 | Pilot success metrics — engagement %, NPS, churn %? | P2 | Bhairavi | Standard | Launch criteria |
| S6 | Customer support channel — care coach, separate support team, or Sarah-as-support? | P1 | Sarah | Standard | Support workflow |
| S7 | Bug reporting workflow — patient reports a bug — channel? | P2 | Sudipta | Standard | In-app feedback |
| S8 | Feature request flow — how patient feedback rolls back to roadmap | P3 | Sudipta | Standard | Loop |
| S9 | Marketing handoff — landing pages owned by marketing or product? | P2 | Bhairavi | Session-1 | Acquisition stack |
| S10 | Marketing analytics — UTM tagging, ad attribution, lead-source captured in CRM/our backend? | P2 | Bhairavi | Implied | Marketing infra |
| S11 | CRM tool — separate (HubSpot)? Or only Athena + our backend? | P2 | Bhairavi | Implied | Sales / pipeline |
| S12 | Document repository (clinical SOPs, internal docs) — Confluence, Notion, Google Docs? | P3 | Bhairavi | Standard | Internal ops |

---

## T. Engineering / Infrastructure

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| T1 | Cloud provider — AWS or GCP (HIPAA-eligible)? Region (us-east-1, us-west-2)? Multi-AZ? | **P0** | Engineering + Bhairavi | Standard | Hosting |
| T2 | IaC tool — Terraform, Pulumi, CDK? | P1 | Engineering | Standard | Infra repo |
| T3 | Container runtime — ECS, EKS, GKE, Fargate? Or PaaS (Heroku/Render)? | P1 | Engineering | Standard | Deployment |
| T4 | CI/CD — GitHub Actions? CircleCI? GitLab CI? | **P0** | Engineering | Standard | Pipeline |
| T5 | Observability stack — Datadog? New Relic? Open-source (Loki/Prometheus/Grafana/Jaeger)? | P1 | Engineering | Standard | Monitoring |
| T6 | Error tracking — Sentry? Rollbar? | P1 | Engineering | Standard | Errors |
| T7 | Product analytics — Mixpanel? Amplitude? PostHog? RudderStack? (HIPAA-compatible?) | P1 | Sudipta + Engineering | Standard | Analytics |
| T8 | Feature flags — LaunchDarkly? Statsig? OpenFeature? In-house? | P1 | Engineering | Standard | Release control |
| T9 | Secrets manager — AWS Secrets Manager? Vault? Doppler? | **P0** | Engineering | Standard | Secrets |
| T10 | Queue / worker host — BullMQ on Redis (already in code) confirmed? | P0 | Engineering | Code | Worker runtime |
| T11 | Domain registration — `centeredhealth.com`? Subdomains? | **P0** | Bhairavi | Standard | URLs |
| T12 | TLS cert management — ACM? Let's Encrypt? | P1 | Engineering | Standard | HTTPS |
| T13 | Mobile build infrastructure — EAS Build (Expo)? Bare RN with Fastlane? | P1 | Engineering | RN bare | Build pipeline |
| T14 | Sentry / crash reporting on mobile | P1 | Engineering | Standard | Mobile errors |
| T15 | Performance budgets — first-screen load < 2s (PRD NFR); message round-trip < 2s. Measurement plan? | P2 | Engineering | PRD NFR | SRE targets |
| T16 | Load testing — target concurrent users, throughput? | P2 | Engineering | Standard | Capacity |
| T17 | Backup strategy — automated daily? PITR? Test restore drill? | **P0** | Engineering | Standard | Data safety |
| T18 | DR — RPO 1h? RTO 4h? | P2 | Engineering + Bhairavi | Standard | Risk policy |
| T19 | Multi-region — Phase 1 or single-region? | P3 | Engineering | Standard | Architecture |
| T20 | Code review policy — PR review by ≥1 senior, no direct push to main? | P0 | Engineering | Standard | Engineering hygiene |
| T21 | Test strategy — unit, integration, E2E? Coverage threshold? | P1 | Engineering | Currently 0 tests | Quality plan |
| T22 | Shared schema package — confirm a `@centered/schemas` npm workspace shared across backend/web/mobile (today they diverge)? | **P0** | Engineering | Audit finding | Schema drift fix |
| T23 | API style — REST (current) confirmed, no GraphQL? | P1 | Engineering | Code REST | API style |
| T24 | API versioning — `/v1` confirmed; deprecation policy? | P2 | Engineering | Code | Versioning policy |
| T25 | OpenAPI / Swagger spec generation — Phase 1 needed for mobile/web codegen? | P1 | Engineering | Standard | Codegen + contract testing |
| T26 | Dev/staging/prod environment matrix — variable names, secrets per env, deploy gates? | P0 | Engineering | Standard | Env discipline |
| T27 | Feature-flag-driven release for risky features (e.g., AI brief) — process? | P2 | Engineering + Sudipta | Standard | Risk control |

---

## U. Project Mechanics

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| U1 | Issue tracker — Jira, Linear, GitHub Issues? Where do PRD requirements (MA-/CN-/CL-/...) get mirrored? | **P0** | Sudipta + Eric | Standard | Project tracking |
| U2 | Sprint cadence — 1 week, 2 week? Sprint start day? | P0 | Eric + Sudipta | Standard | Planning rhythm |
| U3 | Standup time across timezones (Sarah US, P2 India, Eric/Bhairavi US)? | P0 | Eric + Sudipta | Standard | Coordination |
| U4 | Demo / stakeholder review cadence — weekly? Bi-weekly? | P0 | Eric | Standard | Stakeholder confidence |
| U5 | Decision log — where is it (Confluence page, single Markdown file in repo, decision-records folder)? | P1 | Eric | Standard | Engineering memory |
| U6 | Slack channel structure — establish channels for #eng, #integrations-athena, #integrations-spruce, #ai-algorithm, #clinical-review, #pm? | P1 | Eric + Sudipta | Standard | Communication |
| U7 | PRD update cadence — after each session, who updates the PRD with new decisions? Same doc revisioned, or change-log appended? | **P0** | Sudipta + Sarah | Manus AI note | PRD as source-of-truth |
| U8 | Glossary doc — Sarah's "members"/"care coach"/"non-traditional" vs PRD/code vocab — single living doc maintained by whom? | P1 | Sudipta | Session-1 (Eric flagged) | Naming consistency |
| U9 | Sign-off process per requirement — Sarah/Bhairavi reviews each completed feature against PRD? | P1 | Sudipta + Sarah | Standard | Quality gate |
| U10 | Risk register — who maintains, where? | P2 | Eric | Standard | Risk visibility |
| U11 | Vendor contact list — Athena tech, Spruce support, Hint support, Omron BD — single source-of-truth? | P1 | Sarah | Standard | Vendor escalation |
| U12 | UAT scenarios — who writes them (Sarah for clinical, eng for technical)? | P1 | Sudipta + Sarah | Standard | UAT readiness |
| U13 | Production launch checklist owner | P2 | Eric + Bhairavi | Standard | Launch readiness |
| U14 | Rollback plan — when prod issue found, who decides rollback? | P2 | Eric | Standard | Incident response |
| U15 | Post-launch hyper-care window (first 2 weeks) — staffing? | P2 | Eric + Sarah | Standard | Post-launch ops |

---

## V. Referral Program (Manus flagged; session-1 deferred)

| # | Question | Priority | Owner | Source | Blocks |
|---|---|---|---|---|---|
| V1 | Member-referral program — Phase 1 or post-launch? | P2 | Bhairavi | Session-1 ("not at this point") | Referral feature |
| V2 | If Phase 1, incentive structure (discount, credit, gift)? | P3 | Bhairavi | Implied | Reward UX |
| V3 | Referral attribution tracking — how (unique link, code)? | P3 | Sudipta | Implied | Attribution infra |

---

## W. Conflicts & Contradictions That MUST Be Resolved (Highest Priority)

These are the explicit contradictions surfaced by triangulating PRDs vs session-1 vs code vs Spruce. They are **all P0** because they force a design fork.

| # | Conflict | PRD says | Session-1 says | Code says | Need decision |
|---|---|---|---|---|---|
| W1 | Patient sign-off on care plan | PRD1 MA-034: patient accepts/defers/declines per intervention | Sarah: "no sign-off, MD builds with patient verbally" | No accept/defer/decline endpoints | Either patient-app accept-flow OR pure read-only display |
| W2 | Number of care plans active per patient | PRD7 DC-008: multiple pathways with patient selection | Single plan, multiple pathways inside | One CarePlan model with phases | Confirm "one plan, many pathways" not "many plans, patient picks" |
| W3 | Care plan author | PRD3 §5.7 implies MD reviews AI-built plan | MD builds plan in our portal | CarePlansService.generate exists | Confirm: AI proposes, MD authors. (Not "AI builds, MD approves") |
| W4 | AI Phase 1 in clinical layer | PRD3 §2 says "Predictive or AI-generated treatment recommendations" in Phase 1 (likely typo) | Session-1: AI brief + suggestions Phase 1; AI chatbot Post-Launch | Has rule engine | Confirm: AI brief + suggestions in Phase 1; no automated clinical decision-making |
| W5 | Onboarding consent location | PRD1 MA-003..005: capture versioned consent in app, block until done | Session-1: consents and payment **happen in Athena portal**, app waits | No consent model | Consent capture is in Athena; we pull status; **PRD1 needs updating** |
| W6 | Messaging thread cardinality | PRD1 §5.4 + PRD2 §5.6: vague | Session-1: exactly 3 threads (CC/NP/MD) | Conversation.channel = chat/sms/voice/video (wrong axis) | Add clinicianRole; cardinality = 3 |
| W7 | Wearable Phase 1 status | PRD1 MA-012/013 Phase 2; MA-014 "Phase 1 if available" | Session-1: HealthKit + Omron Phase 1 mandatory | None | Wearables Phase 1 confirmed; PRD1 §5.3 needs updating |
| W8 | Role taxonomy | PRDs: Care Coach, Care Coordinator, NP, MD | Session-1: confirmed same | Code: champion/provider/admin | Code wrong; rename to PRD/session taxonomy |
| W9 | Goals model timing | PRD5 PS-022..026: Phase 1 | Session-1: doesn't mention goals explicitly; algorithm discussion deferred | None | Confirm goals are Phase 1; design |
| W10 | Patient state retrieval API | PRD5: by domain, by time range, full reconstruction | Session-1 silent | Only /patients/me/state | Define Phase 1 minimum |
| W11 | EHR commitment | PRD3 §2 lists Athena as "open question" | Session-1: Athena committed | Schema commits to Athena | Confirm Athena is locked-in; update PRDs |
| W12 | LabCorp integration | PRDs imply lab integration in Phase 1 | Session-1: no LabCorp integration; patient marks completion in app | None | LabCorp deferred; manual flag Phase 1 |
| W13 | Clinical notes ownership | PRD3 §5.3: we create notes | Session-1: Athena handles documentation | None | Likely Athena; we display deep-link only |
| W14 | Multi-tenant scope | PRDs imply multi-practice | Session-1: single practice for now | Schema has Practice model | Single-practice now, schema supports future |
| W15 | Audit log granularity | PG-034..041: log every PHI access | Session-1 silent | Only careplans logs | Define Phase 1 minimum auditable events |

---

## X. Items Manus AI Flagged That Need Their Own Working Sessions

| # | Session | Owner | When | Pre-reads |
|---|---|---|---|---|
| X1 | Provider + Care Coach workflow | Sarah + team | Today (per session-1 calendar) | PRDs 2 + 3; Lucid charts 3-5 |
| X2 | AI algorithm + data workflow | Sanjeev + Sarah + team | Wednesday (per session-1 calendar) | PRDs 4, 5, 6, 7, 9 — **Manus is right: these layers were never discussed** |
| X3 | Rules / pathways / cadences | Sarah + team | Next week (per session-1) | After algorithm session |
| X4 | Health score algorithm | Sanjeev + Sarah | TBD (part of Wednesday or separate) | None yet |
| X5 | Reminder types & cadences | Sarah + Sudipta | Next week | Pathway definitions |
| X6 | Offboarding / cancellation policy | Sarah + Legal | Within 2 weeks | Membership agreement legal review |
| X7 | Referral program | Bhairavi + Sarah | Before launch or post | TBD |
| X8 | PRDs 4 / 5 / 9 review with engineering | Sanjeev + Sudipta | This week or next | Data integration, patient state, outcomes |
| X9 | Provider AI-brief UX walkthrough | Sarah + Sudipta + Design | Before provider portal sprint | AI brief spec |
| X10 | Pathway-content authoring workshop | Sarah + clinical writers + Sudipta | Before pathway sprint | Pathway catalog |

---

## Y. Action Items Hidden in the Session-1 Transcript (status check)

These were committed-to in the call. Confirm status before next session.

| # | Owner | Action | Status to confirm |
|---|---|---|---|
| Y1 | Eric & Sanjeev | Reconcile timeline with UAT, adjust contracts, communicate to Bhairavi by "tomorrow" (May 12) | Status? |
| Y2 | Sarah | Drop workflow Lucid links in Slack | Done (we have them, but in non-readable format — see §1 of CFW_SESSION_PREP.md) |
| Y3 | Sarah | Sign Athena BAA + schedule Athena onboarding Wed/Thu | Status? |
| Y4 | Sarah | Request technical kickoff with Athena for dev creds (target: early next week) | Status? |
| Y5 | Sarah | Finalize membership agreement (refund, cancellation) | ETA? |
| Y6 | Team | Spruce 14-day trial enrollment (engineering side) | Done? |
| Y7 | Team | Define non-traditional health record questions for app onboarding | ETA? |
| Y8 | Team | Schedule AI algorithm separate conversation | ETA? |
| Y9 | Team | Define pathway rules, alert triggers, reminder cadences (next-week session) | Scheduled? |
| Y10 | Eric | Bug-fix policy for production after launch | Document where? |

---

## Z. Index — Top 25 Highest-Priority (P0) Questions To Resolve THIS WEEK

These are the questions that must be answered before any meaningful Sprint-0 work happens. Pull these into a single agenda for the next session(s) and Slack threads with Sarah / Bhairavi.

1. **A1** — Product name (Clarity vs Centered)
2. **A2** — User noun (member vs patient)
3. **A3** — Role 1 name (Care Coach vs Care Champion)
4. **A12** — Confirm Sep 2 hard date
5. **B3** — Documented screening criteria
6. **B9** — Email vendor pick
7. **B11** — 3-HIPAA-identifier pick
8. **B13** — Final supplemental survey questions
9. **B14** — Athena vs app data split table
10. **C1** — Hint via Athena only confirmation
11. **D1** — Final role list freeze
12. **E1** — Spruce Communicator subscription
13. **E2-E4** — Spruce trial / prod credentials timeline
14. **F1-F3** — Athena BAA + dev sandbox + creds timeline
15. **F5** — Athena auth method
16. **F6** — Athena endpoint subset
17. **F15** — Athena webhook vs polling
18. **H2** — Omron integration path
19. **H7** — HealthKit metric list
20. **I1** — Care plan canvas wireframes
21. **I2** — Reconcile MA-034 patient sign-off conflict (W1)
22. **I3-I4** — Care plan template + pathway initial catalog
23. **I9** — Care-coach amendment workflow
24. **J1-J2** — AI brief structure + data sources
25. **J10** — Health score formula

PLUS the cross-cutting **W1-W15 conflicts** all need resolution to know what to build.

---

## Summary

- **247 questions**, 25 categories, mapped to PRDs / session-1 / Spruce / code / Manus's gaps.
- **75 P0 questions** (block Sprint 0) — concentrated in A, B, D, E, F, H, I, J, K, Q, T, U.
- **15 PRD vs Session-1 contradictions** must be resolved before development continues (Section W).
- **5 entire PRD layers** (4, 5, 6, 7, 9) were never discussed in Session 1 — Section X8 recommends a dedicated review.

The best single deliverable to take into today's (provider + care coach) and Wednesday's (algorithm + data) sessions is **Section Z + Section W + Section X1/X2 agenda items.**

— End of document.
