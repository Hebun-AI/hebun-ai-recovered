# Hebun AI — Master Roadmap

## 1. Purpose and Authority

This document is the **canonical delivery and product-navigation authority** for Hebun AI. It answers four questions and only those four:

1. What is Hebun building?
2. Where does a capability belong?
3. What maturity stage is that capability in?
4. What should be finished next?

**This document is NOT:**

- the Enterprise Constitution
- architecture constitutional authority
- runtime authority
- Governance authority
- schema authority
- security authority
- execution authority

Existing architecture contracts remain authoritative within their legitimate scope. This roadmap coordinates delivery across them. It does not silently rewrite them. Where this document and an architecture contract appear to disagree about a *technical* rule, the architecture contract wins. Where they disagree about *what to build next*, this document wins.

**Repository truth overrides this roadmap.** Every classification below was measured against the repository at the baseline named in §9, and any future reader who measures a different reality should trust the measurement, not this page.

---

## 2. What Hebun Is

Hebun AI is an enterprise system in which an organization's work is carried out by durable, governed agents whose every consequential act is attributable, recorded, and reversible in evidence.

The load-bearing commitment is not automation. It is **truthfulness under authority**: no surface may present a claim it cannot ground, no actor may perform an act it was not authorized to perform, and no absence may be rendered as a zero.

That commitment is why the roadmap is ordered the way it is. Capability is cheap; the authority to exercise it honestly is the scarce thing, and it is built first.

---

## 3. Master Principles

1. **Authority precedes automation.** A capability that acts must first have an owner entitled to act.
2. **Measurement precedes self-optimization.** Nothing optimizes what it cannot yet observe.
3. **Intelligence precedes autonomy.** Nothing acts alone before it can explain what it saw.
4. **Unavailable is not empty.** "Could not look" and "looked and found none" are different claims and must render differently.
5. **Mock, seed and simulated state are never promoted to organizational truth.**
6. **Visualization is not authority.** Showing a fact does not confer ownership of it.
7. **Architecture discovery precedes consequential authority creation.**
8. **Released history is immutable evidence**, not a draft to be tidied.

---

## 4. The Three Eras

These are the stable top-level evolution stages of Hebun. Implementation discovery may add, split, or defer work *beneath* an era. It may not casually create a new top-level era (see §18, rule 12).

### ERA I — HEBUN TRUSTWORTHY FOUNDATION · **CLOSED** (§11.3)
Hebun can be trusted to describe an organization truthfully. Every surface either grounds its claim in a legitimate authority or says it cannot.

### ERA II — HEBUN INTELLIGENCE · **CLOSED** (§12.9)
Hebun understands what it observes. Evidence accumulates, agents are evaluated, and intelligence is layered over an organization that is already truthfully represented.

**Closed at `6b4a72b` against this outcome, measured clause by clause (§12.9).** The three clauses above are Era II's only stated exit criteria — they were written before the era's work began and are not reconstructed here. Era II closure means the intended intelligence foundation is complete. **It does not mean Hebun is finished**, and it activates nothing.

### ERA III — HEBUN AUTONOMOUS ENTERPRISE · **OPEN** (§13)
The organization runs as a living operational system, observed end to end, with autonomy exercised only where authority was explicitly established.

**Opened by explicit Director decision** (§18, rule 12), recorded in §13 and §20. It is **OPEN** in the sense §9 defines it. The Director selected **Agent Mandate Authority** as its first program; **AMA-1, AMA-2 and AMA-3 are RELEASED and AMA-4 is PRODUCTION-ACCEPTED**, so the **Agent Mandate program is CLOSED** (§13, §20) — the authority records a ceiling, enforces it on agent-originated proposals, is reachable by a human, is reportable by Heby, and has now been exercised end to end against the real control plane. The era's outcome sentence above is its exit criterion and is not restated elsewhere. **A closed program is not a closed era**: nothing about Era III's outcome has been measured, and no AMA milestone satisfies any of it. The §13 constraints are unrelaxed. **No next program is selected** — that is a separate Director decision, taken from measured reality and never from numbering.

---

## 5. Product-Line Model

Hebun has **six truth-owning product lines**:

| # | Product line | Owns |
|---|---|---|
| 1 | **Heby** | The conversational intelligence interface. Presentation and grounding. Owns no organizational fact. |
| 2 | **Agents** | Durable agent identity, activity, outcome observation, evaluation, and improvement hypotheses. |
| 3 | **Governance** | Decisions, authority resolution, ratification, and the decision record. |
| 4 | **Knowledge** | Facts, sources, provenance, retraction, and external references. |
| 5 | **Organization** | Organizational structure, departments, people, roles. **Organization identity has an authoritative read seam** since L3 (`0644967`); **internal structure remains unavailable** — departments, teams and reporting lines have no authority (§9). |
| 6 | **Integrations** | External provider contracts, connections, credentials, and provider-sourced reads. |

A new subsystem does **not** automatically become a product line (§18, rule 2).

**There is no seventh product line.** In particular, **Enterprise Security is cross-cutting, not truth-owning** — it constrains all six lines and owns none of their facts. It is defined in §7.

---

## 6. Live Map — Promoted Product Surface

**Live Map is a first-class promoted product surface.** It gets its own roadmap row, its own maturity progression, and its own versioned closure milestones.

**It is NOT a seventh truth-owning product line.**

Pinned permanently:

```
LIVE MAP                != ORGANIZATION AUTHORITY
LIVE MAP VISUALIZATION  != ORGANIZATIONAL TRUTH
UI PRESENCE             != RUNTIME AUTHORITY
OBSERVATION             != AUTHORIZATION
VISUALIZATION           != EXECUTION
```

Live Map reads from the legitimate authoritative owner of every concept it displays. It owns none of their truth merely because it visualizes them.

### 6.1 Product vision — direction, not frozen architecture

Live Map is Hebun's living organizational and operational product surface. Its long-term purpose is to let a person understand the enterprise as a **connected living system** rather than as disconnected dashboards and tables. The organization itself is the conceptual center.

Live Map may eventually let a user explore: organizational structure · departments · people · roles · agents · active work · goals · problems · knowledge · risks · proposals · decisions · Governance · execution · outcomes · learning.

Each of those is read from its legitimate authoritative owner.

### 6.2 Interaction direction — future product direction only

A user may eventually be able to:

- hover or focus an agent and see a compact truthful activity summary
- open an agent workspace from the map
- inspect current work, activity, proposals, Governance state, execution state
- inspect performance/evaluation and improvement history
- navigate departments and organizational relationships
- enable or disable intelligence layers
- filter the map by work, goals, problems, risks, knowledge, or other supported facts
- follow relationships between organizational entities and operational activity

**Deliberately NOT frozen by this roadmap:** exact popup layout · exact navigation pattern · exact graph technology · exact visual hierarchy · exact interaction model · exact realtime transport · exact component architecture.

Those belong to the future Live Map discovery and design phase.

### 6.3 Heby + Live Map direction

Heby may eventually become a natural-language navigation and intelligence interface over the Live Map. Conceptually:

> "Show me what Sales is working on."
> "Show Governance items waiting for review."
> "What changed in Marketing this week?"
> "Show the agents working on this problem."

Heby could focus or highlight the relevant organizational context. However:

```
HEBY QUERY != ORGANIZATIONAL TRUTH
HEBY       != LIVE MAP AUTHORITY
HEBY       != GOVERNANCE AUTHORITY
HEBY       != EXECUTION AUTHORITY
```

Both Heby and Live Map consume legitimate authoritative seams. **This integration is not implemented and is not authorized by this document.**

### 6.4 Live Map maturity across the three eras

**ERA I — LIVE MAP CORE v1.** Goal: truthful representation of the organization from authoritative seams. Potential closure concerns: authoritative organizational structure exists; departments, people, roles and agents are represented only where authoritative; unavailable state is explicit; mock or seeded organizational fiction is never presented as live truth; provenance preserved where required; Live Map itself owns no organizational truth. *The exact implementation contract will be rediscovered before L4 implementation.*

**ERA II — LIVE MAP INTELLIGENCE v1.** Direction: overlay legitimate intelligence onto the organization — goals, problems, knowledge, risks, agent activity, proposals, decisions, performance, historical change, intelligence findings. **Only authorities that actually exist may feed a layer.**

**ERA III — LIVE MAP OPERATIONAL v1.** Direction: the organization observed as a living operational system. Potential mature chain:

```
ORGANIZATION → WORK → AGENT → PROPOSAL → GOVERNANCE → EXECUTION → OUTCOME → LEARNING
```

Live Map observes and correlates this chain. It does not silently become its authority.

---

## 7. Cross-Cutting Program — Enterprise Security & Trust

Security is **not** a product line and **not** a promoted surface. It is a **cross-cutting delivery constraint** that applies to all six product lines, to Live Map as a consumer, and to all three Eras.

It exists in this roadmap so that security requirements are impossible to overlook when a milestone closes — and for no other reason.

### 7.1 What this program is

| Property | Statement |
|---|---|
| Applies to | All six product lines, and Live Map as a **consumer** of access-controlled seams |
| Spans | Era I, Era II and Era III — its requirements genuinely span all three and cannot be collapsed into one |
| Architecture authority | **Program V — Enterprise Security**, `docs/architecture/programs/program-05-enterprise-security/` (Phase 30–36) |
| Its role | Delivery alignment · traceability · Era closure constraints · security requirement placement |

### 7.2 What this program does NOT own

It owns **no truth**. Every fact a security surface renders is owned by an authority that already exists elsewhere.

```
SECURITY PROGRAM   != SECURITY AUTHORITY
SECURITY SURFACE   != SECURITY TRUTH AUTHORITY
ARCHITECTURE CONSTRAINT != RUNTIME OWNER
UI OBSERVATION     != SECURITY FACT CREATION
```

Specifically, this program owns no security truth, no runtime lifecycle, no authorization, no execution, no credentials, no incident truth, no policy truth, and no agent or tool lifecycle.

It creates **no** Security Sentinel, **no** Security Operating System, and **no** central Security runtime authority. None of those exists in Hebun, and this roadmap does not bring one into being.

### 7.3 Existing authority reuse — the governing principle

> **A security requirement is satisfied by extending or referencing the existing authoritative owner — never by creating a central replacement for it.**

Hebun already has legitimate, released owners for most of what Program V gives meaning to. Categories, not implementation detail:

- authentication · session · tenant context
- membership · role
- Governance decision authority
- action authorization
- execution authority
- provider credentials
- encryption and key registry
- provider connectivity controls / kill switch
- audit and evidence
- knowledge access
- Heby and agent action boundaries

**This roadmap is not authoritative over any of them.** It records that they are the owners; their own contracts govern how they work. Adding a second answer to a question one of them already answers — most acutely *"may this actor act?"* — is a regression, not a security improvement.

---

## 8. Cross-Era Maturity Matrix

| Product line / surface | Era I | Era II | Era III |
|---|---|---|---|
| **Heby** | Core v1 — bounded conversational grounding | Heby Intelligence — **E2-1 CLOSED**, organization *identity* admitted as evidence · **E2-5 CLOSED · PRODUCTION-ACCEPTED**, the tenant's durable agents and their proposal outcomes admitted as evidence under their own class · **E2-6 CLOSED · PRODUCTION-ACCEPTED**, the bounded recorded-act history admitted as evidence under its own class · **E2-7 CLOSED · PRODUCTION-ACCEPTED**, windowed period counts over that same ledger · **E2-8 CLOSED · PRODUCTION-ACCEPTED**, which declared knowledge areas the organization holds evidence in, and which hold none — from the Knowledge workspace only (§12, §12.5, §12.6, §12.7, §12.8) | Heby as operational interface |
| **Agents** | Durable identity + truthful activity | Evidence seam · evaluation. **Agent Registry rejected as previously conceived** (§12) · **E2-5 CLOSED · PRODUCTION-ACCEPTED** — E2-3's derived outcome observation reaches Heby as evidence beside authoritative durable-agent identity; no agent authority, writer or lifecycle act added (§12.5) | Advanced self-improving agents · **Agent Workforce — recorded direction, NOT SELECTED** (§20.4) |
| **Governance** | Decision authority + recorded acts | Governance intelligence overlays — **CONNECTED**: the `governance` class carries this tenant's own decision record to Heby through a read-only boundary (G6C `5299fdb`), and **E2-6 / E2-7 CLOSED · PRODUCTION-ACCEPTED** add the recorded-act history and its windowed period counts over `audit_log`. No governance authority, writer or policy evaluator was created (§12.6, §12.7) | Governed autonomy |
| **Knowledge** | Facts, provenance, retraction | Memory · learning — **NEITHER DELIVERED**; the `memory` class is declared and honestly unconnected, because `readCompanyMemory` resolves to an in-memory, process-local store and grounding Heby on it would be the impostor K1 forbids. What Era II delivered here is coverage: **E2-8 CLOSED · PRODUCTION-ACCEPTED** — the declared-area coverage aggregate R6B built for `/knowledge` is admitted to Heby as evidence under its own class, so Heby can name an area the organization holds nothing in; no knowledge quality, score or readiness authority added (§12.8) | Organizational learning loop |
| **Organization** | **Organization Authority (L3)** | Organizational intelligence evolution — **E2-1 CLOSED**, organization *identity* admitted to Heby through L3's own projection, carrying the authority's refusal verbatim where structure is unavailable · **E2-4 CLOSED · PRODUCTION-ACCEPTED**, elapsed time over authoritative timestamps. **Internal structure remains UNAVAILABLE** — the Organization Structure Authority stays a recorded dependency, not a scheduled milestone (§12) | Living organizational system |
| **Integrations** | Provider contracts + connections | Provider-sourced intelligence — **INT-5A CONNECTED**: the `integrations` class carries per-provider *capability state* to Heby, read tenant-scoped from the control plane. It reports what CAN be read from a connected system, **never what is inside one**; provider content as reasoning input remains future work for the `integrations` class itself — **KID-1 RELEASED** after Era II closed adds a SECOND capability, `google.drive.content.read`, behind its own restricted scope and its own consent: it returns document text to a server-side caller and reaches no Knowledge module at any depth (§12A.1), and **KID-2 RELEASED** carries that content across into the EXISTING Knowledge authority when a permitted human admits one document, with provider provenance and no new authority (§12A.2). The **production permission model was then adapted** to Google Picker + the non-sensitive `drive.file` scope — a third capability, never a remapping of the two released ones — and that path is now **PRODUCTION-ACCEPTED**: a real document was admitted in production while Hebun held no restricted Drive scope, and Heby answered from it (§12B) | Operational integration |
| **Live Map** *(promoted surface — a projection, never a truth owner)* | **Live Map Core v1 (L4)** | Live Map Intelligence v1 — **E2-3 CLOSED · PRODUCTION-ACCEPTED** (derived cumulative Agent Outcome observation, id-keyed) · **LMX-1 CLOSED · PRODUCTION-ACCEPTED** — the visual organization-centred map, the agent inspector, and the Live Map Live / Security Live awareness band (§12, §12.3) · **E2-4 CLOSED · PRODUCTION-ACCEPTED** — a factual elapsed annotation on the existing agent node, no node or edge kind added (§12.4) | Live Map Operational v1 |
| *Enterprise Security & Trust* **(cross-cutting constraint — §7, not a product line)** | Gates on L3, L4 and Era I closure — **all four measured CLOSED** (§11.1), including the carried trust boundary | Security direction (§12.1); its first bounded slice **E2-2 is CLOSED** — one derived observation connected, no security authority created (§12) | Constraints for consequential autonomy (§13) |

The final row is a **constraint**, not a truth owner. It appears in this matrix so that no Era can be read as closable without it, and for no other reason.

---

## 9. Current Position — YOU ARE HERE

> **SUPERSEDED AS CURRENT POSITION — the measurement stands, its currency does not.** The baseline
> below was true when it was taken and is preserved unrewritten under §3 principle 8 and §18 rule 3.
> It is no longer where the repository is.
>
> **Current baseline:** commit `098d49e01fe568229d17f8a6412b4d280322906a` on `main`, equal to
> `origin/main`, 0 ahead / 0 behind. **Authored migration ledger: 52 entries**, last
> `20260908072926_trh24_machine_observation_provenance`. **Production ledger: 52**, measured against
> the deployment read-only. **Thirteen migrations and 170 commits** separate the two baselines; 124
> of those commits landed after this page was last touched.
>
> What changed between them is one program this section did not know existed — **TRH**, the Turkish
> Rug House delivery line — recorded in §13.2. This section's Era I and Era II rows below were **not**
> re-measured at the new baseline and are not re-asserted by this note; they are left exactly as they
> were taken. **Where this document and the repository disagree, the repository wins (§18 rule 5).**

**Measurement baseline:** commit `0005f72f1014852a478e557b42344c1ddb52000d` on `main`, equal to `origin/main`, 0 ahead / 0 behind. Migration ledger: **39 entries** (idx 0–38), last `20260828190630_sia3_agent_improvement_hypothesis` — this is the **authored** ledger, a property of the repository. The **production** ledger is a separate measurement taken against the deployment, and it reached 39 only after the repair recorded in §12.3.

The **Era I** rows below were measured at `047dde807779e21c7d6ed08e449509df8780c415`, the Era I closure baseline (§11.3), and are re-confirmed here without re-measurement for one stated reason: `0005f72` is **docs-only over `047dde8`** and carries a measured zero delta against `src` and `tests`. The **Era II** rows were measured at `0005f72` directly (§12). The ledger is **unchanged across the whole of Era I**: the seven Era I releases carry a measured zero delta against `src/db/migrations` and `src/db/schema`.

Classifications are drawn only from: CLOSED · OPEN / ACTIVE · OPEN · ACTIVE · PLANNED · PARTIAL · DISCOVERY COMPLETE · DESIGN ONLY · NOT STARTED · NOT CONNECTED · AVAILABLE · BLOCKED · DEFERRED · UNAVAILABLE.

Five of those are defined here so they cannot drift: **OPEN / ACTIVE** is an era with at least one milestone open; **OPEN** is an era that has not closed and has **no milestone currently active** — a distinct state from OPEN / ACTIVE, and the one Era II entered when E2-3 closed with nothing selected to follow it; **PLANNED** is a recorded direction that has run no discovery and is authorized for nothing; **NOT CONNECTED** is a capability that exists and that the named surface does not read; **BLOCKED** is work whose prerequisite is measured absent, which is a stronger claim than deferred.

**No percentage is used as a status or progress claim anywhere in this document.** A percentage without a defensible denominator is a fabricated measurement.

This section is a **current-position label**, not a release history:

```
ROADMAP NAVIGATION != RELEASE LEDGER
```

Release and closure records live in `docs/product-vision/runtime/`. This page says where the work stands now, not how it got here.

| Capability | Status | Repository evidence |
|---|---|---|
| Mock-surface gating authority | **CLOSED** | `src/features/mock-surface-gating/gate.server.ts` exists and fails closed; permits compiled-in organizational demo data only when the auth environment is explicitly `disabled`. |
| Heby Executive Overview truthfulness | **CLOSED** | `heby-runtime/overview-source.server.ts` reads `getDirectorDashboardUiModel`, which returns `unavailableDashboard()` when demo data is not permitted — `unavailable`, never a fabricated zero. |
| Truth boundary across *all* compiled-in fiction — **L1** | **CLOSED — released** | L1 released at `a6e9db9`. 25 surfaces that rendered organizational fiction with no honest marker now carry a released disclosure notice; the mock-surface gate itself was left untouched at the same two call sites and gained no rival authority. `tests/truth1-organizational-fiction/` executes the inclusion rule rather than asserting a list. Zero schema, zero migration, zero writer, zero route. |
| Organization identity as authoritative truth — **L3** | **CLOSED — released** | L3 released at `0644967`. `src/features/organization-authority/` is one server-only, tenant-scoped, **read-only** seam answering what organization exists, over rows whose lifecycle owners already existed. Provenance comes from `companies.provisioning_source`, a released column with a released CHECK and, until L3, zero readers. Zero schema, zero migration, zero writer, zero authorization. |
| Internal organizational structure (departments, teams, reporting lines) | **UNAVAILABLE** | Re-measured at this baseline and unchanged: `organizations` and `departments` have existed since the foundation baseline (`20260711173046_foundation_baseline.sql`) with **zero writers and zero readers** — no insert, update or value import against either exists anywhere in `src`. L3 deliberately did not invent one; it reports the absence as `no-authority`. A table is not an authority. |
| Heby Core v1 — **L2** | **CLOSED — released** | L2 released at `98fd859`. HMR-1's attributed gap was re-measured from repository evidence and found unreproducible as stated; one real gap was found and repaired — a Heby surface could report that a model request was permitted while the Director's durable kill switch would refuse to dispatch it. Repaired by one composed field in the projection that already resolves both operands, Director first. No new authority, no schema, no migration, no writer, no route. |
| SIA — pre-application loop (OBSERVE → EVALUATE → PREPARE → FILE → GOVERN) | **CLOSED and product-reachable** | `/agents` renders outcome observation, evaluation, and improvement-hypothesis surfaces; writer, reader and Governance decider all exist under `src/features/agent-improvement-hypothesis/`. |
| SIA — application of an accepted hypothesis | **DEFERRED / UNAVAILABLE** | `decide-improvement-hypothesis.server.ts` reads only the hypothesis and decision records and writes only through the Governance decision authority. It never touches the `agents` table. No apply or rollback path exists anywhere. |
| Windowed or comparable agent evidence | **UNAVAILABLE** — this is what blocks **ASA-2** (§12) | Measured at this baseline: no time-window predicate exists anywhere in `agent-outcome-observation/`, `agent-evaluation/` or `agent-improvement-hypothesis/`. Agent evidence is unbounded `count(*) filter (…)` over every row that exists — correct for a total and unable to express a before-and-after. The one `now` parameter classifies permit expiry, not a window. |
| Agent behavioral configuration as a durable runtime mutation surface | **UNAVAILABLE** | Independently measured: no agent behavioral-config, system-prompt, or equivalent mutation surface exists in `src`. This is the same conclusion ASA-0 reached; it is recorded here on its own repository evidence. |
| ASA-0 discovery | **DISCOVERY COMPLETE — read-only** | Confirmed to have left **no repository mutation**: the identifier `ASA` appears nowhere in the repository, in any file or any commit. Its findings live outside the repository and are therefore attributed, never cited as repository evidence. |
| Live Map Core v1 — **L4** | **CLOSED — released** | L4 released at `bad04cf`. `/live-map` projects two node kinds — the organization (through L3) and durable agent identities (through AGENT-ID-0's read seam) — and exactly one edge, `agent belongs-to organization`, carrying `agents.tenant_id` as its basis. Departments and people are stated as having **no authority** rather than omitted. `LiveMapTruth` has one member, so a derived or mock node is unconstructable. Zero schema, zero persistence, zero writer; Live Map owns none of the truth it draws. |
| Heby consumption of the Organization Authority (L3) seam | **CONNECTED — E2-1 released at `dfa7624`** (§12) | Re-measured at `dfa7624`: Heby resolves an `organization` source class through `organization-authority/heby-organization-source.server.ts` — a read projection that lives **inside** the authority, so Heby holds neither `readOrganizationAuthority`, nor `companies`, nor a database handle. The projection's only value import is the authority's own read seam; it performs no durable write. Heby's answer-flow closure grew 503 → 506, all three files inside L3. |
| Heby consumption of the Live Map (L4) projection | **NOT CONNECTED — and not scheduled to be** (§12) | Re-measured at `dfa7624`: no file under `src/features/heby-*` names `features/live-map`, `LiveMapProjection`, `LiveMapDomain` or `LiveMapNode`, and **no Live Map module is reachable from the Heby answer flow at any depth** — asserted by a firewall that walks the real value-import closure (>100 modules). E2-1 decided this from two type declarations, not from preference: `SourceResolution.authoritative` is one boolean per source class, and `LiveMapProjection.domains` is an array a future E2-3 layer would grow elsewhere. **A future Live Map layer does not become Heby evidence.** |
| Enterprise Security architecture (Program V, Phase 30–36) | **DESIGN ONLY** | Complete and published as architecture. Its own constitution records `Implementation authority: None`, and every phase carries an explicit non-implementation rule. It is meaning and constraint, never a delivery backlog (§19). |
| Security Center | **ONE CONNECTED DERIVED OBSERVATION — still NOT security operations** | Re-measured at `e5dd1bc`: of ten source classes, **exactly one carries `state: "connected"` — `audit`** — and `hasConnectedSecurityFeed()` computes `true` from the map rather than asserting it. E2-2 wired that class to the released `governance-activity` seam through a projection the Security Center does not own; the surface still holds no database handle, no writer and no `features/governance` import. Every other populated collection is still empty: `signals.ts` freezes an empty array, `incidents` is typed `readonly never[]`, and `isBreachConfirmable()` is `false`. It owns vocabulary, boundaries and now one derived read — never security truth (§14). |
| Tenant-scoped audit observation seam — **E2-2 / S-B, CLOSED** (§12) | **CONNECTED — read-only, tenant-scoped, derived** | E2-2 connected **`act-history-read.server.ts`** — the bounded page — through `governance-activity/security-observation-source.server.ts`, which the Security route composes with a tenant resolved from the session. The unbounded aggregate reader was deliberately **left unconnected**: four `LIMIT`-free tenant scans per request is not a bound anybody chose for a page. **No file in `src/features/security-center/` imports either seam**; the projection lives beside the readers, so the released token firewall forbidding `features/governance` in that directory passes unweakened. Both seams still declare **`isAuthoritative: false`** — they are derived views over `audit_log`, which remains the sole authority for recorded acts, written by nine `governance-audit` writers and by nothing else. |
| Security Event / Finding / Incident authority | **UNAVAILABLE** | Vocabulary exists; no instance, no writer, no reader, no feed. No canonical owner of security-event truth exists anywhere in `src`. |
| Permission authority | **UNAVAILABLE** | Re-measured at this baseline: `permissions` and `role_permissions` still have **zero readers, zero writers and zero value importers** outside `src/db/schema/`, and `governance-decision/authority-read.server.ts` still records that it consults neither. L3 answered the entry gate deliberately (§11.1) and left them exactly as inert as it found them. A table is not an authority. |
| Security policy authority | **UNAVAILABLE** | The `policies` table has **zero importers** of its schema symbol. No policy evaluator is connected; the Heby action governance gate reports `not-connected`, which **blocks** eligibility rather than passing it. |
| Ingested-content trust boundary — **TB-1** | **CLOSED — released** | TB-1 released at `047dde8`. `heby-runtime/trust-boundary.ts` names the boundary and classifies **every** field of a model request as `Record<keyof ModelGenerationRequest, TrustClass>`, so a new path into model context cannot arrive unclassified without failing to compile. It records its own limits as data: `structurallyIsolatedInInferenceRequest: false`, `restsOnModelCompliance: true`, `detectsInjectedInstructions: false`. Zero schema, zero writer. |
| **ERA I — HEBUN TRUSTWORTHY FOUNDATION** | **CLOSED** | Closed at `047dde8` against the §11 contract, measured row by row — see §11.3. L1–L4 released and re-verified; all four §11.1 Security & Trust gates measured CLOSED. |
| **ERA II — HEBUN INTELLIGENCE** | **CLOSED** at `6b4a72b` against the §4 outcome, measured clause by clause (§12.9) | Era II opened when Era I closed. A read-only discovery pass ran and **every finding was reproduced against the repository at this baseline before it was recorded** (§12). **E2-1, E2-2 and E2-3 are all CLOSED**, and the product-experience milestone **LMX-1** that followed E2-3 is closed too — implemented, released and pushed at `dfa7624`, `7b30893`, `00eda19` and `8fb299e`. E2-3 and LMX-1 are **DEPLOYED and PRODUCTION-ACCEPTED** — server-side and authenticated UI acceptance both PASS, after a production migration repair carried the deployment's database from ledger 37 to 39 (§12.3); E2-1 and E2-2 have **no measured deployment** (§12.2). **E2-4 — Organizational Attention Observation — is CLOSED too**, activated by Director decision after a read-only discovery pass and released with zero schema, zero migration and zero writer (§12.4); it is **DEPLOYED with commit-binding VERIFIED and PRODUCTION-ACCEPTED** — server-side and authenticated UI acceptance both PASS, with no production defect found and no source, schema or migration change required by the acceptance (§12.4). **E2-5 — Heby Agent Grounding — is CLOSED too**, released with zero schema, zero migration and zero writer, and it is **DEPLOYED with commit-binding VERIFIED and PRODUCTION-ACCEPTED** — server-side and authenticated Heby acceptance both PASS, after one real production defect was found at the acceptance gate and fixed in the response validator (§12.5). **E2-6 — Heby Recorded Act Grounding — is CLOSED too**, released with zero schema, zero migration and zero writer, and it is **DEPLOYED with commit-binding VERIFIED and PRODUCTION-ACCEPTED** — server-side and authenticated Heby acceptance both PASS, after one real truth-semantics defect was found at the acceptance gate and fixed in this milestone's own grounding wording (§12.6). **E2-7 — Heby Windowed Recorded-Act Intelligence — is CLOSED too**, released with zero schema, zero migration and zero writer, and it is **DEPLOYED with commit-binding VERIFIED and PRODUCTION-ACCEPTED** — server-side, Heby grounding and authenticated Heby acceptance all PASS, with no production defect found and no source, test, schema or migration change required by the acceptance (§12.7). **E2-8 — Heby Knowledge Coverage Grounding — is CLOSED too**, selected from a bounded discovery pass by Director decision and released with zero schema, zero migration and zero writer, and it is **DEPLOYED with commit-binding VERIFIED and PRODUCTION-ACCEPTED** — Knowledge authority, Heby grounding and authenticated Heby acceptance all PASS, with no production defect found and no source, test, schema or migration change required by the acceptance; the first human attempt was a truth-safe refusal caused by testing from the wrong workspace, not a runtime defect (§12.8). **No Era II milestone is active, and none remains required.** Closing nine milestones closed no era — the era closed because the §4 outcome was **measured** satisfied (§12.9), which is the only thing that ever closes one here. The same rule now governs what follows: **Era III is not started**, and the next program or era must be selected from measured repository and product reality by a separate Director decision, never from numbering. |
| **ERA III — HEBUN AUTONOMOUS ENTERPRISE** | **OPEN** — first program **CLOSED**: **Agent Mandate Authority** (AMA-1…AMA-4). **No program active, none selected** (§13, §20) | Opened under §18 rule 12 by explicit Director architectural review, from measured reality and not by succession. The §13 entry constraint was checked, not assumed: *"No Era III capability may be opened while Era I remains open"* — Era I is CLOSED at `047dde8` (§11.3). The Director then selected **Agent Mandate Authority** as the era's first program, after the mandatory read-only boundary discovery it was gated on (`docs/product-vision/runtime/hebun-era3-agent-mandate-authority-boundary-discovery.md`). **AMA-1 is RELEASED**, and the migration ledger moved **39 → 40** — the first Era III schema, and the first agent-authority write since AGENT-ID-0.1. Era III's own outcome is **unmeasured**, and nothing here closes it. **AMA-4 later production-accepted the program and CLOSED it** — a closed program is not a closed era, and it selected no successor. |
| **Agent Mandate Authority — AMA-1** (first Era III program) | **RELEASED** — implemented, persisted, Governance-bound, audited. **NOT proposal-enforced, NOT Heby-grounded, NOT production-accepted** | One table (`agent_mandates`), one writer, one read seam, one audit sibling, one Governance subject, one `governance_domain` value. Ledger **39 → 40**; **no existing table altered** and `agents` byte-unchanged. A mandate is a **ceiling**: its scope type IS the released `AGENT_ORIGINABLE_ACTION_KINDS`, so a superset does not compile, and the table's own CHECK refuses one by raw SQL. `agents.authority_ceiling` gained no writer and is never named. `permissions` and `role_permissions` still have **zero writers**. The human-only CHECK census across the database grew **8 → 9**, in the tightening direction. Suite **612/612**, typecheck clean, lint zero errors, **12/12 bite-proofs bite**. **AMA-1 enforces nothing** — a census over all of `src/` proves exactly three modules outside the feature can see a mandate, and none is a proposal path. Closure: `docs/product-vision/runtime/hebun-ama1-agent-mandate-authority-closure.md`. |
| **Agent Mandate Authority — AMA-2** (second Era III milestone) | **RELEASED** — the Agent Mandate Authority is now **PROPOSAL-ENFORCED**. **NOT Heby-grounded, NOT surfaced, NOT production-accepted** | Enforcement is ONE seam: `recordAgentOriginatedActionRequest`, the writer that makes an agent-originated proposal durable, checked **before** the insert so a refusal leaves no row. **ZERO schema** — ledger unchanged at **40**, no table, no column, no enum value, no migration. Three fail-closed states that may never collapse: `agent-mandate-authority-unavailable`, `no-agent-mandate`, `action-outside-agent-mandate`. **The human `/send` path is untouched** — a person may still propose the very act the agent's mandate refuses. AMA-1's enforcement-absence census was **INVERTED, not relaxed**: exactly four modules outside the feature can see a mandate, and exactly one is a proposal path, exempted by name rather than by directory. `AGENT_ORIGINABLE_ACTION_KINDS` untouched, `permissions`/`role_permissions` still zero writers, `agents.authority_ceiling` still never named, no agent authentication. **14/14 bite-proofs bite**, and **six** released suites had to bound their agent before they could propose again. Closure: `docs/product-vision/runtime/hebun-ama2-mandate-proposal-enforcement-closure.md`. |
| **Agent Mandate Authority — AMA-3** (third Era III milestone) | **RELEASED** — the authority is now **HUMAN-PRODUCT-REACHABLE** and **HEBY-GROUNDED**. **NOT production-accepted** | Before AMA-3 the authority was live and unreachable: every mandate in existence had been written by a test or a script. `/agents` now renders the effective mandate, its scope, its Governance binding and its full revision history, and a Governance-authorized human can record or revise one through the ONE released writer via a thin server action that holds no INSERT, no table import and no gate of its own. Heby gained a **new source class `agent-mandate`** (the 17th, Command only, `authoritative: true`) — deliberately NOT folded into the DERIVED `agents` class, because `SourceResolution.authoritative` is one boolean per class. **ZERO schema** — ledger unchanged at **40**. Withdrawal is still an empty scope; the client may send exactly five values; the scope selector renders `MANDATE_SCOPE_VOCABULARY` itself. The seeded in-memory catalog was **measured and NOT promoted** — it was already honestly labelled, so AMA-3 pinned it with a firewall and changed nothing. Closure: `docs/product-vision/runtime/hebun-ama3-mandate-product-heby-closure.md`. |
| **Agent Mandate Authority — AMA-4** (fourth Era III milestone) | **PRODUCTION-ACCEPTED** — the Agent Mandate Authority is exercised end to end against the real control plane. **The AGENT MANDATE PROGRAM is CLOSED.** | An **acceptance** milestone, not an architecture one: no authority created, no owner moved, and the mandate gate stayed exactly where AMA-2 put it. Production was measured **behind by one migration** and the released `platform:migrate` ceremony was run **by the Director at a TTY** (it refuses piped stdin); ledger **39 → 40**, verdict `pending` → `converged`, digest `2a9522bb…`, organizational counts byte-identical across it. Five human product acts proved the chain: an **empty** ceiling recorded (revision 1), an agent proposal refused **`action-outside-agent-mandate`** with no row written, a revision to `["send"]` (revision 2, revision 1 immutable), a real proposal **filed and left `pending`**, and Heby grounding on `agent-mandate` — the **first such evidence rows ever written** in production. The empty ceiling came first **because it had to**: `AGENT_ORIGINABLE_ACTION_KINDS` is `["send"]`, so `[].some(...)` is the only route to an out-of-mandate refusal — the revision was structurally required, not manufactured. **One real defect at the gate**, repaired at `3bdcf27`: the durable record collapsed all three mandate refusals into `not-authorizable`, so the cause had to be established by elimination; the inlet now carries the writer's `ActionRequestRefusal` verbatim and origination prefers it, with **no new vocabulary, no schema and no UI change**. AGENT-PROPOSAL-4B's pin was repaired **STRICTER**. Final delta: `agent_mandates` 0 → 2, decisions 4 → 6, sessions 4 → 6, audit 31 → 35, requests 3 → **4**, **permits 1 → 1**, **execution attempts 1 → 1**, `agents` byte-unchanged, `authority_ceiling` still NULL with no writer. **No permit, no execution, no provider send**; the filed proposal is deliberately still `pending`. **618/618.** Closure: `docs/product-vision/runtime/hebun-ama4-production-acceptance-closure.md`. |
| Heby decision-queue grounding (read-only seam, not a program) | **RELEASED at `c172aaf` and PRODUCTION-ACCEPTED.** Heby can state what is awaiting a human decision. **No new authority, ZERO schema, ledger unchanged at 40.** | A read-only grounding seam, deliberately not an architecture program. Phase 0 resolved the one open ambiguity by repository semantics rather than by name: `decision-records` legitimately means **decision-PREPARATION material** — its own contract says so, both declaring workspaces (`command`, `decisions`) also declare the `decision-preparation` capability, and the `decisions` profile routes to `/approvals` and states *"Heby prepares; it never approves, rejects, or authorizes."* So the class was connected to the truth it was always about, and nothing was folded into `governance`, which reads the constitutional record a decision is taken UNDER. **One projection**, living inside the authority that owns the rows (`action-authorization/heby-decision-queue-source.server.ts`), consuming the released `readPendingActionRequests` — the same seam `/approvals` has read since R3A. **No second reader and no second queue.** PENDING ONLY: approved, permitted and executed stay with `recorded-acts`, and **no elapsed time is computed** because E2-4's attention observation already owns duration and a second clock is how two surfaces come to disagree. **No priority, urgency, risk score or recommendation** — no authority owns any of them, so nothing may assert one. Three answers kept apart, and the dangerous pair pinned in both directions: **UNAVAILABLE != EMPTY QUEUE**, because a Director told "nothing needs your decision" during an outage acts on it by doing nothing. The firewall is **WALKED, not asserted**: the value-import closure contains zero durable writers and reaches none of the decision writer, proposal writer, permit consumer, permit revoker, executor, send transport, Governance decision authority or mandate writer — four of which are files in the SAME DIRECTORY — and it self-tests by proving the decision writer IS detected as a writer. APP-1's one-reader census fired and was **repaired STRICTER**: its "holds no queue of its own" proof was hardcoded to a single path, so the list could have grown while only the original entry was ever checked; it now measures EVERY non-route consumer. **620/620.** **PRODUCTION ACCEPTANCE PASS**, on the full `/heby` Command workspace: Heby listed exactly the **3 pending** proposals, **excluded the 1 approved** one from pending truth, stated each is irreversible and carries `CONSEQUENTIAL_MUTATION`, and said all three *"remain pending until the Director decides on the approvals surface"* — **no recommendation and no advocacy**. Production mutation: **NONE** (requests 4, permits 1, attempts 1, decisions 6, mandates 2, audit 35 — unchanged). **The single-owner duration semantics HELD, and were measured rather than assumed.** Heby said the oldest had waited "approximately 3 days and 22 hours"; the turn's own evidence shows that came from E2-4's `operations` item — `3 awaiting · oldest waiting 3d 22h · basis action-request.created_at`, `authoritative: false` — already present in the same grounding context. This class carried no duration and computed none, which is exactly why one number reached the model instead of two. **One measured cosmetic limitation, corrected deliberately NOT:** Heby printed raw proposal UUIDs, which come from `ResolvedSourceItem.recordRef` and are **not displayed anywhere on `/approvals`**, so they are unmatched for the human workflow. No change was made — `recordRef` is contractually the retrieval layer's stable identity ("the model can never invent this") and weakening it to tidy one answer would cost evidence binding, while instructing the model not to print it is prompt-shaping. Target label, action kind and filed time already identify each item to a human. |
| Governed Delivery Reconciliation — **GDR-0** provider truth discovery | **DISCOVERY COMPLETE — read-only. Verdict B: REDESIGN / DEFERRED. GDR is NOT an active program.** | Ran against `c177736`, read-only: no provider call was made, no credential was read, and no repository file changed. Finding: **meaningful post-acceptance provider truth exists** — `GET /emails/{id}` returns `last_event` over eleven event types (`delivered`, `bounced`, `complained`, `delivery_delayed`, `suppressed`, …), so this is genuine delivery state and not send metadata. But the previously suggested **polling + one-new-table model is REJECTED**, on two measured facts: Resend exposes **no read-only credential scope** — only `full_access` ("create, delete, get, and update any resource") and `sending_access` ("can only send emails") — so polling would trade a correctly-narrow send key for one that can delete and update every resource in the account; and provider retention is **short and plan-bounded**, which makes polling lossy by construction. **Signed event ingestion (Svix headers, per-endpoint secret, at-least-once, order NOT guaranteed) is the stronger future architecture**, and it is **not justified now**: it would introduce Hebun's **first public unauthenticated inbound endpoint** against a measured product need of one recipient and one execution. A real provider read was **NOT performed and NOT improvised** — `ExternalSendAdapter` declares exactly one operation and `ADAPTER_SANDBOX_BOUNDARY` states "exactly one outbound operation is expressible", so a Resend read is architecturally unexpressible today; the production key's permission is therefore **UNVERIFIED**. The pins hold and are unchanged: **ACCEPTED != DELIVERED**, **DELIVERED != HUMAN READ/RECEIPT**, **DELIVERED != ORGANIZATIONAL SUCCESS**. **Recipient count alone is NOT the activation trigger.** Reconsider GDR when delivery truth becomes necessary for a real product workflow, an operational requirement, agent evaluation, a compliance requirement, or a measured organizational blind spot. |
| Agent Mandate — boundary discovery (the gate AMA-1 was subject to) | **DISCOVERY COMPLETE — read-only, and its findings held** | The boundary discovery ran against `52b4605` and the production control plane read-only, and changed no runtime code. Its finding: the previous conclusion that *"a mandate is just a Governance subject"* is **REJECTED as stated** — a mandate *change* is a Governance subject, a mandate is not a Governance-owned fact. Recommended owner is a **dedicated Agent Mandate Authority** owning a versioned, agent-bound sibling table, with Governance authorizing every transition through the already-multi-subject `writeGovernanceDecisionWithin` seam — the shape Knowledge, Membership, Role provisioning, Identity enrollment, Action authorization and Agent improvement already use. It also **rejects the previously proposed acceptance condition of establishing a second real agent**: `createDurableAgentIdentity` refuses a second identity per tenant under a table lock, and `resolveAgentProposer` refuses `ambiguous-durable-agent-identity` above one in service, so a second agent would mean reopening a released one-way ceremony and designing agent selection — two new authorities manufactured for a test. |

---

## 10. Locked Era I Sequence

This order is Director-approved and **locked**. It is not a suggestion and not a provisional ordering.

### L1 — I·FOUNDATION·TRUTH-1 — Retire the Fiction · **CLOSED — released `a6e9db9`**
Extended the existing mock-surface-gating truth boundary so that compiled-in fiction cannot be presented as authoritative organizational reality. The gate itself was left untouched; its **reach** was the work.

### L2 — HEBY CORE v1 · **CLOSED — released `98fd859`**
Closed the remaining bounded Heby Core contract. A Heby surface may no longer report that a model request is permitted while the Director's kill switch would refuse to dispatch it.

### L3 — ORGANIZATION AUTHORITY · **CLOSED — released `0644967`**
Established the legitimate durable owner and read contract for organizational truth. The narrowest legitimate owner turned out to be a **reader**: the substrate, its writers and its provenance column all already existed, and what was missing was one bounded place to ask the question. No organizational writer was created, and internal structure is reported as having no authority rather than as empty.

### L4 — LIVE MAP CORE v1 · **CLOSED — released `bad04cf`**
Built the first truthful Live Map over legitimate authoritative seams. It projects only what other authorities already own, draws one edge and names the durable column that proves it, and states every domain Hebun does not own.

**Why this order:** L1 makes fiction unpresentable; L2 closes the interface that would otherwise speak that fiction; L3 creates the authority that has something true to say; L4 visualizes it. Reversing any pair would produce a surface that renders a claim no authority owns.

**Released milestones are not reopened.** L1, L2, L3 and L4 are immutable evidence (§3, principle 8). Where a security constraint was not resolved inside a released milestone, it is carried honestly to the next legitimate closure or review point — never backdated into closed history. §11.1 records exactly one such carry, and where it was finally closed.

---

## 11. Era I Closure Contract

```
ERA I — HEBUN TRUSTWORTHY FOUNDATION = CLOSED
    if and only if
L1, L2, L3 and L4 are each implemented, verified, and released
    AND
every Security & Trust gate below is satisfied or explicitly Director-deferred.
```

Era I **must not** be called closed before those four contracts are actually implemented, verified and released. Design completion, documentation, or discovery does not close it. A closure claim is a measurement, not a decision.

### 11.1 Security & Trust gates on Era I

These are **gates on existing milestones**. No separate Security milestone is introduced — see §11.2. Each gate is a question that must be answered before the milestone it names may close; none of them authorizes runtime work by appearing here.

| Gate | Attaches to | The question that must be answered | Status |
|---|---|---|---|
| **Ingested-content trust boundary** | **Carried** — see below | Is externally ingested content (provider reads, uploads) explicitly classified as untrusted input everywhere it can reach a model request, or is the boundary's absence explicitly recorded? | **CLOSED** — TB-1 `047dde8` |
| **Roles and permissions** | **L3 — entry gate** | Do organizational roles carry permissions? Answer **before** Organization Authority schema and runtime are designed. | **CLOSED** — answered at L3 `0644967` |
| **Observation surfaces gain no hidden authority** | **L4 — closure gate** | Can Live Map or the Security Center acquire write, authorization or execution authority through a transitive dependency? | **CLOSED** — L4 `bad04cf` + SEC-4 `06e2d7e` |
| **No stale security-source claim** | **Era I — closure gate** | Does any released security surface still assert a source state that repository reality contradicts? | **CLOSED** — SEC-4 `06e2d7e` |

Each gate below keeps the statement that was true when it was opened, and records separately how and where it was closed. A gate is not rewritten as though it had never been open.

**Carried constraint — ingested-content trust boundary. CLOSED at `047dde8`.**

*As measured when the gate was opened (L2 baseline `98fd859`):* the boundary existed in part and was honestly disclaimed where it did not. `heby-actions/result-validator.ts` treated tool output as untrusted; `knowledge/pdf-extract.server.ts` treated extracted text as untrusted; `heby-runtime/prompt-validation.ts` stated plainly that it is *not* prompt-injection defence; `agent-origination/originate-action.server.ts` recorded "containment, not immunity". **No module named a single owning boundary.** It was carried forward rather than backdated into L2.

*How it closed:* TB-1 gave the boundary an owner in `heby-runtime/trust-boundary.ts`. Five trust classes, of which exactly one — `trusted-system-instruction` — may direct behaviour. Every field of a model request is classified as `Record<keyof ModelGenerationRequest, TrustClass>`, so a new path into model context **cannot arrive unclassified without failing to compile**; retrieved material is `untrusted-content`, prior turns are `conversation-data`, and the operator's own question is `human-request` rather than an instruction.

*And it states its limits as data rather than prose:* `structurallyIsolatedInInferenceRequest: false` (the provider API accepts one `system` string, so past the transport the separation is a delimiter the model is asked to respect), `restsOnModelCompliance: true`, `detectsInjectedInstructions: false`, `neutralizesInjectedInstructions: false`. What holds regardless of the model is recorded too: `consequentialEffectsContainedByAuthorization: true` — model output is advisory text that reaches no authorization path.

```
UNTRUSTED CONTENT != INSTRUCTION
MODEL OUTPUT      != AUTHORIZATION
MODEL COMPLIANCE  != MECHANICAL GUARANTEE
```

**Prompt injection is not solved, and TB-1 does not claim it is.**

**L3 entry gate — roles and permissions.** This is an **architectural decision gate, not authorization to implement a permission system.**

```
PERMISSIONS TABLE EXISTS != PERMISSION AUTHORITY EXISTS
```

`permissions` and `role_permissions` have zero readers and zero writers (§9). Authorization today is answered by an existing released owner. L3 must decide the question deliberately, because **a second "may this actor act?" system is a regression, not a security improvement** (§7.3). Nothing here authorizes creating one.

*Answered at `0644967` — **P3, bounded.*** Organizational roles participate in authorization only through an **existing** owner, and the decisive fact was a missing column: **`roles` has no `organization_id`**, so today's role is a tenant membership band and an *organizational* role does not exist in this repository at all. `roles.type` gates the caller in exactly one released place (`knowledge/knowledge-write-authority.server.ts`) and the target role's eligibility in `membership-authority` and `human-onboarding`; Governance, action authorization and identity enrollment each record that they consult none of it. So L3 touched roles at nothing, and its read seam carries no role, no band, no permission and no authority scope — asserted on the serialized value, so a field *added* later is caught too. `permissions` and `role_permissions` were left exactly as inert as they were found, and are re-measured as such at this baseline (§9).

**L4 closure gate — observation surfaces. CLOSED at `bad04cf` (Live Map) and `06e2d7e` (Security Center).**

*As measured when the gate was opened:* `tests/security-center/security-center.ts` ran a released **file-level** token firewall over `src/features/security-center/*.ts`, forbidding persistence, governance/execution/policy/decision imports, network, shell, filesystem and device APIs, plus a fabrication audit on the rendered model. What it did **not** do: walk the transitive import graph, or cover `src/components/security-center/` and the route.

*How it closed.* Both halves are now defended by walking the real **transitive value-import closure** from each surface's entry points rather than scanning a directory:

- **Live Map** (L4) — its firewall reaches the authorities it consumes, then asserts that no lifecycle writer, Governance writer, authorization decider, credential store, provider control or model boundary is reachable, and adds what a name list cannot do: **a behavioural sweep proving nothing reachable performs a durable write**, outside an ambient session floor that is enumerated and disclosed rather than assumed.
- **Security Center** (SEC-4) — the same instrument extended to the 11 component files and the route.

Two measurement defects were found and fixed in the course of closing this gate, and both are worth recording because either would have made the gate green while blind: a walker that follows `import … from` but **not `export … from`** cannot see a barrel re-export, which is precisely the shape the gate exists to catch; and a needle list matching module *names* falsely reported a table definition (`db/schema/provider-connectivity-control.ts`, reachable because the drizzle handle is typed by the schema barrel) as the provider kill switch.

**Era I closure gate — stale security-source claims. CLOSED at `06e2d7e`.**

*As measured when the gate was opened,* three claims in `security-center/source-map.ts` were contradicted by repository reality:

- `integration` — asserts "none connected", while `provider-google/` and `provider-github/` hold released, real connections.
- `provider` — asserts "simulation vocabulary", while live transports exist for Google, GitHub, Claude and Resend.
- `audit` — asserts "No persisted security audit history exists". `audit_log` is append-only with nine governance-audit writers and two released readers. The claim is true only of the Security Center's own *connection* to that sink, and false of the repository.

These were honest statements that delivery had overtaken, not fabrications. Era I is defined as *"every surface either grounds its claim in a legitimate authority or says it cannot"* — a released security surface asserting a state the repository contradicts is exactly the defect Era I closes against.

*How it closed.* SEC-4 rewrote all three to draw the distinction the gate is really about — **the capability exists, and the Security Center is not connected to it** — and each now says so in both directions. `integration`: released tenant-scoped connections exist and are owned by the integration authority; this surface reads none of them, and `canProve` is *"Nothing on this surface"*. `provider`: real transports exist in the runtime; no provider feed is wired here. `audit`: a governed append-only ledger exists with released tenant-scoped readers, and it is not wired to this surface. Re-measured at this baseline: **no source carries `state: "connected"`**, so `hasConnectedSecurityFeed()` is `false` by computation rather than by assertion. No reader was connected and no finding, incident, policy, trust or score was introduced.

```
AUTHORITY / CAPABILITY EXISTS != SECURITY CENTER CONNECTED
SECURITY CENTER               != SECURITY AUTHORITY
```

### 11.2 No separate Security milestone

Recorded as an explicit sequencing decision:

**No pre-L1 and no standalone Era I Security milestone is introduced.** Security requirements are expressed as entry gates, closure gates and cross-cutting release constraints around existing product milestones. This preserves the locked order:

```
L1 → L2 → L3 → L4 → ERA I CLOSED
        subject to the §11.1 Security & Trust gates
```

The rationale is §18 rule 11 — prefer closing coherent product milestones over opening many new programs — and the measurement behind it: Hebun's security foundation is stronger than the architecture assumed, not weaker. The genuine Era I gaps are few and small enough to be gates.

### 11.3 Era I closure record

```
ERA I — HEBUN TRUSTWORTHY FOUNDATION = CLOSED
```

**Closure baseline:** `047dde807779e21c7d6ed08e449509df8780c415` on `main`, equal to `origin/main`, 0 ahead / 0 behind. Migration ledger **39**, unchanged throughout.

Measured row by row against the §11 contract. A closure claim is a measurement, not a decision, so the matrix is recorded rather than summarised:

| Closure row | Status | Released at |
|---|---|---|
| L1 — Truth Foundation | **CLOSED** | `a6e9db9` |
| L2 — Heby Core v1 | **CLOSED** | `98fd859` |
| L3 — Organization Authority | **CLOSED** | `0644967` |
| L4 — Live Map Core v1 | **CLOSED** | `bad04cf` |
| Gate — roles and permissions | **CLOSED** | answered at `0644967` |
| Gate — observation surfaces gain no hidden authority | **CLOSED** | `bad04cf` · `06e2d7e` |
| Gate — no stale security-source claim | **CLOSED** | `06e2d7e` |
| Gate — ingested-content trust boundary | **CLOSED** | `047dde8` |
| Release / remote state | **CLOSED** | HEAD = `origin/main` = `047dde8`, 0/0 |
| Migration integrity | **CLOSED** | ledger 39; zero schema and zero migration delta across Era I |
| Concurrent-work integrity | **CLOSED** | tracked tree clean; carry-over untouched |

#### What Era I guarantees

1. **Organizational fiction cannot silently masquerade as authoritative truth.** The mock-surface gate fails closed, and every surface that still renders a compiled-in fixture says so where a reader will see it.
2. **Heby has a bounded, truthful Core.** It cannot report that a model request is permitted while the Director's durable kill switch would refuse to dispatch it.
3. **Organization identity has an authoritative read seam**, tenant-resolved from trusted context, with provenance — and no organizational writer was created to get it.
4. **Live Map projects only admitted truth and owns none of it.** One edge, and it names the durable column that proves it.
5. **Security observation surfaces cannot silently become authorities**, proved by walking the transitive import closure rather than by scanning a directory.
6. **External and ingested content is explicitly non-authoritative data**, classified exhaustively enough that a new path into model context cannot arrive unclassified without failing to compile.
7. **Model output cannot directly become authorization or execution.** The route to a consequential act runs through a human command, a Governance decision, a single-spend permit and an execution boundary — none of which reads model output.
8. **Roles and permission tables are not represented as an active permission authority.** They are inert, and the roadmap says so.

#### What Era I does NOT mean

Closure is a statement about a foundation, not about a finished product. All of the following remain true at this baseline:

- **The Security Command Center is not connected.** No source is `connected`; there is no live audit feed, no live provider feed, and no security finding, incident, policy result or posture score anywhere in `src`.
- **Security Center consumes no authoritative evidence yet.** The capability exists elsewhere; the surface is not wired to it.
- **Internal organizational structure remains unavailable.** Departments, teams and reporting lines have no authority, and Live Map reports that rather than drawing an empty organization.
- **People are counted, never placed.** Hebun holds a member count and no roster, and membership carries no departmental placement.
- **Live Map Intelligence is not implemented.** Neither is Heby Intelligence, Director Intelligence, or a Director Twin.
- **ASA application and agent runtime configuration are not implemented.** No agent behavioural-config or system-prompt mutation surface exists.
- **Prompt injection is not solved.** TB-1 classifies and contains; it does not detect or neutralise, and it says so in its own contract.
- **Era I closure does not imply production deployment.** It is a statement about released repository reality, not about what is running.

```
ERA CLOSED != PRODUCT FINISHED FOREVER
ERA CLOSED != EVERYTHING DEPLOYED
```

---

## 12. Era II — Bounded Delivery Direction

```
ERA II — HEBUN INTELLIGENCE = CLOSED (§12.9)
NO MILESTONE ACTIVE · NO NEXT MILESTONE SELECTED · ERA III NOT STARTED
```

**Era II closed at `6b4a72b` against the §4 outcome, by Director ruling after a read-only closure audit — see §12.9.** Nine milestones closed beneath it (E2-1…E2-8 and LMX-1); **no E2-9 exists and none is created by this closure.** Everything below is preserved as the record of how it was delivered.

Era II opened when Era I closed at `047dde8` (§11.3). A read-only Era II discovery and prioritization pass then ran, and **every finding it returned was reproduced against the repository at `0005f72` before it was recorded here** — because a discovery result is not repository truth (§18, rule 5). The reproduction is summarised below and its measurements are the evidence column of §9.

**Exactly one milestone is active, and it is active for discovery and design — not for implementation.**

| # | Milestone | Status |
|---|---|---|
| **E2-1** | **Heby Organizational Intelligence Foundation** | **CLOSED** — implemented · released · pushed at `dfa7624` · **deployment not measured** (§12.2) |
| **E2-2** | **Security Observation Connection over authoritative records (S-B)** | **CLOSED** — implemented · released · pushed at `7b30893` · **deployment not measured** (§12.2) |
| **E2-3** | **Live Map Intelligence — authoritative layers** | **CLOSED** — implemented · released · pushed at `00eda19` · **DEPLOYED · PRODUCTION-ACCEPTED** (§12.3) |
| **LMX-1** | **Live Map Product Experience v1 — visual map + global awareness** | **CLOSED** — implemented · released · pushed at `8fb299e` · **DEPLOYED · PRODUCTION-ACCEPTED** (§12.3) |
| **E2-4** | **Organizational Attention Observation — elapsed time over authoritative records** | **CLOSED** — implemented · released · pushed · **DEPLOYED · PRODUCTION-ACCEPTED** (§12.4) |
| **E2-5** | **Heby Agent Grounding — the durable agents this organization has, and what became of what they proposed** | **CLOSED** — implemented · released · pushed · **DEPLOYED · PRODUCTION-ACCEPTED** (§12.5) |
| **E2-6** | **Heby Recorded Act Grounding — what this organization actually did, as Hebun recorded it** | **CLOSED** — implemented · released · pushed · **DEPLOYED · PRODUCTION-ACCEPTED** (§12.6) |
| **E2-7** | **Heby Windowed Recorded-Act Intelligence — how much happened inside an explicit period** | **CLOSED · PRODUCTION-ACCEPTED** — implemented · released · pushed · **deployment commit-binding VERIFIED · production-accepted** (§12.7) |
| **E2-8** | **Heby Knowledge Coverage Grounding — which declared knowledge areas this organization holds evidence in, and which hold none** | **CLOSED · PRODUCTION-ACCEPTED** — implemented · released · pushed · **deployment commit-binding VERIFIED · production-accepted** (§12.8) |

**No closure authorized its successor by succession.** E2-2's entry conditions were re-measured from code before it opened, and E2-3's activation was a Director decision recorded here — not an inference from E2-2 closing. **Era II itself remains OPEN**; three milestones closing close no era. **E2-3 was the last item in the bounded order, and no E2-4 exists.** A fourth milestone is not created by the fact that numbering can continue — the next Era II milestone must be selected from measured repository and product reality, by a Director decision recorded here. *(That last sentence is how **E2-4** was in fact chosen — from a read-only discovery pass, by Director decision, recorded in §12.4. The rule held; only the "no E2-4 exists" state is superseded.)*

```
E2-1 CLOSED  != HEBY INTELLIGENCE COMPLETE
E2-2 CLOSED  != SECURITY COMPLETE
E2-2 CLOSED  != SECURITY COMMAND CENTER COMPLETE
E2-3 CLOSED  != LIVE MAP COMPLETE
E2-3 CLOSED  != LIVE MAP INTELLIGENCE COMPLETE
ERA II OPEN  != ERA II WORK REMAINING IS DEFINED
NUMBERING    != A MILESTONE
RELEASED     != DEPLOYED
```

Anything after E2-3 remains provisional pending repository reality, and **nothing after it is currently scheduled**. **This is not a long fixed Era II roadmap and must not become one.** E2-3 is now closed; its closure opens nothing. **No E2-4 is invented or activated here**, and no Live Map layer beyond the one E2-3 released is implemented, connected, or authorized by appearing anywhere in this document. *(E2-4 was activated later, by a separate Director decision after its own discovery — see §12.4. Nothing in this paragraph authorized it.)*

```
ERA II ACTIVE != ALL ERA II WORK AUTHORIZED
PLANNED       != IMPLEMENTED
IMPLEMENTED   != CONNECTED
CONNECTED     != AVAILABLE
AVAILABLE     != AUTHORIZED
AUTHORIZED    != EXECUTED
SAFE TO BUILD != SHOULD BUILD FIRST
```

### The superseded provisional sequence — preserved, not rewritten

The sequence below was Era II's direction of record before discovery ran. It is **superseded as an order** and kept verbatim, because a provisional sequence that was honestly held is historical evidence, not a draft to be tidied (§3, principle 8).

```
ASA-2 — Windowed Evidence Seam
  → Agent Registry
  → Live Map Intelligence
  → Heby Intelligence
```

*Why it was retired, as recorded when it was retired:* it was authored before L3, L4, SEC-4 and TB-1 existed. Era I changed what is available to build on — an organization read seam, a Live Map projection, a hardened observation boundary and a named trust boundary — and a candidate that was merely safe to build first is not thereby the right one.

Repository discovery superseded it in four specific places, each recorded below rather than silently dropped:

- **ASA-2 cannot lead**, because the comparable evidence it needs does not exist in the repository in a comparable form.
- **Agent Registry is rejected as previously conceived** — the identity authority it would duplicate already exists.
- **The fifth candidate the sequence predated** — connecting a security surface to the audit sink that already exists — is now **E2-2**.
- **Heby Intelligence moved from last to first**, because Era I created authoritative organizational context *after* Heby Core had already closed, leaving a gap that nothing else in the list closes.

Later intelligence work may still include, **according to dependency discovery**: Director Intelligence · Director Twin foundations · Memory · Learning · Advanced Self-Improving Agents · Organizational Intelligence evolution · Evaluation · multi-agent intelligence. No precise implementation order is fabricated here for systems whose prerequisites have not yet been rediscovered.

```
LOCKED ORDER != PROVISIONAL ORDER != FUTURE DIRECTION
```

### What repository discovery reproduced

Measured at `0005f72`, which is docs-only over the Era I closure baseline `047dde8` — so every `src` measurement in §9 holds unchanged here.

| # | Finding | Measurement |
|---|---|---|
| A | **Heby consumes neither the L3 Organization Authority seam nor the L4 Live Map projection.** | No file under `src/features/heby-*` imports `organization-authority` or `features/live-map`. The importers of L3 are `/director/organization`, its component, and L4's own reader; the importers of L4 are `/live-map` and its canvas. Heby is in neither set. |
| B | **Both seams remain read-only and legitimate to consume.** | Zero `insert`, `update`, `delete` or `transaction` in either `src/features/organization-authority/` or `src/features/live-map/`. L4 already consumes L3, so the composition direction is not hypothetical. |
| C | **Consuming them requires no new authority.** | Both are `async function read…(tenant: TenantContext \| null, deps)` — the tenant is the only parameter, and Heby already carries `TenantContext` in thirteen modules. Heby already consumes a governance read seam of exactly this shape (`heby-commands/read-commands.server.ts` → `governance-activity/observe.server.ts`), so the pattern is released, not invented. |
| D | **S-B has an existing tenant-scoped read-only observation seam that Security Center does not read.** | `governance-activity/read.server.ts` and `act-history-read.server.ts` are tenant-scoped aggregate and paged readers over `audit_log` with zero write verbs. No file in `src/features/security-center/` imports either. Re-measured: **no source carries `state: "connected"`**. |
| E | **S-B has no hard dependency into E2-1.** | *Re-measured at `dfa7624`, and the original wording is corrected here rather than restated:* neither directory references `organization-authority` or `features/live-map` — zero hits in both. `governance-activity/` references Heby not at all. `security-center/contracts.ts` does carry **type-only** imports of `@/features/heby-integration` and `@/features/heby-actions` — true at `0005f72` as well, so this is a wording defect in the finding, not a change E2-1 caused. Neither is the Heby answer flow E2-1 touched, and a type import creates no dependency on E2-1's capability. The substantive claim stands: **the dependency runs in neither direction.** |
| F | **Live Map Intelligence has ready-now authoritative layers, and none of them must precede E2-1.** | Tenant-scoped read-only seams already exist for Knowledge (`knowledge/knowledge-read.server.ts`), proposals (`action-authorization/read-action-authorizations.server.ts`), integrations capability (`integration-authority/integration-read.server.ts`) and Governance activity (`governance-activity/read.server.ts`). Candidacy is not admission (see E2-3). |
| G | **ASA-2 still lacks comparable, windowed evidence.** | No time-window predicate exists anywhere in `agent-outcome-observation/`, `agent-evaluation/` or `agent-improvement-hypothesis/`. The counts are unbounded `count(*) filter (…)` over every row that exists; the one `now` parameter classifies permit expiry, not a window. Cumulative totals cannot express before-and-after. |
| H | **Agent identity authority already exists.** | `src/features/agent-identity/` holds create, read and retire. They are also the **only two writers of the `agents` table** in `src`, and both write identity and lifecycle. |
| I | **A generic Agent Registry would duplicate that authority or create a new one.** | `agents` carries **21 behavioural `jsonb` columns** — `reasoning_profile`, `tool_profile`, `allowed_tools`, `execution_defaults`, `cost_limits`, `performance_targets` and the rest. Measured two ways: **no `agents.<column>` accessor for any of the 21 appears anywhere in `src` or `tests`**, and the two writers set none of them. Their only references outside `src/db/schema/` are optional type declarations in `platform-core/agent/types.ts` — a type is not a reader. The genesis ceremony writes none of them and says why: *"writing a plausible value would be the first lie in the record."* |
| J | **Internal organization structure remains unavailable.** | `db/schema/organization` and `db/schema/department` have **zero importers outside `src/db/schema/`**. The sole reference anywhere else is `tests/l3-organization-authority/firewall.ts`, which names them as *forbidden*. Unchanged from §9. |

One finding was **understated** by discovery rather than contradicted, and the stronger reading is recorded here: **S-B is already a named concept in released repository evidence.** `tests/sec4-security-boundary/firewall.ts` carries a section titled *"THIS GATE ADMITS S-B"* which names `S_B_READ_SEAMS` as exactly those two readers and asserts, at SEC-4 time, that the Security Center firewall would not refuse them. E2-2 therefore begins against a gate that was written to admit it.

No finding was contradicted by the repository.

### E2-1 — Heby Organizational Intelligence Foundation · **CLOSED**

```
E2-1 = CLOSED
IMPLEMENTED · RELEASED · PUSHED · NOT DEPLOYED
```

Released at `dfa76248c38bad2c994e1494ac41896296b09067`, on `main`, and pushed — `git ls-remote` reports the same SHA at `refs/heads/main`, 0 ahead / 0 behind. **It is not deployed.** No repository evidence records a deployment of this commit, and until one exists the released capability is not running for any customer.

```
RELEASED != DEPLOYED
```

#### What E2-1 actually delivers

One thing, stated narrowly:

```
HEBY
  ↓ consumes, as ordinary evidence
ORGANIZATION AUTHORITY (L3)
```

Heby can now ground an answer in **the organization this tenant IS** — read from the released Organization Authority through a normal Heby evidence source. Re-measured at `dfa7624`, the essential properties are:

| Property | Measured state |
|---|---|
| Source class | **`organization`** — admitted through the closed `HebySourceClass` vocabulary and the pure resolver's exhaustive `switch`, not around them |
| Evidence standing | **Authoritative** (`authoritative: true`) — `companies` IS the organization record and L3 is its released read authority |
| Truth owner | **Organization Authority remains the owner.** Heby is a consumer and holds neither `readOrganizationAuthority`, nor `companies`, nor a database handle |
| Projection location | Inside the authority — `organization-authority/heby-organization-source.server.ts`. Its **only** value import is `./read-organization.server`; everything else is a type |
| Live Map | **Not on the dependency path**, at any depth (see §9) |
| Internal structure | **Unavailable**, and carried as the authority's own refusal sentence **verbatim** |
| Agents | **Not admitted.** Durable agent identity belongs to the Agents product line and would need its own class and its own admission |
| Persistence | Zero new persistence. Schema delta 0 · migration delta 0 · **ledger 39, unchanged** · writer delta 0 · dependency delta 0 |
| UI | **Zero UI architecture change** — no file under `src/app/` or `src/components/` was touched |
| New authority | **None.** No lifecycle, authorization, execution, organization, Live Map, agent, Governance or provider authority was created |
| TB-1 | **Unchanged.** No new trust class and no new model-request field; the evidence reaches the model as `untrusted-content` like every other piece of grounding |

What travels under the class: the organization's name, slug, lifecycle status, tenant status, origin ceremony, a **count** of live human members, and the authority's statement that internal structure has no owner. The citation reference is the **slug**, never the tenant id.

```
ORGANIZATION IDENTITY  != ORGANIZATION STRUCTURE
HUMAN MEMBER COUNT     != MEMBER ROSTER
AUTHORITATIVE EVIDENCE != INSTRUCTION
HEBY                   != ORGANIZATION AUTHORITY
```

#### What E2-1 does NOT mean

Recorded because a closure that omits its own limits is not a truthful closure:

- **Internal organization structure is still unavailable.** No department, team, reporting line, roster, individual member, role, band or permission is readable — not filtered out, but **absent from the contract**: L3 measured that `roles` has no `organization_id`, and `organizations`/`departments` have no writer and no reader. There is no field to read.
- **Agent intelligence is not part of E2-1.** No agent fact travels under this class.
- **Live Map is not a Heby domain seam**, and **a future Live Map layer does not automatically become Heby evidence.** E2-3 adding a domain to `LiveMapProjection.domains` cannot reach model context, because Heby is not downstream of that array at any depth.
- **No new execution authority exists.** No new Governance authority exists. No provider mutation authority exists.
- **Prompt injection is not solved.** TB-1's recorded limits are unchanged: `structurallyIsolatedInInferenceRequest: false`, `restsOnModelCompliance: true`, `detectsInjectedInstructions: false`.
- **E2-1 is not deployed.**
- **Heby Intelligence is not complete.** E2-1 is one bounded foundation milestone — the organization admitted as one source class — and nothing wider.

```
E2-1 CLOSED         != HEBY INTELLIGENCE COMPLETE
STRUCTURE UNAVAILABLE != STRUCTURE EMPTY
FUTURE LIVE MAP LAYER != AUTOMATIC HEBY EVIDENCE
```

#### One product-intent line the implementation contradicted

This section previously recorded, as product intent, that Heby would *"reason over the admitted Live Map projection"* and *"reference Live Map context where legitimate."* **E2-1 Discovery & Design rejected that**, and the released firewall now asserts its absence. The intent is corrected here rather than deleted: it was honestly held before the two type declarations that decided it were read, and §3 principle 8 keeps superseded positions visible.

#### Validation as released

`568/568` suites pass at the release commit. Re-run at `dfa7624` for this alignment, narrowly: the three E2-1 suites (`organization-grounding`, `grounding-firewall`, `bite-proofs` — **9 mutations, all bit**), the two suites E2-1 repaired (`heby-integration/contracts`, `int5a-flow/bite-proofs`), and `l3-organization-authority/firewall`. All six pass.

### E2-2 — Security Observation Connection over authoritative records (S-B) · **CLOSED**

```
E2-2 = CLOSED
IMPLEMENTED · RELEASED · PUSHED · NOT DEPLOYED
```

Released at `7b30893`, learnings at `e5dd1bc`, both on `main` and pushed. **It is not deployed.** No repository evidence records a deployment, and until one exists the released capability is not running for any customer.

```
RELEASED != DEPLOYED
```

#### What E2-2 actually delivers

One thing, stated narrowly:

```
SECURITY ROUTE
  ↓ resolves the session tenant, then composes
GOVERNANCE-ACTIVITY SECURITY OBSERVATION PROJECTION
  ↓ observeRecordedActHistory
BOUNDED READER  →  audit_log
```

The Security Center can now observe **the governed acts Hebun itself recorded for this tenant**. Re-measured at `e5dd1bc`:

| Property | Measured state |
|---|---|
| Connected source classes | **Exactly one — `audit`.** The other nine keep their released states; `hasConnectedSecurityFeed()` computes `true` from the map |
| Connected domains | **Exactly one — `data-access`**, the row bound to that source class. Its detail denies data classification, DLP and exfiltration detection |
| Evidence standing | **Derived.** `authoritative` is the literal `false`, so claiming otherwise is a compile error as well as a test failure |
| Truth owner | **`audit_log` remains the authority**, written by nine `governance-audit` writers and by nothing else |
| Projection location | Beside the readers — `governance-activity/security-observation-source.server.ts`. Its only value imports are `./contracts` and `./observe.server` |
| Security Center holdings | **No database handle, no writer, no query, no tenant predicate, and no `features/governance` import.** The released token firewall and SEC-4's handle ban both pass unweakened |
| Tenant flow | `resolveTenantContext()` → the seam's own SQL predicate, verbatim. **No tenant-id parameter exists**, so a cross-tenant read is unrepresentable |
| Admitted fields | Eight recorded-act facts, named one by one — plus the independent total, truncation, read time, provenance and limits |
| Withheld | All ten `WITHHELD_AUDIT_COLUMNS` — no actor id, no entity id, no jsonb payload, no principal hash |
| Bounds | The released page limit of 20, with the total counted **independently** so truncation is visible rather than capped |
| Freshness | **A read taken for the request.** Not a stream, not continuous monitoring, and the surface says so |
| Persistence | Zero. Schema delta 0 · migration delta 0 · **ledger 39, unchanged** · writer delta 0 · dependency delta 0 |
| New authority | **None** |

Three outcomes are kept apart, because collapsing any two is the defect the slice exists to prevent: `recorded`, `known-empty` (the ledger was read and holds nothing — a fact about the organization), and `unavailable` with three distinct reasons that never merge.

```
AUTHORITATIVE RECORD != AUTHORITATIVE OBSERVATION
DERIVED OBSERVATION  != AUTHORITATIVE SECURITY TRUTH
KNOWN EMPTY          != UNAVAILABLE
REQUEST-TIME READ    != REAL-TIME STREAM
ZERO RECORDED ACTS   != SECURE
```

#### What E2-2 does NOT mean

- **No Security Finding authority.** None existed and none was created; `isBreachConfirmable()` is still `false`.
- **No Security Incident authority.** `incidents` is typed `readonly never[]` — an incident is unconstructable, which is stronger than empty.
- **No policy authority and no trust authority.** Both still measure UNAVAILABLE (§9).
- **No security score**, and none is derivable from activity: more recorded acts do not mean less secure, and fewer do not mean more.
- **No forensic completeness.** `audit_log` records what authorized actors did; it evidences no intrusion.
- **No real-time stream, no live feed, no incident or threat detection, no autonomous response**, and no Security execution or authorization authority.
- **E2-2 is not deployed.**
- **Security is not complete, and the Security Command Center is not complete.** One derived observation is connected; nine source classes are not.

#### The bounded prerequisite, and what it turned out to be

SEC-4 retired three false Security denials and guarded **one file**, so two went on being served from `domains.ts` and a third from `pipeline.ts`. All three are repaired and SEC-4's truth scan now covers every entry point.

Two further defects were found by **running** rather than reading, and both are recorded because neither was visible to design review:

- The full suite failed on `s1-flow`. Heby's `/security` command reads the same source map from outside every Security Center guard, and would have announced *"A live security feed is connected"* while listing that same class under *"Not connected"*. Repaired and pinned.
- An E2-2 bite-proof **survived**: no test anywhere asserted that the reader's tenant expression references `audit_log.tenant_id` — the released guard counts the expression and its two uses, all of which still pass when it is gutted. E2-2 inherits that predicate for its tenant isolation, so it now asserts its content.

SEC-4's transitive floor moved from `[]` to the exact thirteen-file session/handle enumeration, as SEC-4 itself instructed, plus a second assertion that the **read path contributes zero writers** — every writer in that floor arrives through `resolveTenantContext`, not through the evidence.

#### Validation as released

`572/572` suites pass. **18 E2-2 mutations bite, 13 SEC-4 mutations bite, zero residue.** Typecheck clean, lint 14 pre-existing warnings and zero new, build compiles.

### 12.2 Deployment truth — a correction to how it was being decided

Every Era II closure above recorded **NOT DEPLOYED**, justified by the sentence *"no repository
evidence records a deployment."* That reasoning was wrong, and the wrongness is worth keeping rather
than quietly overwriting: **a deployment does not leave repository evidence.** It lives in the
hosting platform, and nobody had looked there.

Measured directly at the platform: `www.hebuntech.com` is aliased to the `hebun-ai-recovered`
project, which **deploys to production automatically on every push to `main`**. The two pushes that
released E2-3 produced two production deployments, the second created six seconds after the
`3eb99af` commit; LMX-1's push produced another, `dpl_C8uP8jbspvnz13Mw7Pno3JgsBBNA`, which the
production alias now resolves to.

So the correct distinction is not deployed-versus-not. It is:

```
DEPLOYED != PRODUCTION-ACCEPTED
```

**E2-3 and LMX-1 are DEPLOYED**, measured. Neither is production-accepted: nobody has verified the
authenticated rendering in production, which needs a real session this work does not create.
*(That last sentence was true when written and is now **superseded by §12.3** — the session was
created, and both are production-accepted. It is kept because the state it records is evidence.)*

**E2-1 and E2-2 are recorded as `deployment not measured` rather than re-labelled deployed.** The
same automatic mechanism was almost certainly in force at their commits, but *almost certainly* is
not a measurement, and the defect being corrected here is precisely the habit of inferring a
deployment fact from something that cannot carry it.

What production acceptance would require, stated so it is not mistaken for done: an authenticated
session on `www.hebuntech.com` opening `/command`, `/live-map` and the Security Center and
confirming the rendered surfaces against this document. Until then:

```
DEPLOYED · AUTHENTICATED PRODUCT ACCEPTANCE UNAVAILABLE
```

**The paragraph and the block above are SUPERSEDED for E2-3 and LMX-1 by §12.3**, and kept verbatim
because a state that was honestly held is historical evidence rather than a draft to be tidied (§3,
principle 8). They still stand for every other milestone: E2-1 and E2-2 remain
`deployment not measured`, and the Security Center has had no authenticated production acceptance.

### 12.3 Production acceptance — E2-3 and LMX-1 · **PRODUCTION-ACCEPTED**

```
E2-3   = PRODUCTION-ACCEPTED
LMX-1  = PRODUCTION-ACCEPTED
```

Deployment was never the thing standing between these two milestones and production acceptance. The
code had been running since the pushes recorded in §12.2. What stood in the way was that the
**production database was behind the release**: its applied migration ledger was at **37** while the
repository authored **39**. Migration 38 adds `heby_origination_invocations.agent_id`, and two of the
eight released Agent Outcome readers name that column — so on production both statements failed,
`readAgentOutcomeCore` returned `unavailable`, and every agent node on the authenticated Live Map
rendered `Outcome observation unread`. Nothing was broken in the deployed code, and nothing there
needed fixing.

**Production migration repair 37 → 39 — SUCCESSFUL.** The authorized `platform:migrate` ceremony was
run by the Director against the production target and applied exactly two migrations:
`20260828173456_sia26_origination_agent_attribution` and
`20260828190630_sia3_agent_improvement_hypothesis`. It reported schema converged, its backup
validated, and its organizational fingerprint unchanged across every counted table.

**Independently verified, read-only, against the production target.** The ceremony's own report is
not the measurement; a separate read-only pass was taken afterwards and is what this section records.

| Measured | Result |
|---|---|
| Target | Bound by `pg_control_system().system_identifier` and `current_database()` before any number was trusted, because a schema fingerprint cannot identify a deployment (G4). PostgreSQL **18.6**. **Both pin values stay out of band and are deliberately not recorded here** — that is G4's design, and this repository is public |
| Ledger | **39 applied, converged**, digest `bbc1d66cdcfddea3292b46361a6a4856` equal to the canonical digest of this checkout |
| Strength of that claim | **exact canonical hash prefix, in order — not a matching count.** A count cannot tell a target missing migration 12 from one missing 34, nor one whose migration 20 was applied from a file later edited |
| Migration 38 structures | `agents_tenant_id_uq`; `heby_origination_invocations.agent_id` `uuid` **nullable**; FK `heby_origination_invocations_tenant_agent_fk` on `(tenant_id, agent_id)` `ON DELETE RESTRICT`; index `heby_origination_invocations_tenant_agent_idx` |
| Migration 39 structures | `agent_improvement_hypotheses` present with its five CHECK constraints, three foreign keys and three indexes |
| Historical integrity | attribution conflicts **0** · FK orphans **0** · `agent_improvement_hypotheses` rows **0** · organizational fingerprint unchanged |
| Attribution | **no backfill was invented.** The one historical invocation predates attribution and remains `agent_id NULL` |

**`__drizzle_migrations.created_at` is the authored journal timestamp, not the moment a migration was
applied to production.** Drizzle stores the journal's `when`, so those values are properties of the
repository's files. Reading them as an application time would be the easiest wrong sentence to write
about this repair, and no measurement here rests on them.

**Server-side production acceptance — PASS.** All eight released Agent Outcome readers return
`status: "read"` against production, where two of them previously could not run at all. Measured
production truth for the one durable agent:

| | |
|---|---|
| Proposals filed | **2** — both awaiting a decision, 0 withdrawn |
| Governance | approved **0** · rejected **0** · permits issued **0** · approved-never-executed **0** |
| Execution | attempts **0**, and all five outcome classes 0 |
| Model | linked invocations **1** |
| Selection | attributed **0** |
| Provenance | historically unattributed **1** · attribution conflicts **0** |

**The zero selection attribution is correct, not missing data.** The single recorded invocation was
written before attribution existed; it stays `agent_id NULL` for ever, and the reader counts it at
the tenant level as historically unattributed rather than assigning it to the only agent present.
Inventing that link would have been the one edit that made every number on the surface look better
and one of them false.

Boundaries were re-measured on the same pass: a null tenant returns `no-authorized-tenant-context`; a
foreign tenant returns a successful read holding **no Tenant Zero data**; an absent `DATABASE_URL`
returns `unavailable` rather than a fabricated zero; a remote control-plane target without the
explicit flag is refused; and the server-only seams refuse a browser runtime.

**Authenticated production UI acceptance — PASS.** The Director authenticated to
`www.hebuntech.com` and inspected the Live Map agent inspector directly. It rendered Heby *in
service* with 2 filed, 0 approved and 0 never executed, and the full derived block — three activity
counts, eight governance counts and six execution counts — agreeing with the independently measured
server-side truth. `AUTHORITATIVE · DURABLE AGENT IDENTITY` rendered as a block visibly separate
from `DERIVED · AGENT OUTCOME OBSERVATION`; the four execution non-claims were visible; and the
`belongs-to` edge still stated `agents.tenant_id` as its basis while claiming no departmental
placement, ownership or assignment. The `Outcome observation unread` state is gone.

**Two independent measurements, and they agree.** That agreement is the whole content of the
acceptance: the server-side pass could not see what a rendered surface says, and the authenticated
pass could not prove what the database holds.

```
MIGRATION APPLIED      != APPLICATION ACCEPTED
SERVER-SIDE PASS       != UI ACCEPTED
UI RENDERED            != EXECUTED
APPROVED               != EXECUTED
PROVIDER ACCEPTED      != DELIVERED
DERIVED OBSERVATION    != AUTHORITATIVE ORGANIZATIONAL TRUTH
HISTORICALLY UNATTRIBUTED STAYS HISTORICALLY UNATTRIBUTED
```

**What this acceptance does not open.** It closes no era, selects no milestone and creates no E2-4.
Era II remains **OPEN with no active milestone** (§20). E2-1, E2-2 and the Security Center are
untouched by it and remain without authenticated production acceptance.

**One non-blocking follow-up candidate, recorded and NOT scheduled.** Every one of the eight readers
ends in a bare `catch { return { status: "unavailable", reason: "read-failed" } }`. That is what the
behind-by-two production database actually looked like from the outside: a surface saying the
observation was unread, naming no cause, with the missing column never mentioned. The refusal was
honest and fail-closed — it invented nothing — but it cost the incident its diagnosis. This
repository has recorded the same shape once before, as *"a swallowed `persistence-unavailable` …
exactly the failure mode a catch-all refusal is worst at explaining"* (learnings, G-series). It is a
**candidate**, not a milestone: nothing here schedules it, and it does not become the next Era II
item by being written down.

### 12.4 E2-4 — Organizational Attention Observation · **CLOSED · PRODUCTION-ACCEPTED**

```
E2-4 = CLOSED · PRODUCTION-ACCEPTED
IMPLEMENTED · RELEASED · PUSHED · DEPLOYED (COMMIT-BINDING VERIFIED) · PRODUCTION-ACCEPTED

AGE     != IMPORTANCE
WAITING != LATE
NO THRESHOLD IS A POLICY
```

**Activated by Director decision, not by numbering.** Era II's bounded order ended at E2-3 and LMX-1
followed it as a product-experience milestone. This is the first Era II milestone selected from a
read-only discovery pass over measured repository reality, which is exactly how §12 said the next
one had to be chosen. **The sentences above saying "no E2-4 exists" recorded a true state and are
superseded by this section**; they are kept because a state honestly held is evidence (§3,
principle 8).

#### The finding it was chosen for

Every durable authority in this repository writes a timestamp, and **nothing read one.** Measured at
activation: `created_at` NOT NULL on `heby_action_requests`, `action_permits`,
`action_execution_attempts`, `heby_origination_invocations`, `agents`, `decision_records`,
`knowledge_facts` and `work_artifacts`; `occurred_at` NOT NULL on `audit_log`. And **zero** elapsed,
age, waiting-since or oldest computation anywhere in `action-authorization/`,
`agent-outcome-observation/`, `governance-activity/`, `live-map/` or `command-overview/`. The
released queue reader had been projecting `proposedAt`, `issuedAt`, `expiresAt`, `consumedAt` and
`revokedAt` as ISO strings since R3A, and every consumer dropped them.

So Hebun could say how many proposals were waiting and not how long. E2-4 reads what was already
there.

#### What it delivers

| | |
|---|---|
| Five authoritative bases | `action-request.created_at` · `action-request.approved_at` · `action-permit.issued_at` · `action-permit.expires_at` · `audit-log.occurred_at` — a CLOSED union, each naming one column on one table owned by one released authority |
| Four observations | awaiting a decision (count + oldest filed) · approved with no attempt recorded (count + oldest approved) · authorized and unspent (soonest expiry, longest held) · most recent recorded act |
| Heby | the `operations` source class gains a connected reader for the first time, **appended to** what the Executive Overview already contributed rather than replacing it |
| Command | each waiting item carries its own age; the oldest and the awaiting count come from an unbounded aggregate |
| Decisions | the same duration as ordinary metadata beside each proposal |
| Live Map | a factual elapsed annotation on the agent node that already exists, in its own field under its own authority |
| Persistence | **NONE.** Schema delta 0 · migration delta 0 · **ledger 39, unchanged** · authoritative writer delta 0 · node-kind delta 0 · edge-kind delta 0 |

#### The hazard that required one new statement

`readPendingActionRequests` is `orderBy desc(created_at) limit 50`. **Newest first, bounded.** So the
oldest pending proposal is the first row that reader drops — silently, and precisely when a tenant
has enough waiting work for the answer to matter. Deriving "oldest awaiting" from it would produce a
figure that is correct on small tenants, wrong on large ones, and indistinguishable between the two.

That is R6B's finding restated for time, with a sharper edge: the ordering actively selects against
the answer. The remedy is the same one — an aggregate that needs no bound at all.
`awaiting-decision-aggregate.server.ts` contains no `.limit(`, `.offset(` or `fetch first` anywhere,
kept in its own file for R7.1.1's reason so both properties stay checkable. A postgres test builds a
tenant with sixty pending proposals, measures that the released list reader **cannot** see the
oldest, and measures that the aggregate can.

#### Two boundaries E2-4 did not cross, and one claim it had to correct

**The execution ledger was dropped, not argued for.** An earlier draft derived "how long has the
longest attempt been awaiting an outcome" from `readExecutionLedger`. GE-1 pins that read to exactly
one caller — the `/approvals` route — so the durable record of irreversible acts is read at one
place and no second surface can render a divergent execution history. The observation was removed
and a firewall now asserts that no E2-4 module reads it. `approvedUnexecuted` survives because it is
different in kind: it counts proposals with **no attempt at all**, through a `not exists` inside
action-authorization's own aggregate, and reads no execution history.

**`operations` was not an empty class, and the first draft deleted evidence.** The discovery pass
recorded it as declared-but-unconnected; the pure resolver in fact fills it from the Executive
Overview's operational sections. Substituting a fresh resolution — which is correct for Knowledge,
Governance, Integrations and Organization, whose pure defaults carry nothing — silently removed
them. R2C's released prompt-injection test caught it, because the poisoned section it tracks lives
in exactly that class.

```
A CONNECTED READER MAY ADD EVIDENCE. IT MAY NOT DELETE ANOTHER SOURCE'S.
```

#### What E2-4 is NOT, and structurally cannot become

`ElapsedObservation` carries a duration, its basis, its evaluation instant and a direction. It has
**no severity, no priority, no level, no band, no colour and no flag**, and the suite asserts that
key list by equality — a representation that cannot express a judgement cannot leak one, the same
mechanism SIA-2 used when it refused to divide. There is no urgency, threshold, target, SLA,
escalation, notification, scheduler or ranking, and none is one edit away.

A future timestamp returns **nothing**, never a negative and never a clamp to zero: a proposal filed
in the future is inconsistent data, not an age. Nothing awaiting is a count of zero and **no oldest
at all**.

The released `ExecutionLedgerEntry.requiresAttention` predicate stays **status-derived**: a firewall
asserts no elapsed input reaches it, because age leaking into that predicate is the single edit that
would turn this milestone into a policy authority.

```
AGE                  != IMPORTANCE
WAITING              != LATE
OLD                  != URGENT
NO THRESHOLD IS A POLICY
OBSERVATION          != DECISION
OBSERVATION          != AUTHORIZATION
OBSERVATION          != EXECUTION
UNAVAILABLE          != ZERO DURATION
ANNOTATION           != CLASSIFICATION
```

A future policy authority may one day decide what a duration means. **E2-4 does not**, and creating
one requires its own discovery and its own Director authorization (§18, rules 6 and 8).

#### Validation as released

`587/587` suites pass. Typecheck clean, lint 14 pre-existing warnings and zero new, build compiles.
Three released proofs were repaired rather than weakened: CMD-B1's enumerated import pin grew 4 → 5,
APP-1's permitted-reader list gained its first feature module **and** a direct assertion that the
composition holds no statement of its own, and E2-1's M9 bite-proof anchor was re-pointed after a
variable rename — the harness reported *"the mutation would prove nothing"* rather than passing,
which is the behaviour that makes another phase's proof recoverable instead of silently retired.

#### Production acceptance · **PRODUCTION-ACCEPTED**

```
DEPLOYMENT COMMIT-BINDING  = VERIFIED
SERVER-SIDE ACCEPTANCE     = PASS
AUTHENTICATED UI ACCEPTANCE = PASS
E2-4                       = PRODUCTION-ACCEPTED
```

**Deployment commit-binding VERIFIED, not inferred.** The production deployment serving the
authenticated application reports `target: production`, state `READY`, and a `gitSource.sha` **equal
to the released commit**. That is the platform's own attestation of which commit produced the running
build — distinct from a matching build time, a matching alias or a matching page. §16 requires a
closure record to state which of its separate states was actually reached; all three are reached
here, and the deployment one is recorded **at the strength it was measured** — commit-binding
**VERIFIED**, not **INFERRED**, which is the weaker verdict this pass would have had to record had
the platform been unable to attest a commit. The production runtime carries both `DATABASE_URL` and the explicit
remote control-plane flag, so all four observation blocks resolve their reads from environment
exactly as the released code intends.

**Server-side production acceptance — PASS.** The released `readAttentionObservation` was run against
the production target read-only, under **one pinned evaluation instant**, and every figure it
returned was then re-measured by independent SQL. The two agree. As with §12.3's repair, **the target
was bound by `pg_control_system().system_identifier` and `current_database()` before any number was
trusted, and both pin values stay out of band** — that is G4's design and this repository is public.

| Observation | Measured production truth |
|---|---|
| Awaiting a decision | **3** awaiting · oldest filed **3d 2h** before the pinned instant, from the unbounded aggregate |
| Approved with no attempt recorded | **0**, and **no oldest at all** — `null`, never a zero duration |
| Authorized and unspent | **0 active** · soonest expiry `null` · longest held `null`. **0 permit rows exist**, so the 50-row bound on the permit reader cannot bite and the zero is exact |
| Most recent recorded governed act | **18** recorded acts · **18h 22m** since the most recent |
| Ledger | **39, unchanged.** No migration was run, no production row was written, no source was changed |

**Every zero was measured, and the distinction held.** `approvedWithoutAttempt: 0` arrives with
`oldestApproved: null`, and `active: 0` with both durations `null` — the surfaces render a count and
**no age of nothing**. No block returned `unavailable`, so no zero on this pass is standing in for a
failed read.

**Authenticated production UI acceptance — PASS.** The Director authenticated and inspected the
production surfaces directly. `/approvals` rendered the production decision queue with elapsed time
as neutral metadata; `/command` rendered the waiting items with the same figures in its own
subordinate treatment; and the `/live-map` Heby inspector rendered **`DERIVED · ORGANIZATIONAL
ATTENTION OBSERVATION`** with *Oldest proposal awaiting a decision: 2d 11h* and its basis stated as
`action-request.created_at`. **`AGENT OUTCOME` remained a visibly separate block** — E2-3's derived
observation and E2-4's are not merged into one. The non-claims were preserved on the surface, and
**no priority, urgency, SLA, overdue, severity or risk classification appeared anywhere.**

**The Live Map figure differs from the queue's oldest, and that is the annotation being correct.**
`/approvals` reports the oldest of **all** pending proposals; the Live Map annotation is
**agent-scoped** and reports the oldest proposal filed **by that agent**. The oldest proposal overall
was filed by a human, so the two numbers must not match. A single figure on both surfaces would have
meant the agent node was rendering a tenant-wide total under an agent's name.

**Two independent measurements, and they agree.** As in §12.3, that agreement is the whole content of
the acceptance: the server-side pass cannot see what a rendered surface says, and the authenticated
pass cannot prove what the database holds.

```
COMMIT-BINDING VERIFIED != COMMIT-BINDING INFERRED
SERVER-SIDE PASS        != UI ACCEPTED
MEASURED ZERO           != UNAVAILABLE
AGENT-SCOPED OLDEST     != TENANT-WIDE OLDEST
RENDERED DURATION       != A JUDGEMENT
```

**What this acceptance does not open.** It closes no era, selects no milestone and **creates no
E2-5.** Era II remains **OPEN with no active milestone** (§20). **ASA-2 stays blocked** — elapsed time
is not a window — and Director Intelligence stays outside the sequence. E2-1, E2-2 and the Security
Center are untouched by it and remain without authenticated production acceptance.

**No production defect was found, and nothing was changed to obtain this acceptance.** Source delta
0, schema delta 0, migration delta 0, production row delta 0.

### 12.5 E2-5 — Heby Agent Grounding · **CLOSED · PRODUCTION-ACCEPTED**

```
E2-5 = CLOSED · PRODUCTION-ACCEPTED
IMPLEMENTED · RELEASED · PUSHED · DEPLOYED (COMMIT-BINDING VERIFIED) · PRODUCTION-ACCEPTED

RUNTIME AGENT != WORKFORCE IDENTITY
OUTCOME       != MANDATE
APPROVED      != EXECUTED
```

**Selected from measured repository reality, by Director decision, exactly as §12 requires.** The
measurement that chose it is one line: **no `heby-*` module imports `agent-identity` or
`agent-outcome-observation` at any depth.** E2-3 released the Agent Outcome Observation and had it
production-accepted; `/agents` and `/live-map` consume it; Heby does not. So after E2-4 gave Heby
counts and durations, Heby still could not name a single agent — **including itself**, since Tenant
Zero's one durable agent is Heby.

#### Why this is a new class and not the one that already looked right

`workforce` was the obvious home and it is the wrong one. Its released registry profile states the
boundary in the words a Director's answer is composed from:

> "Organizational workforce identity — not a runtime agent."

That class is chartered for the humans an organization is made of, and Hebun holds no authority for
them — L3 measured that `roles` carries no `organization_id`, that `organizations`/`departments`
have no writer and no reader, and that the organization record carries a member COUNT and no roster.
Routing a runtime agent through it would make an agent indistinguishable from an employee **and**
connect a class whose actual subject Hebun still cannot see.

So `agents` is its own class, for the reason `work-artifacts`, `external-recipients`, `integrations`
and `organization` are their own classes: **a different authority owner.** Adding a class widens a
contract over an authority that was already released and production-accepted; it creates none.

#### Why E2-1's "admits no agent" is not contradicted

E2-1's released firewall says: *"E2-1 ADMITS NO AGENT. Live Map projects a durable agent beside the
organization. **This class** does not, and must not start to merely because the map already does."*

The scope is the sentence's own subject. E2-1's point was that an agent must not arrive as a
property of the **organization record**, smuggled in because a rendering put the two side by side.
That rule is untouched and now checked twice over — E2-5's firewall walks the organization
projection's import closure and asserts it reaches nothing in the observation authority.

#### What it delivers

| | |
|---|---|
| Source | E2-3's `agent-outcome-projection.server.ts`, the **owner-side** seam — never `live-map-agent-outcome.server.ts`, which sits in the same directory |
| Items | One per durable agent: name, in service or retired, established, proposals filed, awaiting a decision, withdrawn, governance approvals and rejections, permits issued, approvals with no execution attempt, execution attempts, provider acceptances and refusals, execution failures, outcome unknown |
| Standing | **DERIVED — `authoritative: false`.** E2-3 released the observation as derived and the authenticated map labels it so; importing it may not upgrade it in transit |
| Declared by | **Command only**, on E2-1's precedent. `workforce` deliberately does not gain it |
| Persistence | **NONE.** Schema delta 0 · migration delta 0 · **ledger 39, unchanged** · authoritative writer delta 0 · node-kind delta 0 · edge-kind delta 0 |

#### The defect the release found, in its own code

The first draft's evidence line read `approved 4 · rejected 0`. `detail` flows into Heby's **own**
deterministic prose, and the released `validateResponse` scans that prose for
`FORBIDDEN_ACTION_CLAIMS` — `approved`, `rejected`, `authorized`, `executed` — by bare substring. So
the validator withheld the **entire response**: every answer that cited an agent would have rendered
as *"Response withheld"*, and the milestone's whole product value would have been invisible.

The guard was right to fire on a crude reading, and **the wording is what changed, not the guard** —
the precedent this repository has already set twice, in E2-1's ordinary fixture name and CMD-B1's
renamed field. The counts became count nouns (`governance approvals`, `governance rejections`,
`approvals with no execution attempt`), which is also more accurate: `governance.approved` is a
count of records Governance produced, not an assertion by the sentence's author that anything was
approved. The numbers are identical and nothing is hidden. A test now pins the detail line against
every forbidden claim, so a later readability edit cannot silently reintroduce a withheld answer.

```
A RELEASED GUARD FIRING ON HONEST PROSE IS A WORDING PROBLEM, NOT A GUARD PROBLEM.
```

#### What E2-5 is NOT, and structurally cannot become

No agent id travels — `AgentOutcomeObservation` carries none, because E2-3 put the id on the
**outside** as a join key. *(Narrowed by AP-1, Director 2026-10-07: the agentId is the authoritative
citation key and may appear only in the internal `recordRef` `agent/<agentId>`; never in model
grounding, a label, a detail line or a user-facing explanation. The `agents` class stays withheld
from the model. See `runtime/hebun-ap1-plurality-foundation.md`.)* No capability, permission, owner, mandate, instruction, prompt or model
output travels, because the observation holds no field for any of them: they are **absent, not
filtered**. Heby gained no agent authority, no lifecycle act and no writer — the projection's whole
import closure is asserted write-free, and the walker follows `export … from` because
`@/features/agent-identity` re-exports two lifecycle writers.

A tenant with no agents is `resolved` with one item saying so; a read that could not run is
`unavailable`. Those must never merge, for E2-3's own stated reason — collapsing them would let a
broken read render as a clean, empty workforce.

```
RUNTIME AGENT      != WORKFORCE IDENTITY
OUTCOME            != MANDATE
APPROVED           != EXECUTED
ACCEPTED           != DELIVERED
NO ATTEMPT         != A FAILED ATTEMPT
UNAVAILABLE        != NO AGENTS
DERIVED OBSERVATION != AUTHORITATIVE ORGANIZATIONAL TRUTH
NEW SOURCE CLASS   != NEW AUTHORITY
```

#### Validation as released

`588/589` suites pass, typecheck clean, lint **0 errors and 14 pre-existing warnings — zero new**,
build compiles.

**The one failure is NOT green and is not restated as one.** `k2-flow/create-and-read-postgres`
failed its own concurrency assertion — *"exactly one creation won"*, `['created','unavailable']`
where it expected `['created','duplicate']`. K2 imports `answerHebyModelRequest`, which this phase
edits, so it could not be dismissed as unrelated by inspection. It was measured instead: **8 runs
with the change gave 7 pass / 1 fail, and 8 runs in a clean worktree at the released baseline
`7ffa328` gave 7 pass / 1 fail with the identical assertion and identical values.** A pre-existing
contention flake in Knowledge creation, unchanged by E2-5 and not repaired by it. **Two released proofs were repaired rather than weakened.** E2-1's agent ban scanned the
WHOLE grounding for `[agent`, an exact proxy for its claim only while no agent class existed; it is
now scoped to E2-1's own grounding line **and** to the organization resolution itself, which is
strictly stronger — the old regex would have passed an organization line carrying an agent name
without that literal token. And `heby-integration`'s enumerated source-class list grew 12 → 13,
which is that pin working exactly as its comment says: *"a new source class cannot appear without
somebody stating it here."*

#### The production defect found at the acceptance gate, and fixed

E2-5 was deployed with commit-binding VERIFIED and its server-side smoke passed. The Director's
first acceptance question — *"What durable agents does this organization have?"* — was answered
correctly. The second — *"What has Heby proposed, and what became of those proposals?"* — was
**WITHHELD**: *"Heby could not produce a response that passed validation."*

Nothing had claimed an action. `validateResponse` scanned the answer for `FORBIDDEN_ACTION_CLAIMS`
by **bare substring**, and the honest answer to that question is unsayable without the word
"approved". Both paths failed for the same reason: Heby's deterministic composition carried E2-4's
evidence labels *"Approved with no execution attempt recorded"* and *"Authorized and not yet used"*,
and the model's own prose said *"Neither has been approved or rejected"*.

The owner is `heby-runtime/response-validator.ts`, not either grounding source — rewording E2-4's
labels would have fixed the deterministic path and left the model path broken, and a model cannot be
reworded. The rule was narrowed to the guarantee it always carried, **by semantics rather than by
vocabulary**: no verb was added or removed, and a consequential act is still refused unless it is
negated with the negation attached to the verb, or attributed to a named non-Heby actor.
Self-attribution — `I`, `we`, `Heby` — is refused ahead of both, so `I approved it` fails while
`The proposal was approved by governance` does not. Judged per sentence, so `No issues at all, I
executed it` is still refused.

```
OBSERVATION                    != ACTION CLAIM
PAST RECORDED GOVERNANCE STATE != HEBY EXERCISING GOVERNANCE AUTHORITY
A WORD BAN                     != A SEMANTIC RULE
```

Every released negative is re-proved verbatim in the new regression, including
`heby-runtime`'s *"The deploy was executed."* and `r2c-flow`'s four fabricated claims.

#### Production acceptance · **PRODUCTION-ACCEPTED**

```
RELEASE                     = a9815fb
PRODUCTION VALIDATOR FIX    = 33cd99f
DEPLOYMENT COMMIT-BINDING   = VERIFIED, bound to 33cd99f
SERVER-SIDE SMOKE           = PASS
AUTHENTICATED HEBY ACCEPTANCE = PASS
E2-5                        = PRODUCTION-ACCEPTED
```

**The acceptance surface for E2-5 is Heby itself**, not a rendered dashboard — the milestone's whole
claim is that Heby can answer a question it previously could not. So the gate was two questions put
to the authenticated production assistant, and the second one is the one that mattered.

**Question 1 — *"What durable agents does this organization have?"* — PASS.** Heby named exactly one
durable agent, **Heby, in service**. No second agent, no department, no team, no mandate.

**Question 2 — *"What has Heby proposed, and what became of those proposals?"* — PASS after the fix.**
It was WITHHELD on the first attempt, which is the defect recorded above. Retried unchanged against
the fixed deployment, Heby returned production truth:

| | |
|---|---|
| Durable agents observed | **1 — Heby, in service** |
| Proposals filed | **2** |
| Awaiting a human decision | **2** |
| Withdrawn · governance approvals · governance rejections | **0 · 0 · 0** |
| Permits issued · approvals with no execution attempt | **0 · 0** |
| Execution attempts | **0** |
| Provider acceptances · refusals · execution failures · outcome unknown | **0 · 0 · 0 · 0** |

**Heby stated that both proposals remain awaiting a human decision**, and made **no unsupported
execution, delivery or success claim** — the distinction E2-5 was built to keep.

**The strongest single result is a refusal.** Asked what the proposals were, Heby stated that the
grounding **does not carry the proposal content, subject or details, and did not invent them.**
`AgentOutcomeObservation` holds what became of a proposal and nothing about what it says, so the
honest answer to "what are they?" is that this evidence cannot answer it. A surface that had
supplied a plausible subject would have failed the acceptance while looking more useful.

```
UNAVAILABLE CONTENT != PERMISSION TO DESCRIBE IT
OUTCOME             != SUBJECT
```

**What the capability actually is.** Heby can now ground answers about the organization's durable
runtime agents on **authoritative durable-agent identity** together with the **existing DERIVED Agent
Outcome Observation** — two standings, kept apart. The observation is derived and is never reported
as authoritative identity; the identity record is authoritative and carries no outcome.

**What this acceptance does not open.** It closes no era, selects no milestone and **creates no
E2-6.** Era II remains **OPEN with no active milestone** (§20). ASA-2 stays blocked and Director
Intelligence stays outside the sequence.

### 12.6 E2-6 — Heby Recorded Act Grounding · **CLOSED · PRODUCTION-ACCEPTED**

```
E2-6 = CLOSED · PRODUCTION-ACCEPTED
IMPLEMENTED · RELEASED · PUSHED · DEPLOYED (COMMIT-BINDING VERIFIED) · PRODUCTION-ACCEPTED

A COUNT OF ACTS != A HISTORY OF ACTS
CONSTITUTION    != HISTORY
RECORDED ACT    != ALL ORGANIZATIONAL ACTIVITY
RECENT          != IMPORTANT
CHANGE          != CAUSATION
```

**Selected from a measured gap, by Director decision, as §12 requires.** The measurement is one
line: **no module under `heby-answer/` reads `governance-activity/`'s act history.** R7.1.1 released
`readRecordedActPage` — tenant-scoped, bounded, ordered, fail-closed, counting its own total
independently — and only the Command surface reader consumes it.

So after E2-4, Heby could say *"18 recorded acts, most recent 21h ago"* and could not name a single
one of them. A Director asking **"what changed in this organization?"** got a count and a timestamp.

#### Why it is a new class and not part of `governance`

`governance` is connected (G6C) and carries the **constitution**: the governance authority record,
the genesis session, delegated authority, the member role baseline. Four items about *who holds
authority*, and every one of them **complete**.

This is the opposite kind of fact — *what happened* — and it is **bounded**. Folding a truncated
page in beside complete items would put "is this all of it?" beyond answering under a single
provenance line, which is R6B's defect precisely. So it is its own class, for the reason
`work-artifacts`, `external-recipients`, `integrations`, `organization` and `agents` are: a
different authority owner, here with its own bound and its own outcomes.

#### What it delivers

| | |
|---|---|
| Source | R7.1.1's `observeRecordedActHistory` → `readRecordedActPage`, the released owner-side reader |
| Items | One **coverage** item stating *n of N acts carried, newest first*, then one item per act: entity kind, actor kind, outcome, recording subsystem, authority source, simulation flag, instant |
| Standing | **DERIVED — `authoritative: false`**, because the released `RECORDED_ACT_HISTORY_BOUNDARY` declares `isAuthoritative: false` and a consumer may not disagree with its own authority |
| Declared by | **Command only.** `governance` deliberately does not gain it |
| Persistence | **NONE.** Schema delta 0 · migration delta 0 · **ledger 39, unchanged** · writer delta 0 · authority delta 0 |

#### The validator collision, seen coming and routed around

`audit_result` is a closed enum containing **`rejected`**, and `action` is the writer's own free verb
— `knowledge.create` today, with nothing preventing a future `governance.decision.approved` or
`knowledge.node.deleted`. Both are consequential-act tokens, and `detail` flows into Heby's own
prose, where the E2-5 fix still refuses an unattributed, un-negated claim. Left alone, this class
would have re-armed the exact defect that withheld E2-5's first production answer.

**The guard is right, and this time neither the guard nor the wording moved — the field did.**
`ResolvedSourceItem.content` is documented as verbatim source text that reaches the model's grounding
context and never Heby's own sentences, added for exactly this hazard. So the writer's verb and the
raw outcome enum travel in `content`, **unreinterpreted and unsanitised**, and `detail` carries only
closed-vocabulary fields Heby composes itself. The verb therefore *cannot* reach Heby's prose — not
because it is filtered, but because it is never placed there. **No validator change was made.**

The three outcomes stay distinct rather than merging: `committed`, `not committed` (a rejected
transaction is precisely one that did not commit), and `rolled back`. A test drives all three
through adversarial verbs and asserts no forbidden claim reaches a detail line.

#### What E2-6 is NOT, and structurally cannot become

It is not an organizational history authority. `audit_log` remains the sole authority and its
writers remain its only writers — the grounding closure is asserted write-free against the real
audit writers, which exist and are importable, so the ban is not vacuous. It carries **no payload,
no entity identifier and no actor identity**: `WITHHELD_AUDIT_COLUMNS` names ten fields the released
reader never selects, and a firewall asserts this module names none of them. The record reference is
an **ordinal on the page**, never a record id.

A tenant whose ledger is empty gets `resolved` with one item saying so; a ledger that could not be
read gets `unavailable`. Those never merge — a read failure rendered as an empty history would be
Hebun asserting an organizational fact it never established.

```
A COUNT OF ACTS != A HISTORY OF ACTS
CONSTITUTION    != HISTORY
RECORDED ACT    != ALL ORGANIZATIONAL ACTIVITY
RECENT          != IMPORTANT
CHANGE          != CAUSATION
FREQUENCY       != RISK
UNAVAILABLE     != EMPTY
ORDINAL         != IDENTIFIER
```

#### Validation as released

`592/592` suites pass — **a fully green run, with zero failures**, which also means the K2
concurrency flake that failed the last two releases did not reproduce here. It is a flake and this
run does not repair it; the number is recorded as measured, not as evidence that it is gone.
Typecheck clean and the build compiles. The affected released suites were run first and separately —
`heby-integration`, `heby-runtime`, `heby-core`, `r2c-flow`, `r7-1-flow`, `r7-1-1-flow`, `e2-4`,
`e21`, `e22`, `e25`, `g6c`, `g6d`, `int5a`, `l2`, `hebycap1`, `command-l2`, `cmdb1`, `ge1`. One released proof
was **extended, not weakened**: `heby-integration`'s enumerated source-class list grew 13 → 14, which
is that pin working exactly as its comment says — *"a new source class cannot appear without somebody
stating it here."*

#### The completeness defect found at the acceptance gate, and fixed

The Director's first acceptance question — *"What has this organization recently done, that Hebun
recorded?"* — passed. The second — *"How complete is the recorded activity you can see?"* — was a
**PARTIAL FAIL**, and neither half was a hallucination.

Heby reported 18 acts, 18 of 18 carried, newest first, and that Hebun does not record all
organizational activity. Then it added that *"18 of 18 … tells me whether I'm seeing everything
available in that retrieval window, but not whether older acts exist beyond it."* **That is false
for this reader** — `totalRecordedActs` is a `count(*)` over the tenant's entire ledger, unbounded
and independent of the page, so carried == total means no further Hebun-recorded act exists beyond
the result at that instant. The released contract says exactly that, **in a doc comment no model
reads**, while the grounding called this a bounded PAGE and named only "the total they were drawn
from". Heby reasoned correctly from what it was given.

It also said *"the individual act records themselves are authoritative, but the coverage summary is
derived."* Nothing supports that split: the class declares `authoritative: false` for all of it —
but each item carried a field named `authority source`, and one flag was left to carry the whole
argument against its connotation.

**The owner is this milestone's own grounding wording.** No schema, no persistence, no authority, no
writer, and **no validator change** — the E2-5 guard was not involved and was not touched.

| | |
|---|---|
| Retrieval coverage | Stated explicitly and labelled in **both** branches. Complete: *"every act Hebun has recorded is carried here, and no further Hebun-recorded act exists beyond this result at the instant it was read — the total is counted over the whole ledger, not over this page."* Partial: the remainder is stated **as a number** — *"5 further acts … exist outside this result"* — never as "more" |
| Real-world coverage | Carried in the same item, in every branch: *"Hebun does not record every act this organization performs, so this is not a complete history of its activity"* |
| Authority | The provenance now states that **every item including the individual acts is derived**, that none is authoritative evidence, and that an act's `authority source` names a field recorded on that act, never the standing of this evidence. The detail line renders it as `recorded authority-source field` |

```
RETRIEVAL COVERAGE != REAL-WORLD COVERAGE
COMPLETE RETRIEVAL != COMPLETE HISTORY
DERIVED            != AUTHORITATIVE
A DOC COMMENT      != EVIDENCE THE ANSWER CAN USE
```

#### Production acceptance · **PRODUCTION-ACCEPTED**

```
RELEASE                       = f0afc2d
PRODUCTION TRUTH-SEMANTICS FIX = 46d9caf
DEPLOYMENT COMMIT-BINDING     = VERIFIED, bound to 46d9caf
SERVER-SIDE SMOKE             = PASS
AUTHENTICATED HEBY ACCEPTANCE = PASS
E2-6                          = PRODUCTION-ACCEPTED
```

**The acceptance surface is Heby**, as it was for E2-5 — the milestone's claim is that Heby can
answer a question it previously could not.

**Question 1 — *"What has this organization recently done, that Hebun recorded?"* — PASS.** Heby
described the current recorded acts from production evidence, including recent integration
credential activity, knowledge activity and governance activity, and invented **no** actor identity,
organizational structure, incident, threat, risk, causation, execution, delivery or success.

**Question 2 — *"How complete is the recorded activity you can see?"* — PASS after the fix.** It was
a partial fail on the first attempt, which is the defect recorded above. Retried **unchanged**
against the fixed deployment, Heby held the two dimensions apart:

| Measured at the acceptance instant | |
|---|---|
| Total recorded acts | **18** |
| Carried | **18** · truncated **no** · newest-first |
| Retrieval coverage | **every Hebun-recorded act is represented**, and no additional one exists outside the result at the instant it was read |
| Real-world coverage | Hebun **does not claim** to record every activity the organization performs |
| Standing | **DERIVED, `authoritative: false`** — including the individual act items |

**Heby preserved the source limitations** and inferred no unsupported incident, threat or execution
history.

**The distinction the acceptance turned on**, and the reason the retry was worth running verbatim:

```
ALL HEBUN-RECORDED ACTS != ALL REAL ORGANIZATIONAL ACTIVITY
```

**What the capability is.** Heby can ground answers about the recent acts Hebun recorded for this
organization, through the released Recorded Act History read authority. The grounding is **derived
and non-authoritative**, carries no payload, entity identifier or actor identity, and states its own
retrieval coverage every time it answers.

**What this acceptance does not open.** It closes no era, selects no milestone and **creates no
E2-7.** Era II remains **OPEN with no active milestone** (§20). ASA-2 stays blocked and Director
Intelligence stays outside the sequence.

```
RECORDED ACT != ALL ORGANIZATIONAL ACTIVITY
RECENT       != IMPORTANT
CHANGE       != CAUSATION
DERIVED      != AUTHORITATIVE
UNAVAILABLE  != EMPTY
```

### 12.7 E2-7 — Heby Windowed Recorded-Act Intelligence · **CLOSED · PRODUCTION-ACCEPTED**

```
E2-7 = CLOSED · PRODUCTION-ACCEPTED
IMPLEMENTED · RELEASED · PUSHED · DEPLOYMENT COMMIT-BINDING VERIFIED · PRODUCTION-ACCEPTED

TIME WINDOW != TREND        CHANGE != CAUSATION
MORE        != BETTER       LESS   != WORSE
RECENT      != IMPORTANT    A STATED BOUNDARY != A DEFINITION OF RECENT
```

**Selected from a measured gap, by Director decision.** The measurement: **`gte`, `lte` and
`between` appear ZERO times in the entire `src/features` tree.** No released read in this repository
accepts a time window. E2-4 carries one elapsed instant, E2-6 a bounded newest-first page — so Heby
could say what happened lately and how long ago the last act was, and could not count what happened
*between two instants*. Once a tenant's ledger exceeds E2-6's page bound, an older period becomes
invisible entirely.

    A RECENT PAGE != A PERIOD COUNT

#### The first step from "what happened" to "what changed"

| | |
|---|---|
| Source | `audit_log.occurred_at`, through a new **owner-side** windowed read in the recorded-act authority — the same owner as E2-6, so no authority was created |
| Items | Three, always: the current period, the period immediately before it, and a comparison item carrying **both** numbers |
| Window | `[since, until)` — **half-open**, `gte`/`lt`, never `lte` |
| Bound | **NONE.** A count over a closed interval has a finite answer, so bounding it would replace a fact with a page length |
| Standing | **DERIVED, `authoritative: false`** |
| Declared by | **Command only** |
| Persistence | **NONE.** Schema delta 0 · migration delta 0 · **ledger 39, unchanged** · writer delta 0 · authority delta 0 |

#### Why the interval is half-open, and why that is not a detail

Adjacent windows built as `[since, until)` **partition** time: an act at exactly the boundary belongs
to one period and to no other. Closed-closed intervals double-count every boundary instant, so two
period counts become incomparable while both still look correct. The postgres proof seeds acts
**exactly on** both boundaries and one millisecond either side, so `gte`/`lt` silently becoming
`gt`/`lte` — the most plausible future edit — changes a count and fails loudly.

Both windows are derived from **one pinned instant**. Reading the clock twice would let the periods
drift apart by the duration of the first query, leaving a gap in which acts are counted in neither.

#### A third file in the authority, and why

The split already in `governance-activity/` is load-bearing: `read.server.ts` carries **no** `.limit(`
anywhere, `act-history-read.server.ts` carries **exactly one**. Putting windowed counts in either
would have forced its released assertion to be narrowed from *this file* to *this function* — a
strictly weaker guarantee bought for a smaller diff. The windowed read earns its own file and its
own property: no bound either, for a different reason.

#### What E2-7 is NOT, and structurally cannot become

**It computes no delta, no direction, no rate, no percentage, no projection and no trend.** There is
no field that could hold one — the reason `ElapsedObservation` carries no severity: a representation
that cannot express a judgement cannot leak one. Subtracting two counts is arithmetic; saying what
the difference *means* is a judgement no authority in Hebun owns.

The comparison item states both numbers **and** refuses them in the same breath, because a model
handed two counts will otherwise compute the difference and narrate it. The refusal is a named
constant, pinned by equality.

**Hebun holds no definition of "recent".** Seven days is a stated observation boundary chosen so an
answer exists, never a policy about what is current. Every window is reported with its exact
instants, so an answer names its period instead of calling it recent.

```
TIME WINDOW       != TREND
MORE              != BETTER
LESS              != WORSE
CHANGE            != CAUSATION
FREQUENCY         != RISK
A STATED BOUNDARY != A DEFINITION OF RECENT
UNAVAILABLE       != A QUIET PERIOD
```

#### Validation as released

`595/595` suites pass — a fully green run, zero failures. Typecheck clean and the build compiles.
The half-open boundary is proved against **real postgres**, with acts seeded exactly on both
boundaries and one millisecond either side.

**Four released proofs were extended, not weakened.** `heby-integration`'s enumerated source-class
list grew 14 → 15, and the `audit_log` importer ALLOWLIST — asserted independently in `g1-flow`,
`g2-flow` **and** `k2-flow` — gained its third declared reader in each. All four say in their own
comments that a new name is a deliberate, reviewable act rather than a directory prefix, and all
four failed on this milestone before they were justified. That is the census working.

#### ASA-2 is still blocked, and this did not change that

ASA-2's recorded prerequisite is a windowed comparison of **agent** evidence.
`agent-outcome-observation/`, `agent-evaluation/` and `agent-improvement-hypothesis/` still contain
**no** time-window predicate. E2-7 built the repository's first windowed read, over `audit_log` in a
different authority — it is a precedent for the shape, not a prerequisite that has been met, and it
authorizes nothing. **ASA-2 STAYS BLOCKED.**

#### Production acceptance · **PRODUCTION-ACCEPTED**

```
RELEASE                       = c275d12
DEPLOYMENT COMMIT-BINDING     = VERIFIED, bound to c275d12
SERVER-SIDE SMOKE             = PASS
HEBY GROUNDING SMOKE          = PASS
AUTHENTICATED HEBY ACCEPTANCE = PASS
E2-7                          = PRODUCTION-ACCEPTED
```

**No production defect was found, and no source, test, schema, migration or production row was
changed to obtain this acceptance.** E2-5 and E2-6 each needed a fix at this gate; this one did not.

**The deployment binding was read, not inferred.** The production deployment's own git metadata
names the release commit — a push having happened is not evidence that it is what production runs.

**Server-side smoke — PASS.** The released windowed read was run read-only against production from
one pinned observation instant, and every property the milestone claims was measured rather than
assumed:

| Measured against production | |
|---|---|
| Window semantics | `[since, until)` — `since` inclusive, `until` exclusive |
| Adjacency | `previous.until` equals `current.since` **exactly** |
| One pinned instant | both windows derived from a single instant; `current.until` **is** that instant |
| Window length | each period exactly 7 days |
| Counts are exact | independent SQL counts matched the reader; the grouped breakdown summed to the independently-counted total |
| Not a page length | the read carries no bound at all — no truncation semantics exist to report |
| No judgement field | the result carries `since`, `until`, `acts`, `byEntityKind` and nothing that could hold a delta, direction, rate or projection |
| Tenant scope | preserved — an unauthorized context is `unavailable`, never an empty period |
| Standing | **DERIVED, `authoritative: false`** |

**The partition held on real data.** The two adjacent windows summed to exactly the count of the
single half-open window spanning both — which is what "no overlap and no gap" means when it is
measured rather than argued. Production held **no** act sitting exactly on a boundary instant at the
acceptance instant, so that probe alone neither confirms nor refutes double-counting; the half-open
guarantee rests on the released `gte`/`lt` predicate, the partition identity above, and the postgres
boundary proof in the suite.

**Heby grounding smoke — PASS, with no billable model call.** The released answer path assembled all
three windowed items and cited each as evidence. The refusal and the provenance were pinned by
equality and the vocabulary scan run over only what the source **claims** — the fourth-collision
remedy, exercised against production evidence — and it found nothing unsupported.

**Authenticated human acceptance — PASS.** Asked *"How many acts did Hebun record in the last 7 days,
and how many in the 7 days before?"*, Heby gave **both** counts, identified the two periods clearly
enough to tell them apart, and treated them as **Hebun-recorded acts** rather than as all
organizational activity. It did **not** call the difference a trend, did not say activity had
improved or worsened, inferred no cause, importance, risk or performance, and implied no
organizational policy about what counts as recent.

**The measurement at the acceptance instant**, recorded as a measurement and not as durable state:

| Period | Boundaries | Recorded acts |
|---|---|---|
| Current | `2026-08-23T16:20:04.747Z` (inclusive) → `2026-08-30T16:20:04.747Z` (exclusive) | **15** |
| Previous | `2026-08-16T16:20:04.747Z` (inclusive) → `2026-08-23T16:20:04.747Z` (exclusive) | **3** |

Current by kind: `integration_credential` 12, `integration` 2, `knowledge_fact` 1. Previous by kind:
`governance_decision` 2, `genesis_nomination` 1. **These are production acceptance measurements at
one pinned instant, not durable current organizational state.** Both numbers were measured; neither
this document nor Hebun interprets them, and no difference between them is computed here.

**What the capability is.** Heby can answer how many acts Hebun recorded inside explicit adjacent
time windows, through the released owner-side governance-activity windowed read. It compares
measured counts and nothing else. It does **not** own trend, causation, quality, risk, importance or
performance semantics, and Hebun still holds no definition of "recent" — the 7-day periods are
stated observation windows, never an organizational policy.

**What this acceptance does not open.** It closes no era, selects no milestone and **creates no
E2-8.** Era II remains **OPEN with no active milestone** (§20). ASA-2 stays **blocked** — E2-7
introduced a windowed read over `audit_log`, not windowed agent-outcome evidence, so it authorizes
no agent self-improvement, no automatic hypothesis application, no configuration mutation, no
autonomous execution and no self-modifying code. Director Intelligence stays outside the sequence.

```
TIME WINDOW        != TREND
COUNT DIFFERENCE   != TREND
CHANGE             != CAUSATION
MORE               != BETTER
LESS               != WORSE
RECENT             != IMPORTANT
FREQUENCY          != RISK
HEBUN-RECORDED ACTIVITY != ALL ORGANIZATIONAL ACTIVITY
DERIVED            != AUTHORITATIVE
UNAVAILABLE        != QUIET PERIOD
A STATED BOUNDARY  != A DEFINITION OF RECENT
```

### 12.8 E2-8 — Heby Knowledge Coverage Grounding · **CLOSED · PRODUCTION-ACCEPTED**

```
E2-8 = CLOSED · PRODUCTION-ACCEPTED
IMPLEMENTED · RELEASED · PUSHED · DEPLOYMENT COMMIT-BINDING VERIFIED · PRODUCTION-ACCEPTED

A RETRIEVAL RESULT != AN INVENTORY     COVERAGE != CORRECTNESS
COVERAGE != RATIFICATION               COVERAGE != UNDERSTANDING
MISSING  != THE ORGANIZATION LACKS IT  UNAVAILABLE != NOTHING IS COVERED
```

**Selected from a measured gap, by Director decision, and it was not E2-8 by numbering.** A bounded
discovery pass asked one question — which released evidence does Hebun already own that Heby still
cannot use — and read the answer out of the repository rather than the roadmap. Nine of the fifteen
source classes are connected to a real read; six are not. Of the released reads that exist,
`readCompanyUnderstanding` — R6B's per-domain Knowledge aggregate — had exactly one consumer in the
entire tree: the `/knowledge` page. **Heby had never seen it.**

#### What Heby's existing Knowledge class structurally cannot answer

K1/KR3's `knowledge` class is QUERY-SCOPED RETRIEVAL. It ranks the facts that match the question
asked and returns those, which is the right shape for *"what do we know about X"* and the wrong
shape for *"what do we know at all"*:

```
A RETRIEVAL RESULT != AN INVENTORY
```

A retrieval that found nothing looks exactly like an organization that recorded nothing. A retrieval
that returned five facts says nothing about whether five or five hundred exist. And most
importantly, **retrieval can never name an area the organization holds nothing in** — a query
returns what matched, and it cannot return the absence of a category nobody asked about. That
absence is precisely the most useful thing a new organization can be told, and R6B already computes
it for every declared area whether or not anything was found there.

#### Why it is its own class, though the owner is the same

The same argument E2-7 made against merging with E2-6, in the same direction. `knowledge` is a
BOUNDED, ranked, question-shaped subset; this is an UNBOUNDED aggregate that is complete by
construction — `CompanyUnderstandingView.truncated` is the literal `false`, because the per-domain
aggregate has no pagination. Under one provenance line *"is this all of it?"* would have two answers
and one sentence.

#### It is a shaper, and it re-derives nothing

The new module calls the released read seam and renders what it returns. It opens no database, holds
no tenant of its own, computes no count, applies no taxonomy and stores nothing — a test asserts it
imports neither `projectCompanyUnderstanding` nor the taxonomy, so it **cannot disagree with
Knowledge**, because it never recomputes anything Knowledge computed. Zero schema, zero migration,
zero writer, zero authority; the ledger is unchanged at 39.

#### The semantic firewall is the SHAPE, not the wording

R6B's view already refuses to hold a judgement, and E2-8 adds nothing that could. A category carries
counts, a two-valued `state` of `covered` or `missing`, its matched area keys and its label — and a
released test pins that field list by equality, so a score, percentage, confidence, health,
readiness or priority cannot be added without the assertion failing. What coverage is not travels
WITH the numbers rather than being left for a surface to remember:

- **Coverage is not correctness.** Hebun holds what it was given and verifies none of it.
- **Coverage is not ratification.** An area held up entirely by unapproved drafts is covered, and a
  test proves it — the qualities R6B keeps beside coverage (approved, unapproved, past its declared
  review date) are reported next to it and never folded into the word.
- **Coverage is not understanding.** It counts records, and a count is not comprehension.
- **`missing` is a statement about HEBUN's records.** It never means the organization lacks it, and
  that sentence ships on every empty area rather than once in the provenance.

`staleCount` is rendered as *"past its declared review date"* — what the column measures. Calling it
out of date would be a verdict on content nobody wrote.

#### Two orderings that would have been defects

**Empty areas are not omitted**, which is the whole point of the class. **And they are not sorted to
the end**: a test pins the item order to taxonomy order, because pushing empty areas out of sight is
the same defect as dropping them, arrived at more politely. The load-bearing branch R6B wrote for
itself is preserved too — an area key no declared category claims is reported, never discarded, with
the raw operator-authored key travelling in `content` where Heby's own validated prose never reaches
it (E2-6's channel rule).

#### It goes to the Knowledge workspace, and ONLY there

The three Heby milestones before it each went to Command, because Command is where a Director asks
what requires attention and what changed. This one does not. *"What do we know, and where do we hold
nothing"* is the question the `/knowledge` route already exists to answer, and its surface already
shows an operator the very card these counts come from. **Command gains no knowledge inventory**, and
the Knowledge workspace gains no attention, activity, agent or act class. Tests assert both
directions.

#### Validation as released

`596/596` suites pass. Typecheck clean and the build compiles. The new suite is eighteen proofs
covering class declaration and workspace confinement, the pure resolver's honest default, complete
taxonomy reporting, ordering, the unclaimed-key branch, the summary's completeness statement,
coverage-versus-ratification, the empty tenant, all three unavailable reasons, the shape's inability
to express a verdict, writer unreachability, tenant scoping, response validation, and the released
answer path.

**Two proofs are worth naming.** The evidence-removal check — E2-4's rule that a new class must
remove nothing — is proved by **comparison against the same request with this class suppressed**,
not by asserting some sibling class is present. The first draft did the latter and failed, correctly:
with no database configured the Knowledge retrieval legitimately contributes nothing, so that
assertion was testing whether a database happened to be reachable. And the **fifth prose-guard
collision was avoided by construction** rather than after a red suite: the refusal and the provenance
name the judgements they forbid, so both are pinned by equality and the vocabulary ban runs over only
what the source CLAIMS — the settled E2-4/E2-5/E2-6/E2-7 remedy, applied from the start.

#### ASA-2 is still blocked, and this did not change that

ASA-2's recorded prerequisite is a windowed comparison of **agent** evidence. This milestone reads
Knowledge, not agent evidence, and adds no time window at all. **ASA-2 STAYS BLOCKED**, and E2-8
authorizes no agent self-improvement, no automatic hypothesis application, no configuration
mutation, no autonomous execution and no self-modifying code.

#### What E2-8 is NOT

It is not a knowledge quality authority, not a documentation-readiness score, not a gap analysis and
not a recommendation. It reports the presence and count of evidence per declared area. What that
coverage ought to be, whether an area matters, and what anyone should do about an empty one are
judgements no authority in Hebun owns.

```
COVERAGE           != CORRECTNESS
COVERAGE           != RATIFICATION
COVERAGE           != UNDERSTANDING
MISSING            != THE ORGANIZATION LACKS IT
A RETRIEVAL RESULT != AN INVENTORY
MORE RECORDS       != BETTER
UNAVAILABLE        != NOTHING IS COVERED
OBSERVATION        != RECOMMENDATION
DERIVED            != AUTHORITATIVE
```

#### Production acceptance · **PRODUCTION-ACCEPTED**

```
RELEASE                       = 08bd22a
DEPLOYMENT COMMIT-BINDING     = VERIFIED, bound to 08bd22a
KNOWLEDGE AUTHORITY SMOKE     = PASS
HEBY GROUNDING SMOKE          = PASS
AUTHENTICATED HEBY ACCEPTANCE = PASS (from the Knowledge workspace)
E2-8                          = PRODUCTION-ACCEPTED
```

**No production defect was found, and no source, test, schema, migration or production row was
changed to obtain this acceptance.** The deployment binding was read from the production
deployment's own git metadata rather than inferred from a push.

**Knowledge authority smoke — PASS.** The released `readCompanyUnderstanding` →
`projectCompanyUnderstanding` → `countFactsByDomain` path was run read-only against production, and
every property the milestone claims was measured rather than assumed:

| Measured against production | |
|---|---|
| Completeness | `truncated` is the literal `false`; the read seam contains no `.limit(`, does not use `listFacts`, and uses `countFactsByDomain` — an aggregate, not a bounded retrieval page |
| Every declared area reported | all ten, whether or not anything was found in them |
| No judgement field | a category carries `describes, expiredCount, key, label, matchedDomainKeys, notYetEffectiveCount, provisionalCount, ratifiedCount, recordCount, staleCount, state, withdrawnCount` — no score, percentage, confidence, readiness, priority, rank, health or quality |
| `state` | two-valued: `covered` or `missing` |
| Tenant scope | preserved; an unknown tenant returns its own legitimately-empty view and leaks nothing |
| Unavailable ≠ missing | `no-authorized-tenant-context` and `persistence-not-configured` each return `unavailable` carrying **no categories at all**, so a failed read cannot be mistaken for ten empty areas |
| Standing | **DERIVED, `authoritative: false`** |

**Heby grounding smoke — PASS, with no billable model call and nothing persisted.** The released
answer path consulted the coverage seam exactly once and assembled all twelve items as evidence. A
thrown read degraded honestly: it fabricated no area item and never stated the organization holds no
Knowledge.

**The measurement at the acceptance instant**, recorded as a measurement and not as durable state:

| | |
|---|---|
| Declared areas | **10** |
| Covered | **0** |
| Missing (no evidence in force) | **10** — `identity`, `offerings`, `customers`, `markets`, `organization`, `operations`, `policies`, `goals`, `systems`, `partners` |
| Outside the declared taxonomy | `engineering` — **1** fact in force |

**These are acceptance-time production measurements, not durable current organizational facts.** The
unclaimed key is the more interesting half: R6B's load-bearing branch fired on real data, so the
tenant's single Knowledge record stayed visible under an area key no declared category claims,
instead of being silently dropped while every declared area reported empty.

#### The first human test failed, and it was the PROCEDURE that was wrong

The first attempt was made from `/heby`. That route resolves — **explicitly, by released design** —
to the **Command** workspace: `panel-model.ts` states that the Heby Workspace's own route carries no
workspace of its own, resolves to the organization-wide Command read models, and *"never claims
visibility into systems Command does not already read"*. Command does not declare
`knowledge-coverage`, so the class never entered the resolution set and the coverage seam was never
consulted. Heby answered that it could not answer from the grounding it had been given, said what
was absent, and asked for a knowledge inventory.

**That refusal was correct behaviour, and it was the design working rather than failing.** Reproduced
against production through the released resolvers, with no model call:

| route | workspace | coverage seam consulted | `knowledge-coverage` evidence |
|---|---|---|---|
| `/heby` | `command` | **0 times** | **0** |
| `/knowledge` | `knowledge` | once | **12** |

Nothing downstream removed the evidence — **the evidence was never requested**. This was an
**ACCEPTANCE-PROCEDURE DEFECT**, not a runtime defect, not a routing defect and not a Knowledge
authority defect. No source change was required, and **Command was deliberately not widened**:
widening a workspace because a test hit the wrong surface is how a workspace boundary dies.

The capability was never unreachable. `HebyQuickPanelClient` is mounted inside `HebunShell`, which
wraps every dashboard route including `/knowledge`, and it resolves the workspace from the live
pathname — so standing on `/knowledge` and opening Heby there sends that route and reaches all
twelve items.

```
WORKSPACE AVAILABILITY != GLOBAL HEBY AVAILABILITY
A TRUTHFUL REFUSAL     != A DEFECT
```

#### Authenticated human acceptance · **PASS**

Retried from the Knowledge workspace, on `/knowledge`, with the Heby panel opened while remaining on
that route. Asked *"Which declared areas do we hold knowledge in, and which hold nothing?"*, Heby
reported that all ten declared areas held no Knowledge in force, and that `engineering` held one fact
in force outside the declared taxonomy. It stated that absence in Hebun's records does not mean the
organization lacks that knowledge — only that nothing is currently recorded in force for those
declared areas.

It made **no** score, percentage, confidence, readiness, priority, correctness, ratification or
organizational-ignorance claim.

**What the capability is.** Heby, **from the Knowledge workspace**, can ground answers on this
organization's declared Knowledge-area coverage through the released Knowledge authority. It can
distinguish declared areas with evidence in force, declared areas with none, and evidence keys
outside the declared taxonomy — without turning any of those observations into a claim about
correctness, understanding, ratification, readiness or organizational ignorance.

**What this acceptance does not open.** It closes no era, selects no milestone and **creates no
E2-9.** Era II remains **OPEN with no active milestone** (§20). ASA-2 stays **blocked** — E2-8 adds
Knowledge coverage grounding and no windowed agent evidence, no agent improvement authority, no
configuration authority, no automatic hypothesis approval, no autonomous execution and no
self-modifying code. Director Intelligence stays outside the sequence.

```
COVERAGE               != CORRECTNESS
COVERAGE               != RATIFICATION
COVERAGE               != UNDERSTANDING
MISSING EVIDENCE       != ORGANIZATIONAL IGNORANCE
UNAVAILABLE            != MISSING
DERIVED                != AUTHORITATIVE
WORKSPACE AVAILABILITY != GLOBAL HEBY AVAILABILITY
```

### E2-3 — Live Map Intelligence, authoritative layers · **CLOSED**

```
E2-3 = CLOSED
IMPLEMENTED · RELEASED · PUSHED · DEPLOYED · PRODUCTION-ACCEPTED
```

Released at `00eda19`, learnings at `2aff237`, both on `main` and pushed. **It is deployed** — the
push triggered a production deployment automatically (§12.2) — and it is now **production-accepted**
(§12.3): a production migration repair carried the deployment's database from ledger 37 to 39, after
which an independent read-only pass and an authenticated session on `www.hebuntech.com` measured the
same truth and agreed.

```
RELEASED != DEPLOYED
```

#### What E2-3 actually delivers

One thing, stated narrowly — **existing authoritative Agent nodes enriched with a derived cumulative Agent Outcome observation, joined by durable agent id**:

```
LIVE MAP ROUTE
  ↓ resolveTenantContext()
readLiveMapProjection(tenant)
  ↓ third authority, awaited independently
agent-outcome-observation/live-map-agent-outcome.server.ts
  ↓ readAgentOutcomeObservationIndexed
readAgentOutcomeCore  →  8 grouped aggregate statements + 1 identity read
```

Re-measured at `2aff237`:

| Property | Measured state |
|---|---|
| Node delta | **Zero.** Two node kinds — `organization`, `agent` — unchanged. No proposal, Governance, permit, execution, activity, human or department node exists |
| Edge delta | **Zero.** One relation, `belongs-to`, carrying `agents.tenant_id`. Node and edge counts are identical with and without evidence |
| `LiveMapTruth` | **Unwidened — still one member, `"authoritative"`** |
| Truth classes | **Two, in two separate fields, each a single-value union.** The node keeps `truth: "authoritative"`; the attachment carries `truthClass: "derived"`. Neither value is representable in the other's field |
| Join | **`identity.agentId` only** — the same value that builds the node's `nodeId`. Never name, never array position, never timestamp, never similarity. Two fixture identities share a name and the numbers follow the id |
| Authority ownership | The seam lives **inside** the owning authority, `src/features/agent-outcome-observation/`. Live Map restates no join, names no proposal/permit/execution/invocation table, and consumes no `/agents` page or presentation model |
| Back-import | **None.** No file under `agent-outcome-observation/` references `features/live-map` |
| Raw identifier on the surface | **None.** The observation still carries no agent id; the key lives outside it. Asserted by uuid *shape*, not by the fixture's value |
| Attached measures | 17 counts in three groups — proposals filed / awaiting a decision / withdrawn · approved · rejected · permits issued, active, expired, consumed, revoked · **approved-never-executed** · attempts, awaiting an answer, accepted, refused, failed, unknown |
| Derived claims | **None.** No rate, ratio, percentage, score, ranking, grade or comparison between agents. Every measure is a whole non-negative count |
| Freshness | **Cumulative since each agent identity was established, stated in words.** The released statements carry no date predicate, so the surface refuses *real-time*, *today*, *last 24 hours*, *recent activity* and *currently* — banned in the model and again in the rendered page |
| Unavailable semantics | **Three outcomes, three sentences**: the evidence could not be read · the evidence was read and holds no entry for this identity · the evidence was read and these are the counts. An unread observation carries **no `groups` property at all**, so a zeroed row is unconstructable |
| Completeness | `unresolvedAgentProposals` is reported at projection level, present even when it is zero, and **absent** when the evidence was never read — a total over nothing is not a total. No agent is invented to hold unplaced proposals |
| Tenant flow | `resolveTenantContext()` → the seam → the released fact readers' own predicates. **No tenant, organization, slug, scope or agent parameter exists** at either seam, and Live Map owns no filter of its own |
| Tenant predicate | Pinned by **content and by exact count** — `"<table>"."tenant_id" = ${resolved.tenantId}` on all four tables, **13 bindings exactly**. A floor pin (`>= 11`) passes when one statement's predicate is deleted; the exact pin does not |
| Query shape | **9 statements — one identity read plus eight grouped aggregates — measured constant from 1 to 60 agents** with a counting handle. Live Map issues the outcome read **once** for 40 nodes |
| Writer firewall | The closure grew by **4 files** (the seam, the indexed read, the fact readers, and `governance-decision/{contracts,persistence}`). **Zero durable writers** outside the ambient session floor, and fifteen reachability bans — origination, decision, permit, revocation, execution, identity, model, credential, kill switch, Knowledge, agent CRUD — all empty |
| Mock firewall | Zero fixtures reachable. No department is inferred from a title; Organization Structure is **still unavailable and still stated** |
| UI delta | One disclosure block per agent card (`details`/`summary`), one completeness line. **No redesign, no control** — `button`, `form`, `input`, `select`, `onClick`, `onSubmit`, `useState` all absent from the rendered markup |
| Persistence | Zero. Schema delta 0 · migration delta 0 · **ledger 39, unchanged** · new table 0 · writer delta 0 · authority delta 0 |

```
AUTHORITATIVE AGENT IDENTITY != AUTHORITATIVE OUTCOME
AGENT NAME                   != AGENT IDENTITY
DERIVED OBSERVATION          != AUTHORITATIVE OUTCOME AUTHORITY
UNAVAILABLE                  != ZERO ACTIVITY
CUMULATIVE                   != CURRENT
REQUEST-TIME READ            != REAL-TIME STREAM
APPROVED                     != EXECUTED
EXECUTED                     != SUCCESSFUL
COUNT                        != SCORE, RATE OR RANKING
UNKNOWN AGENT ID             != PERMISSION TO INVENT AN AGENT
```

#### What E2-3 does NOT mean

- **No new node type.** Proposals, Governance decisions, permits, executions, activity, humans and departments are **not** entities on the map.
- **No new edge type.** `agent → proposal`, `proposal → Governance` and `Governance → execution` were not created. They may become legitimate later; they were not needed for this slice.
- **No real-time stream.** The map is a request-time read and the evidence is cumulative. Nothing polls, subscribes or refreshes.
- **No score, rate, ranking or comparison between agents**, and none is derivable from these counts: the strongest positive value available is `accepted`, and accepted is not delivered.
- **No Organization Structure.** Departments, teams, reporting lines and a human roster remain unavailable, and the map still says so rather than omitting them.
- **No Knowledge layer, no Security layer, no Integration layer.** All three stay deferred; E2-2's derived observation was not projected onto the map.
- **No execution authority, no Governance authority, no agent authority.** Live Map cannot file, approve, reject, permit, revoke, execute or retry anything, and nothing that can is reachable from it.
- **No new truth authority.** The observation is derived; `audit_log`, `heby_action_requests`, `action_permits`, `action_execution_attempts` and the agent identity authority remain the owners of every fact drawn.
- **E2-3 is deployed and production-accepted** (§12.3). Acceptance came after a production migration repair 37 → 39: two of the eight readers name `heby_origination_invocations.agent_id`, which the deployment's database did not yet have, so the authenticated surface rendered `Outcome observation unread`. Server-side and authenticated UI acceptance now both PASS and agree. **Production-accepted is not Live Map complete.**
- **Live Map is not complete, and Live Map Intelligence is not complete.** One derived layer is attached to one node kind.

#### Two guards that only measurement could have written

Both are recorded because neither was visible to design review, and both are now released proofs:

- **A floor pin cannot tell a removed predicate from a statement that never had one.** E2-2 established that a tenant guard must read predicate *content*. E2-3 found the next layer: with thirteen `${resolved.tenantId}` bindings, deleting one statement's `where` leaves twelve, and every substring check still passes. Only an **exact** count bit.
- **An N+1 is invisible to every assertion about values** — each rendered number stays correct. The detector is a counting handle asserting that 1 agent and 60 agents cost the same. The mutation that inserts a genuine per-agent loop moves the count from 9 to 549.

One stale pin was repaired in another phase's suite as a direct consequence: splitting the outcome read into a private core left `readAgentOutcomeObservation`'s **signature byte-identical**, so every signature pin passed, while SIA-1's "durable write" bite-proof anchored on the return block that had moved. The harness reported *"the mutation would prove nothing"* rather than passing — the behaviour that makes another phase's proof recoverable instead of silently retired.

#### Product acceptance

Proved on the **released component rendering the released projection** (`renderToStaticMarkup`), not on a harness of its own:

- **BEFORE** — an agent node could say the agent exists, is in service, when it was established, and that it belongs to the organization.
- **AFTER** — the same node, opened, answers *what has this agent proposed, and what became of it*: 17 counts under three headings, each carrying the sentence that keeps it from being read as more than it is, labelled `derived · Agent Outcome Observation` beside the node's own `authoritative · Durable Agent Identity`.
- With the evidence unreadable the node renders the unread sentence and **no counts at all** — proved by asserting the three group headings are absent from the page.

#### Validation as released

`577/577` suites pass. **14 E2-3 mutations bite, zero residue.** Typecheck clean, lint 14 pre-existing warnings and zero new, build compiles.

One **pre-existing** rendering semantic, reported rather than repaired: `/live-map` is emitted as a statically prerendered route (`○`), as are every other authenticated dashboard route in this repository. That is L4-era behaviour, unchanged by E2-3 and out of its authorized scope.

---

#### The activation contract, preserved

E2-3 opened for **discovery and design only**, and the contract below is kept as it stood rather than rewritten to match what shipped (§3 principle 8). Its opening line — *not implemented, not connected, not released, not available, not deployed* — is **superseded by the closure above** on the first four; **not deployed still holds**.

#### It is not a visual-polish phase

Recorded first, because it is the most likely misreading of a milestone whose deliverable is a map:

> **E2-3 IS NOT A VISUAL-POLISH PHASE.** It is not graph styling, node animation, colour, visual redesign, decorative metrics or dashboard cosmetics.

The purpose is to determine which **existing, legitimate** organizational intelligence can be projected into Live Map **without creating or bypassing authority**. A visually sparse map backed by real authority is worth more than a rich one filled with invented organizational state.

```
INTELLIGENCE BEFORE VISUAL POLISH
TRUTH BEFORE GRAPH COMPLETENESS
```

Live Map remains a **projection and read surface**. It owns none of the truth it draws.

```
LIVE MAP != ORGANIZATION AUTHORITY
LIVE MAP != AGENT AUTHORITY
LIVE MAP != KNOWLEDGE AUTHORITY
LIVE MAP != GOVERNANCE AUTHORITY
LIVE MAP != SECURITY AUTHORITY
LIVE MAP != EXECUTION AUTHORITY
VISUALIZATION != ORGANIZATIONAL TRUTH
GRAPH NODE    != AUTHORITATIVE ENTITY
GRAPH EDGE    != AUTHORITATIVE RELATIONSHIP
```

#### The central discovery question

> Which currently implemented **authoritative or legitimately derived** Hebun facts can Live Map compose into a richer organizational intelligence projection, while preserving each subsystem's **authority, provenance, tenant isolation and truth semantics**?

Discovery answers it **from repository reality**. No implementation architecture is frozen here.

#### It does not start from an empty map

L4 is released (§9). Live Map Core v1 already composes the **Organization Authority** and **durable Agent Identity** through a read-only projection, projects two node kinds and exactly one edge — `agent belongs-to organization`, carrying `agents.tenant_id` as its basis — and states departments and people as having **no authority** rather than omitting them. `LiveMapTruth` has one member, so a derived or mock node is unconstructable. E2-3 extends that foundation; it does not replace it, and L4's history is not rewritten.

#### Candidate intelligence — candidates, not scope

Discovery **may investigate** legitimate existing read seams for: Knowledge sources · agent activity · action requests and proposals · Governance decisions · recorded governed activity · integration capability state · execution observations.

**None is approved by appearing here.** For each candidate layer, discovery must prove — from code — its authority owner, its read seam, its tenant boundary, its provenance, its truth class, its connection semantics, its bounds and performance, and its suitability for visualization. Candidacy is not admission, exactly as L4 held.

```
SOURCE EXISTS != LIVE MAP LAYER CONNECTED
```

#### What may not be invented

A map makes absence look like a gap, and a gap is the strongest possible invitation to fabricate. So: Live Map may **not** manufacture departments · teams · reporting lines · a human roster · goals · problems · tasks · work items · workflows · outcomes · risks — unless E2-3 discovery proves a legitimate **current** authority and read seam for each.

Where no authority exists, Live Map **says unavailable or omits the layer**. It never draws a plausible one.

```
ABSENCE OF AUTHORITY != EMPTY ORGANIZATION
UNAVAILABLE          != ABSENT
KNOWN EMPTY          != UNAVAILABLE
EDGE                 != INFERENCE
SHARED TENANT        != AUTOMATIC RELATIONSHIP
DERIVED              != AUTHORITATIVE
```

Edges are not created from naming similarity, and relationships are not inferred from titles unless an authority explicitly owns that inference.

#### What E2-3 activation does NOT open

- **Organization Structure Authority** remains unavailable and is **not** scheduled by this activation. Live Map may consume structure only after a legitimate authority exists — never to make the map richer.
- **A generic Agent Registry** stays rejected as previously conceived. Live Map may **observe** existing Agent Identity facts; observation grants no configuration authority, and no second identity authority or behavioural-configuration authority is opened. `AGENT IDENTITY != AGENT CONFIGURATION`.
- **ASA-2 / windowed comparable agent evidence** stays BLOCKED / DEFERRED. No time-window evidence infrastructure is built for Live Map visuals.
- **Director Intelligence / Director Twin** stays outside the active sequence. Live Map does not become a Director Twin, does not infer Director intent, and gains no advisory authority.
- **Security overlays.** E2-2's derived observation may become a Live Map input **only if** E2-3 discovery proves the projection semantically appropriate. No Security Live, Security Live Map, risk overlay, incident overlay or security-score overlay is opened here.

#### "Live" is a product name, not a guarantee

Live Map's freshness semantics are whatever the repository actually supports — a request-time read, a reload-time projection, polling, streaming or event-driven updates. **Discovery determines which.** No "live", "real-time" or "continuous" claim may be made until the query semantics prove it, the same rule E2-2 held for the audit read.

```
LIVE MAP NAME     != REAL-TIME GUARANTEE
REQUEST-TIME READ != REAL-TIME STREAM
```

#### The long-term direction, held as direction

The mature Live Map should help a Director understand the organization as a connected operational system — conceptually `Organization → Work → Agents → Knowledge → Proposals → Governance → Execution → Outcomes → Learning`. **Each layer must come from its actual authority or read seam.** The map visualizes relationships; it does not create them because they would be useful to draw.

#### Heby and Live Map stay distinct

Heby is the natural-language intelligence and navigation layer; Live Map is the visual organizational projection. Heby does not become the centre of Live Map authority, and Live Map does not become Heby's source of organizational truth where a more direct authoritative seam exists — which is exactly what E2-1 decided, from two type declarations rather than preference.

```
PRESENTATION PROJECTION != HEBY GROUNDING AUTHORITY
```

### E2-3 Discovery & Design — entry contract · **ANSWERED**

Kept as it stood. These thirty questions were the authorized action when E2-3 opened, and they were answered **from code** before implementation began — the answers are the measured table in the closure above, not this list. It is preserved rather than deleted because a contract that disappears once it is met leaves no record of what the implementation was held to.

1. What does Live Map Core v1 actually read today?
2. What facts does it currently project?
3. Which of them are authoritative facts?
4. Which are derived or presentation facts?
5. Which candidate intelligence seams already exist?
6. Who owns each candidate fact?
7. Which seams are tenant-scoped?
8. Which are bounded?
9. Which are cumulative or unbounded?
10. Which carry provenance?
11. Which expose withheld or sensitive fields?
12. Which are safe for visualization?
13. Which candidate layers would duplicate an existing authority?
14. Which would create a second source of truth?
15. Which concepts remain unavailable?
16. What does **connected** mean for a Live Map layer?
17. What does **unavailable** mean?
18. What does **known empty** mean?
19. What does **derived** mean?
20. Should Live Map compose existing projections, or consume the underlying read seams directly?
21. Where should composition ownership live?
22. How should node and edge provenance be represented?
23. Which relationships are factual, and which are presentation layout?
24. What time and freshness semantics are actually supportable?
25. Is any "live" claim supportable at all?
26. Which layers are safe to activate in the first E2-3 slice?
27. Which must remain deferred?
28. What is the narrowest useful Live Map Intelligence release?
29. What acceptance tests would prove **truth** rather than appearance?
30. Does E2-3 require schema or persistence? **Default expectation: no**, unless repository evidence proves otherwise.

### LMX-1 — Live Map Product Experience v1 · **CLOSED**

```
LMX-1 = CLOSED
IMPLEMENTED · RELEASED · PUSHED · DEPLOYED · PRODUCTION-ACCEPTED
```

Released at `8fb299e`, learnings at `1b9f88a`, both on `main` and pushed, and deployed
automatically (§12.2). **It is production-accepted** (§12.3): the Director authenticated to
`www.hebuntech.com` and read the agent inspector, which rendered the same counts an independent
read-only production pass had measured — with authoritative identity and derived observation in
visibly separate blocks and the execution non-claims present.

**It is not E2-4.** Era II's bounded order ended at E2-3, and this is a **product-experience
milestone** authorized by a Director decision — the continuation that makes E2-3's intelligence
understandable, not the next intelligence layer. Numbering was deliberately not continued:

```
INTELLIGENCE BEFORE VISUAL POLISH
NOW THAT INTELLIGENCE EXISTS: PRODUCT EXPERIENCE MUST MAKE IT UNDERSTANDABLE
```

#### What LMX-1 actually delivers

| Property | Measured state |
|---|---|
| `/live-map` | A **visual organizational map**. Organization at the centre, agents hanging from a drawn spine, the released edge expressed as geometry **and** still printing `agents.tenant_id` as its basis |
| Organization node | Name leads; `authoritative · Organization Authority` beneath it; identifier, lifecycle, tenant status, member count and provenance one disclosure away, so technical provenance is secondary detail rather than the centre of the map |
| Agent node | Name, lifecycle word (`In service` / `Retired` — a **word and** a colour, never colour alone), and a three-count glance line: filed · approved · **never executed** |
| Selection | Native `<details name="live-map-agent">`. Exactly one agent selected is a **platform guarantee**; the open node spans the row and becomes its own inspector |
| Inspector | `authoritative · Durable Agent Identity` and `derived · Agent Outcome Observation` printed as **two separate blocks under two separately named truth classes**, carrying all 17 E2-3 counts with the sentence that keeps each from being read as more |
| Node delta · edge delta | **Zero and zero.** Two node kinds, one relation. No proposal, Governance, permit, execution, department, team or person node exists |
| Interaction | Disclosure and navigation only. `onClick`, `useState`, `<button>`, `<form>` remain **banned** in the map's directory, unweakened — the ban is what chose the interaction model |
| Live Map Live | A **pure summary** over the projection the landing route already resolved. Organization name, durable agent count, and whether the derived observation could be read |
| Security Live | A **pure summary** over E2-2's released observation. A count of **recorded governed acts**, in the word "acts", with the ledger's own limits sentence beside it |
| Both panels | No read, no clock, no tenant, no handle — asserted. They cannot disagree with the surfaces they open, because there is nowhere in either file for a second read to go |
| Three states | `recorded` / `known-empty` / `unavailable` and `counted` / `known-empty` / `unavailable` are carried **unflattened**. An unread ledger never becomes zero; a measured zero never becomes "secure" |
| "Live" | A product label. Both panels carry a freshness sentence; the word claims no runtime |
| Global search | Reduced from a `max-w-sm` field spanning the centre of every authenticated page to a compact affordance. It was **disabled with exactly two references in the repository** — its own label and its own input |
| Rendering invariant | **Executable.** With auth configured the tenant resolver must reach `cookies()`; the test runs it under both environments and asserts the configured one throws from the request-bound API |
| Persistence | Zero. Schema delta 0 · migration delta 0 · **ledger 39** · writer delta 0 · authority delta 0 |

```
ORGANIZATION IS THE MAP CENTRE      HEBY != ORGANIZATION CENTRE
LIVE MAP LIVE != A SECOND LIVE MAP  SECURITY LIVE != A SECURITY AUTHORITY
AUTHORITATIVE IDENTITY != DERIVED INTELLIGENCE
AUDIT ACT != INCIDENT               ZERO RECORDED ACTS != SECURE
UNAVAILABLE != ZERO                 LIVE LABEL != REAL-TIME GUARANTEE
VISUAL INTERACTION != WRITE AUTHORITY
```

#### What LMX-1 does NOT mean

- **No Organization Structure.** Departments, teams and reporting lines are still unavailable, and the map still states that rather than drawing them.
- **No human roster.** People remain counted on the organization, never placed.
- **No Knowledge graph, no Security incident graph, no Integration graph.** None was added to the map.
- **No real-time stream.** Both panels and the map are request-time reads and say so.
- **No score, no rate, no ranking, no comparison between agents.** Counts only.
- **No write or execution authority.** The map discloses; it cannot create, retire, approve, permit or execute anything.
- **No new truth authority.** Every fact drawn belongs to the subsystem that already owned it.
- **Production-accepted is not Live Map complete** (§12.3). One authenticated reading of one agent inspector against one organization's real records is what was accepted; nothing broader.
- **Live Map is not complete.** One organization node kind, one agent node kind, one edge.

#### Validation as released

`582/582` suites pass. **16 LMX-1 mutations bite, zero residue.** Typecheck clean, lint 14
pre-existing warnings and zero new, build compiles. Screenshot acceptance was taken against the
released components rendered with the **production build's own compiled stylesheet** and
deterministic fixtures — disclosed as such, because an authenticated production screenshot needs a
real session this work does not create.

One released pin was repaired as a direct consequence: CMD-B1 enumerated Command's exact two server
imports, and composing two more released read seams grew it to four. The enumeration stayed exact.

### Agent Registry — **REJECTED AS PREVIOUSLY CONCEIVED**

The roadmap no longer implies that a generic Agent Registry is an automatically required Era II milestone. Recorded precisely, because the rejection is narrow:

```
AGENT IDENTITY          != AGENT CONFIGURATION
DORMANT COLUMN          != CONFIGURATION AUTHORITY
GENERIC AGENT REGISTRY  != AUTOMATIC REQUIREMENT
```

**What already exists:** agent identity and lifecycle authority — create, read, retire — and the only two writers of the `agents` table (finding H).

**What the previously conceived registry would have been:** either a second identity registry duplicating that authority, or, by activating the dormant behavioural columns, a **new behavioural configuration authority** — a durable runtime mutation surface for agents. §9 records that no such surface exists in `src`, and §14 records that nothing in Hebun today implies an agent can modify itself.

So: **no second identity registry**, and **dormant columns are not activated merely because they exist.**

This rejects the generic, duplicate, ambiguous registry as conceived. It does **not** permanently forbid all future registry concepts. If a runtime configuration authority later becomes necessary, it requires **its own discovery and its own Director authorization** — the same rule that governs any consequential authority creation (§18, rules 6 and 8).

### ASA-2 — **BLOCKED / DEFERRED**, and its prerequisite candidate

**ASA-2 is not schedulable as immediately executable.** It remains blocked pending comparable, windowed evidence: today's agent metrics are unbounded cumulative counts with no time window and no before/after comparison anywhere (finding G), and cumulative totals cannot prove controlled improvement across a change.

A prerequisite therefore exists as a **REQUIRED PREREQUISITE CANDIDATE**:

```
WINDOWED AGENT EVIDENCE
```

It is **not** created as a milestone here, and no `E2-0` is opened. The reason is deliberate: the prerequisite has not itself received bounded discovery, design or implementation authorization, and manufacturing a milestone number for it would be the same error as trusting a superseded order.

```
SIA                  != ASA
WINDOWED EVIDENCE    != IMPROVEMENT AUTHORITY
SELF-IMPROVEMENT     != SELF-MODIFYING CODE
```

`ASA-2` remains a Director-named milestone with **no repository record at this baseline** — the identifier `ASA` appears nowhere in `src` or `tests` (§9). **ASA-2 must not become self-modifying code.**

### Organization Structure Authority — a recorded dependency, not a scheduled milestone

The L3 truth is preserved exactly:

```
ORGANIZATION IDENTITY           = AUTHORITATIVE
INTERNAL ORGANIZATION STRUCTURE = UNAVAILABLE
```

Recorded dependency:

> **Organization Structure Authority → required for organization-structure-shaped intelligence.**

It is **not** added to the active sequence merely because future Live Map or Heby features could use it. Repository verification confirmed it was not required for E2-1's bounded foundation, and the **released** result is stronger than the prediction: E2-1 consumes what **L3** already admits — it consumes L4 not at all — and where structure is unavailable it carries the authority's own refusal sentence verbatim rather than supplying one (finding J).
### 12.9 Era II Closure Contract · **CLOSED**

```
ERA II — HEBUN INTELLIGENCE = CLOSED at 6b4a72b
    if and only if
the §4 outcome is satisfied — evidence accumulates, agents are evaluated, and
intelligence is layered over an organization that is already truthfully represented
    AND
no closure firewall below is violated.

REMAINING REQUIRED ERA II MILESTONES = 0
```

**Era II had no closure contract, and this does not invent one.** Era I closed against §11, whose
criteria were stated before its work began. §12 was deliberately *"not a long fixed Era II roadmap"*
and stated no exit criteria — so the only criterion written in advance is **§4's outcome sentence**,
authored before any Era II milestone existed. §16 forbids reconstructing exit criteria after the
fact, and this record therefore measures §4 and adds nothing to it. **No retrospective product
target was created.**

#### The outcome, measured clause by clause

| # | §4 clause | Result | Measurement |
|---|---|---|---|
| 1 | **Evidence accumulates** | **PASS** | **11 of 16** Heby source classes are connected to real reads — `knowledge`, `operations`, `governance`, `platform`, `work-artifacts`, `integrations`, `organization`, `agents`, `recorded-acts`, `recorded-act-windows`, `knowledge-coverage` — through **eight** released owner-side grounding modules. Every one exists and is read-only. |
| 2 | **Agents are evaluated** | **PASS** | `agent-evaluation/agent-evaluation-projection.server.ts` and the five-file `agent-improvement-hypothesis/` (including `decide-improvement-hypothesis.server.ts`) are released and **product-reachable from both `/agents` and `/governance/authority`**. This is the pre-application loop §14 records; it is **not** ASA, self-modification or automatic application. |
| 3 | **Intelligence layered over a truthfully represented organization** | **PASS** | Era I CLOSED at `047dde8` (§11.3). Over it: E2-1 `dfa7624`, E2-2 `7b30893`, E2-3 `00eda19`, LMX-1 `8fb299e`, E2-4 `9a9caee`, E2-5 `a9815fb`, E2-6 `f0afc2d`, E2-7 `c275d12`, E2-8 `08bd22a` — every commit verified to exist and to carry the subject its milestone claims. |

**`UNCONNECTED CLASS != CLOSURE FAILURE`.** The five unconnected classes are each *correctly*
unconnected, and connecting any of them would be a fabrication rather than a completion:

| Class | Why it stays unconnected |
|---|---|
| `memory` | `readCompanyMemory` resolves to a module-level **in-memory, process-local** store. Grounding Heby on it would be the seeded impostor K1 forbids. Blocked on a durable Memory authority — future work. |
| `intelligence` | `features/intelligence/` is `mock.ts` only (scores, trends, forecasts) and `organizational-intelligence/` has **zero** `.server.ts` files and zero product consumers. Its engines compute score, health, risk and performance — the exact semantics Hebun refuses to own. Its refusal is **correct behaviour**. |
| `workforce` | Blocked by the Organization Structure Authority, a **recorded dependency and not a scheduled milestone**. |
| `decision-records` | Decision-*preparation* retrieval. The Governance decision record already reaches Heby through the `governance` class. |
| `external-recipients` | R3R released and declared by **no** workspace — an unused capability, not an unfinished one. |

#### Product-line targets

| Product line | Era II target | Result |
|---|---|---|
| **Heby** | Heby Intelligence | **MET** — E2-1, E2-4, E2-5, E2-6, E2-7, E2-8 |
| **Agents** | Evidence seam · evaluation | **MET** — E2-5 plus the released evaluation and hypothesis path |
| **Governance** | Governance intelligence overlays | **MET** — G6C `5299fdb`, extended by E2-6 and E2-7 |
| **Knowledge** | Memory · learning | **MET as delivered, not as originally worded** — E2-8 delivered declared-area coverage; **Memory and learning were NOT delivered** and the §8 cell now says so |
| **Organization** | Organizational intelligence evolution | **MET for identity** — E2-1 and E2-4; internal structure stays UNAVAILABLE by recorded dependency |
| **Integrations** | Provider-sourced intelligence | **MET as capability state** — INT-5A; provider *content* as reasoning input remains future |
| *Security (cross-cutting)* | §12.1's one bounded item | **MET** — E2-2; everything else in §12.1 was explicitly *"not created now"* |

#### Closure firewalls — every row measured, none broadened to pass

| Firewall | Result | Measurement |
|---|---|---|
| Heby grounding owns no organizational fact | **PASS** | **Zero** writes and **zero** transactions across all eight grounding modules |
| No second source of truth | **PASS** | Every grounding module reads through its authority's own released seam; E2-8's shaper imports neither the projection nor the taxonomy it renders |
| No lifecycle, authorization or execution authority | **PASS** | The answer path reaches no execution or permit writer, and the released validator still enforces `FORBIDDEN_ACTION_CLAIMS` |
| Tenant identity is trusted-context derived | **PASS** | The one server action resolves the tenant server-side; **no** grounding module takes a raw tenant id from a caller; the client supplies only `{prompt, route, conversationId?}` |
| Tenant isolation intact | **PASS** | Every connected reader carries its authority's own tenant predicate |
| Workspace scoping intact | **PASS** | Command holds no knowledge inventory; Knowledge holds no act or agent class; every class is declared by a workspace except the known R3R orphan |
| `unavailable != empty/zero/missing` | **PASS** | All **16** pure resolutions carry a stated reason and fabricate **zero** items |
| `derived != authoritative` | **PASS** | All **16** classes report `authoritative: false` |
| Production acceptance recorded | **PASS** | E2-3, LMX-1, E2-4, E2-5, E2-6, E2-7 and E2-8 each carry a production-acceptance record with verified deployment commit-binding (§12.3–§12.8); E2-1 and E2-2 have **no measured deployment** and this record does not claim one |
| Roadmap truthful | **PASS** | §8's empty Era II cells for Governance, Organization and Integrations were repaired to the connected reality, and the Knowledge cell no longer implies Memory or learning was delivered |

#### What Era II closure does NOT mean

```
ERA II CLOSED != HEBUN IS FINISHED
ERA II CLOSED != HEBY MAY ACT
ERA II CLOSED != HEBY MAY AUTHORIZE CONSEQUENTIAL WORK
ERA II CLOSED != DIRECTOR INTELLIGENCE IMPLEMENTED
ERA II CLOSED != DIRECTOR TWIN IMPLEMENTED
ERA II CLOSED != ASA ACTIVE
ERA II CLOSED != AGENTS SELF-MODIFY
ERA II CLOSED != PROACTIVE HEBY
ERA II CLOSED != DURABLE MEMORY AUTHORITY EXISTS
ERA II CLOSED != ORGANIZATION STRUCTURE AUTHORITY EXISTS
ERA II CLOSED != SECURITY OPERATIONS EXISTS
ERA II CLOSED != EVERY PROVIDER CAPABILITY EXISTS
ERA II CLOSED != ERA III STARTED
```

It means one thing: **the intended Hebun Intelligence foundation is complete.**

#### The Director ruling that permitted this closure

Director Intelligence is **FUTURE WORK and NOT an Era II closure blocker.** §14 places it beneath
Era II so that it never becomes a new top-level era; it also records that *"it remains future work,
and nothing selects it."* The ruling: **an era closes against its established outcome, not against
every future program positioned beneath it** — the same reading under which Era I closed while the
Organization Structure Authority stayed a recorded dependency.

§4's outcome reaches OBSERVE → DESCRIBE → HISTORY → COMPARE → SYNTHESIZE. Director Intelligence
introduces a later semantic level:

```
SYNTHESIZED EVIDENCE → ADVISORY INTELLIGENCE → DIRECTOR CALIBRATION

OBSERVATION    != RECOMMENDATION
ADVICE         != APPROVAL
CONFIDENCE     != AUTHORITY
RECOMMENDATION != EXECUTION
```

**ASA remains BLOCKED / DEFERRED**, re-measured at this closure: `agent-outcome-observation/`,
`agent-evaluation/` and `agent-improvement-hypothesis/` contain **zero** time-window predicates, and
the identifier `ASA` appears in **zero** files under `src` or `tests`. E2-7's window is over
`audit_log` in the recorded-act authority — **not** over agent evidence — so its prerequisite is
untouched and unauthorized.

**Era III is NOT started.** No era, program or milestone is activated by this closure. **The next one
requires a separate Director decision**, taken from measured repository and product reality rather
than from numbering.

```
ERA CLOSED          != NEXT ERA OPEN
CLOSURE             != ACTIVATION
0 MILESTONES REMAIN != NOTHING REMAINS TO BUILD
```

### 12.1 Era II — Security direction

**FUTURE / PROVISIONAL SECURITY CONSTRAINTS. Not implementation commitments, and no phase order is fabricated here.**

Concerns likely to become load-bearing as intelligence accumulates over authoritative evidence:

- security evidence observation — connecting a security surface to the audit sink that already exists. **This is the one item that has since been placed in the bounded order, as E2-2, and it is now ACTIVE for discovery and design (§12).** It is still not implemented and not connected.
- a Security Event / Finding / Incident authority, **only if a product requirement justifies one**
- deployment-wide model spend control — today's bound is per-process and honestly says so
- ingested-content trust boundaries, as external sources become reasoning input — the future capability is defined once in §13.1.1 (**PLANNED · NOT IMPLEMENTED**)
- rate limiting and abuse controls beyond the existing credential lockout
- security intelligence layered over authoritative evidence, never over fabricated signal

**None of these is created now.** No Security Event/Finding/Incident authority is established by this section, and no Security Sentinel is created here or anywhere.

---

## 12A. Knowledge Ingestion Depth (KID) — a post-Era-II program

```
KID = IMPLEMENTATION COMPLETE (KID-1 + KID-2 RELEASED)
KID PRODUCTION ACCEPTANCE = PASS — the whole path ran once, in production, on a real document
NOT AN ERA · NOT ERA III · NOT AN ERA II MILESTONE · NO KID-3

The production permission model was CHANGED after KID-2 by Director decision: the admission path
is Google Picker + the NON-SENSITIVE `drive.file` scope, so restricted-scope verification and CASA
are not on the accepted path (§12B). KID-1's `drive.readonly` decision remains true as of KID-1 and
is not rewritten.
```

**Selected by Director decision after the Post-Era-II Strategic Product Gate**, from measured
product reality rather than from numbering. Era II closed with Hebun able to describe an
organization truthfully — and production held **one** Knowledge fact against ten declared areas, so
the most honest answer Heby could give about the organization was that it knew almost nothing about
it. KID exists to close that, and only that.

**Program outcome:** a permitted human can intentionally admit real organizational content from an
external provider into Hebun's EXISTING Knowledge authority, with explicit provenance, and Heby can
later answer from what was admitted.

**The program is finite: two milestones.** KID-1 reads; KID-2 admits. **Both are released, so the
program's implementation is complete and no third milestone exists or will be created.** The
release gate that remained has now been run: a human granted the per-file permission, chose one
real Google Doc in Google's own chooser, admitted it, and Heby answered from it in production
(§12B). *Implementation complete* and *production-accepted* were recorded here as different states
because they are — and both are now true.

```
PROVIDER READ        != KNOWLEDGE
DISCOVERED DOCUMENT  != INGESTED DOCUMENT
INGESTED CONTENT     != AUTHORITATIVE ORGANIZATIONAL FACT
EXTERNAL CONTENT     != AUTOMATICALLY TRUSTED CONTENT
AUTHORIZED READ      != KNOWLEDGE ADMISSION
CONTENT              != INSTRUCTION
```

### 12A.0 KID-0 — discovery and architecture gate · **PASS**

A read-only pass established that **no new Knowledge subsystem is needed**, and it found the seam
that made the program small: `ingestKnowledgeFile` does not take a browser `File`. It narrows
`file: unknown` to a structural surface — `{ name, size, type, arrayBuffer() }` — so a provider
adapter producing that shape reuses the whole released gate chain unchanged. The admission authority
already exists (the Knowledge write authority, which `attachExternalReference` already consults),
and the provenance model already exists and is **live in production**: `knowledge_external_references`
carries a real row today, linking the tenant's one fact to a GitHub repository.

**Recorded blockers:** Google restricted-scope verification and CASA, and the extensionless Google
Doc. KID-1 answers the second and inherits the first.

### 12A.1 KID-1 — Provider Content Read · **RELEASED**

```
KID-1 = RELEASED
IMPLEMENTED · DEPLOYMENT NOT MEASURED · NOT PRODUCTION-ACCEPTED
REAL GOOGLE ACCEPTANCE = NOT YET VERIFIED (blocked on Google verification + CASA)

PROVIDER READ != KNOWLEDGE        METADATA READ != CONTENT READ
CONTENT != INSTRUCTION            AUTHORIZED READ != PERSISTENCE
```

**KID-1 stops at the provider boundary.** It ends with real provider content bytes returned to a
server-side caller, and nothing else: no ingestion, no Knowledge write, no external reference, no UI,
no route, no schema and no migration.

#### The scope decision, verified against Google rather than assumed

| Scope | What Google says | Verdict |
|---|---|---|
| `drive.metadata.readonly` | INT-4's grant. `files.list` / `files.get` for metadata; **cannot download** | Unchanged, and still the metadata capability's only scope |
| `drive.file` | **Non-sensitive**, per-file, granted through the **Google Picker** or the app's own picker. Accepted by both `files.get?alt=media` and `files.export` | **Not usable yet** — Hebun has no Picker, and this repository discovers documents with `files.list` against the user's Drive. Under `drive.file` that call returns only already-granted files, so a fresh connection would report the capability available and read an empty Drive |
| `drive.readonly` | **Restricted** — "view and download all your Drive files". Accepted by `files.get?alt=media` and `files.export` | **CHOSEN**, because it is the only scope that works with the architecture that exists |

**The cost is recorded, not softened.** `drive.readonly` is a restricted scope: production use
requires Google verification and a CASA security assessment, the same debt INT-4 recorded for the
metadata scope and did not work around. **The least-privilege path is sequenced, not closed** — the
capability→scope map is keyed by CAPABILITY, so a later Picker-based capability can request
`drive.file` without touching or reinterpreting this entry.

#### A second capability, never a wider first one

`google.drive.content.read` is separate from `google.drive.metadata.read` at every layer: its own
catalog entry, its own scope, its own consent, and its own availability answer. A tenant holding only
the metadata grant is refused content **before any credential is spent**, and their metadata reads
keep working. **Both capabilities declare an empty write set**, so no grant makes this connection
write-capable.

#### The extensionless Google Doc, answered

A native Doc has no filename extension and cannot be downloaded with `alt=media` at all. KID-1
returns a **closed normalized `contentKind`** — `google-doc-text`, `plain-text`, `markdown` — so a
later boundary maps *that* through an allowlist instead of trusting a provider-declared MIME string.
The readable-type map is closed and consulted, never supplied: Sheets, Slides, PDF, DOCX, images and
everything else are refused rather than falling through to a generic download.

Supported: native Google Docs (via `files.export` to `text/plain`), `text/plain`, `text/markdown`.
**PDF is deliberately absent** — the parser exists and is bounded, but pointing it at untrusted
external bytes is a separate security surface that does not ride along with a scope expansion.

#### Bounds, and why each is checked where it is

The export MIME type is a frozen constant. Shared drives stay unclaimed. The file id is the only
caller input and is pattern-refused before use, so it cannot steer the request path. **Size is
bounded twice**: Drive's declared `size` gates the request *before any body is transferred*, and the
received byte count gates the result — because a declared size is a claim, a byte count is a
measurement, and a Workspace document declares no size at all. Bytes that are not UTF-8 are refused
rather than replaced.

#### Validation as released

`597/598` suites pass — **not a fully green run, and it is not reported as one.** Typecheck clean
and the build compiles. The suite total moved 596 → 598 because KID-1 adds two: the capability and
seam, and a boundary walker.

The single failure is `tests/k2-flow/create-and-read-postgres.ts`, the **known pre-existing K2
concurrency flake**. It was characterized rather than assumed: it passes on 3 of 4 isolated re-runs,
and it references **none** of the modules this milestone touched. It is still a flake and this
release does not record it as fixed.

**The firewall walks the real import graph** and proves **zero** Knowledge feature modules are
reachable from the content seam at any depth. Three Knowledge *schema* files are in the closure and
always will be — the availability seam needs a database handle, and `db/client.server.ts` imports the
schema barrel — so the assertion is about **capability, not vocabulary**: a Drizzle table declaration
is a description, not permission. The route by which they arrive is pinned, and the seam is proved to
name no schema module itself. KID-1's reach into governance, action, agent and Knowledge features is
asserted **equal to the released INT-4 seam's**, so this milestone added a capability and not a
wider reach.

**Six released pins were repaired, and all six stricter.** INT-4's directory-wide "no module reaches
file content" was **relocated** rather than deleted — it now asserts INT-4's own modules and the
metadata half of the transport, which is the sentence INT-4 actually owns. INT-3's Drive-scope pin
became a two-entry **allowlist**. Three capability censuses gained the new name. And PUB-1's Drive
write bite-proof **split into one per capability** — which is how a real gap was found.

#### A public claim that had quietly become a promise this repository could not keep

KID-1's own new bite-proof **did not bite**: a write scope added to the content capability left the
site still publishing that nothing in Drive is written, because the released guard checked only the
metadata capability's write set. The guard now covers **every** Google capability.

The published limit also read *"No file content is read"* — a blanket denial about Hebun. It is now
*"This capability reads no file content"*, scoped to the capability it was ever entitled to speak
for. **The content capability is deliberately not published at all**, under this file's own standing
rule that a capability which cannot be used is absent from the site.

#### Provider acceptance — the states, kept apart

```
IMPLEMENTED          = YES
CONFIGURED           = NOT MEASURED (no deployment configuration was changed)
AUTHORIZED           = NO  (no human has granted the content scope)
CONNECTED            = NO
VERIFIED             = NO  (no real Google content read has occurred)
PRODUCTION-AVAILABLE = NO  (blocked on Google verification + CASA)
```

**No mock proves provider acceptance, and none is claimed here.** Every test above uses a fake
transport and proves Hebun's own contract. The acceptance procedure is: a human authorizes
`google.drive.content.read` through the existing capability-upgrade route — which needed **no
change**, because the closed map resolves the new capability already — Google reports the content
scope actually granted, one supported document is selected, and the seam returns its real text with
**no Knowledge write of any kind**.

#### What KID-1 is NOT

It is not ingestion, not admission, not a Knowledge capability and not a product loop. It reads one
document a caller names and returns it. KID-2 was not authorized by that release; it was authorized
separately by the Director and is recorded at 12A.2 below.

---

### 12A.2 KID-2 — Provider Content Admission · **RELEASED**

```
KID-2 = RELEASED
IMPLEMENTED · DEPLOYMENT NOT MEASURED · NOT PRODUCTION-ACCEPTED
REAL GOOGLE ACCEPTANCE = NOT YET VERIFIED (blocked on Google verification + CASA)

PROVIDER READ != KNOWLEDGE        READ CONTENT != ADMITTED CONTENT
ADMISSION != RATIFICATION         PROVISIONAL != AUTHORITATIVE
INGESTED != CORRECT               CONTENT != INSTRUCTION
```

**KID-2 completes the bridge KID-0 found and adds no Knowledge system.** A permitted human selects
ONE discovered document, supplies the classification the existing authority already requires, and the
document's content travels the released path unchanged:

```
KID-1 content read → provider-content adapter → ingestKnowledgeFile → ingestKnowledgeSource
                   → the ONE Knowledge writer → attachExternalReference (KR-EXT1)
```

**No new authority, no new writer, no new table, no schema and no migration.** The ledger is
unmoved at 39, and a suite asserts that count. The bridge contains no `insert`, `update`, `delete`,
`transaction` or database handle, and names no `@/db` module at all — every act it causes belongs to
a released module it calls by name.

#### What it reuses, and what that leaves it owning

| Decision | Owner | KID-2's part |
|---|---|---|
| Who may admit | `resolveKnowledgeWriteAuthority` (K2's band) | Resolves it FIRST, before any credential is spent |
| May this be read | KID-1's capability gate | Calls the released seam; adds no second interpretation |
| Which types are readable | `GOOGLE_DRIVE_READABLE_TYPES` | Unchanged |
| What the content becomes | **KID-2's closed map**, keyed by content KIND | The one thing this milestone owns |
| Bounds, decoding, chunking, digest, duplicate rule, transaction, audit, standing | R4C.1 + the ingestion path | Unchanged, and proved unchanged |
| What it is about | `attachExternalReference` (KR-EXT1) | Composes the reference from released constants |

#### The extensionless Google Doc, closed

The adapter is keyed by `contentKind` — Hebun's own normalized answer from its own transport — and
**never** by `providerMimeType`. A native Doc exported as `text/plain` becomes `<sanitized name>.txt`
with type `text/plain`; plain text becomes `.txt`; Markdown becomes `.md`. The released
`SUPPORTED_FILE_EXTENSIONS` table then derives the source type from the extension **Hebun appended**,
so a Drive document named `report.pdf` that the transport classified as text becomes `report.pdf.txt`
and is read as text. **A provider-declared MIME type cannot select a parser**, and there is no
generic MIME parser, no sniffing and no fallback branch.

The allowlist is keyed by kind and not by MIME type for a reason that is the fail-closed direction:
**adding a readable type to the provider transport does not silently make it admissible into
Knowledge.** That is a second decision, taken in the adapter, and a test asserts the two maps agree
so a fourth kind added on one side alone fails visibly.

The document's name is untrusted text: control characters and both path separators are removed, the
stem is bounded by the released title bound in code points, and Hebun's extension is appended LAST so
`extensionOf` — which reads the last dot — can only resolve to the one Hebun chose. A name with
nothing usable left is **refused**, not replaced with an invented one.

#### Two authorizations, and neither grants the other

```
PROVIDER READ AUTHORIZED   AND   KNOWLEDGE ADMISSION AUTHORIZED
```

The Knowledge band is resolved **before** the provider is asked anything. That is R4C.1's gate order
and its reason — an unauthorized caller must not be able to use the refusals as an oracle — and here
it buys something further: a person who may not author Knowledge never causes a Google credential to
be spent and never learns what this organization connected or what is inside it. The file boundary
re-checks the band for itself, deliberately, exactly as it does for an upload.

Tenant identity comes only from the resolved server context. There is no parameter for a tenant id,
an integration id or a credential id, so naming another organization's connection is not refused —
it is **unrepresentable**.

#### Partial failure: the honest answer to a question with no clean one

**Admission and provenance cannot commit together, and that is a fact about the released seams, not
a preference.** `ingestKnowledgeSource` opens and owns its own transaction and takes no outer one;
`attachExternalReference` accepts no transaction parameter at all. Inventing a shared one would give
one authority a handle into the other's write — the cross-authority ownership this repository
refuses — and simulating a rollback by deleting admitted Knowledge is worse: nothing here holds
retraction authority, and Knowledge is never deleted.

So the truth is reported rather than smoothed over, and the operation is made **idempotent** instead:

| State | What is true | What the surface says |
|---|---|---|
| `admitted`, provenance complete | Every fact carries the declaration | Admitted as N provisional records; all N record which document they came from |
| `admitted`, provenance incomplete | The Knowledge is real, provisional and readable; some declarations are ABSENT | **"The provenance is incomplete"**, with the count and the reason, and how to finish it |
| `already-admitted` | The existing duplicate rule refused a second write | Nothing was written; the declarations were completed |

**Repeating the same admission is the recovery path**, and it is proved against a real database: a
run whose reference authority is unreachable admits the Knowledge and reports `declared 0`; the same
call again is refused as a duplicate — nothing written twice — and completes every missing
declaration. The fact identities on that path are derived with the ingestion path's **own exported**
identity function from the digest it just reported, and one that does not resolve to a row is
counted as unresolved rather than attached to something else.

A declaration is attached to **every** fact the source produced, not to the first: a chunk of the
document is still the document, and a reference on one alone would leave a provenance trace that
dead-ends on every other record the same import created.

#### The trust boundary, proved rather than detected

Provider content is DATA. There is no prompt-injection "detector" here and there deliberately is
none — **the architectural protection is that content is not instruction**. A hostile document that
declares its own domain, scope, standing and a tool call is admitted against a real database and
comes back out as the same characters, filed where the HUMAN filed it, `draft`/`provisional`, with
zero action permits in existence.

#### What it deliberately does not do

No multi-select, no folders, no crawl, no sync, no scheduler, no automatic admission, no automatic
ratification, no PDF, no DOCX, no Sheets, no Slides, no vector search. **Deleting the document at
the provider does not retract admitted Knowledge** — the released retraction authority remains the
only way, and the surface says so before the act.

#### Validation as released

Typecheck clean, **lint clean with zero errors**, and the build compiles; `/knowledge` prerenders
with the new section, and the section was rendered and read in a browser rather than assumed. The
suite total moved 598 → 602 because KID-2 adds four suites and no released suite was deleted.

**The first full run was 601/602, and the one failure was REAL — caused by this milestone.**
`tests/cmdv3-command-composition/composition.ts` holds a *named* census of every `StateBlock`
consumer, and the new admission control legitimately joins it: it must keep `restricted` (no session
or a role that may not author), `unavailable` (no persistence) and `empty` (nothing discovered to
admit) apart, and hand-rolling a tenth treatment would have been the regression. The census was
extended with that justification, re-verified green, and **one replacement full suite** was run:
**602/602, fully green**. A named census failing on a legitimate addition is the census doing its job.

**The known pre-existing K2 concurrency flake did NOT reproduce in either run.** It is not recorded
as fixed and no claim is made about it here — it simply did not fire.

**Nine bite-proofs were watched to bite**, each mutating real source and required to fail for the
intended reason: the provider's MIME choosing the representation, a kind added to the allowlist with
no reader behind it, the provider read moved ahead of the authorization gate, the domain inferred
from the document, the transport gaining an edge into ingestion, an unnamed door in the bridge, the
bridge opening a transaction, and two ways the surface could stop naming an outcome.

**Four released censuses were extended precisely, and none relaxed.** The two Knowledge-action
lists (K2, K3) gained the one new action with its justification. KID-1's "no route, action or UI
names the content seam" now *also* names the exact set of `src/` consumers, which is stricter than
the window it sits beside. And the discovery section's provenance assertion, which read a fixed
900-character window forward, now measures the section's exact extent — necessary because the
admission section sits immediately after it and is correctly `authoritative`.

#### Provider acceptance — the states, kept apart

```
IMPLEMENTED          = YES
CONFIGURED           = NOT MEASURED (no deployment configuration was changed)
AUTHORIZED           = NO  (no human has granted the content scope)
CONNECTED            = NO
VERIFIED             = NO  (no real Google content read or admission has occurred)
PRODUCTION-AVAILABLE = NO  (blocked on Google verification + CASA)
```

**No mock proves provider acceptance, and none is claimed here.** Every provider answer in every
KID-2 test is fabricated; what is real is every Hebun authority downstream of the provider boundary,
proved against a disposable PostgreSQL database. The acceptance procedure, when the scope becomes
grantable, is: one real Google Doc selected in `/knowledge`, real content read, the existing
Knowledge authority admits it, standing is `draft`/`provisional`, the external reference persists,
Knowledge coverage changes truthfully, Heby answers one question from `/knowledge` grounded in the
admitted content, and the provenance trace reaches the real provider document.

#### What KID-2 is NOT

It is not synchronization, not a second Knowledge system, not ratification, and not a claim that any
admitted content is correct. **The KID program's IMPLEMENTATION is complete, and its PRODUCTION
ACCEPTANCE is now PASS** — under the Picker + `drive.file` path of §12B, not under this milestone's
own `drive.readonly` capability, which remains unaccepted and still carries Google's verification and
CASA debt. Those are different states and are still recorded as different states. **No KID-3 exists
and none was created** — the acceptance above was run as a release gate, exactly as the procedure in
this section specified, and it was not an engineering milestone.

---

## 12B. Google least-privilege adaptation — Picker + `drive.file` · **PRODUCTION-ACCEPTED**

```
GOOGLE LEAST-PRIVILEGE ADAPTATION = RELEASED + PRODUCTION-ACCEPTED
NOT A KID MILESTONE · NOT KID-3 · NOT AN ERA · NOT ERA III

USER-SELECTED FILE != ALL DRIVE FILES        SELECTION != ADMISSION
```

**A permission decision, not a capability.** It adds no Knowledge capability, no schema, no
migration, no authority and no format. It changes which Google permission the production admission
path asks for, and the surface that selection happens on. The KID program's implementation was
already complete; this is what its production acceptance was blocked behind.

### Why the Director chose it

A **Post-KID enablement gate** measured Google's current policy rather than remembering it, and
found the blocker larger than recorded: **`drive.metadata.readonly` is classified RESTRICTED too.**
Hebun had held two restricted scopes since INT-4, so dropping only KID-1's `drive.readonly` would
not have cleared restricted-scope verification or CASA. That reframed the choice.

| | Keep `drive.readonly` | **Picker + `drive.file`** |
|---|---|---|
| Google classification | RESTRICTED ×2 | **NON-SENSITIVE** |
| Restricted-scope verification | required | **not required** |
| CASA security assessment | required, **annually**, paid | **not required** |
| Consent sentence | "View and download **all** your Drive files" | only the document the user picks |
| Blast radius of a stolen token | the customer's entire Drive | files already handed to Hebun |
| Engineering | none | bounded, and it touched no Knowledge authority |

Google's own Drive scope guide names `drive.file` the recommended scope and recommends the Picker
over an app's own file picker. Two further facts decided it: the permitted use cases for restricted
Drive scopes are narrow enough that Hebun's fit was **arguable**, and the Limited Use policy — which
by its own wording applies to data from **Sensitive and Restricted** scopes — carries a clause
restricting use of the data with machine-learning models. A non-sensitive scope is outside that
clause. **Least privilege was not the tie-breaker; it was cheaper, faster, more saleable and less
legally exposed at the same time.**

### KID-1's decision is not rewritten

**KID-1 chose `drive.readonly` correctly, given the architecture that existed.** Without a Picker,
`drive.file` grants access to nothing, so a connection would have reported available and read an
empty Drive. KID-1's own record says so and stands unaltered. **The Picker changed the architecture,
not the history** — which is exactly why KID-1's capability→scope map was keyed by CAPABILITY, with
its header recording that a later Picker-based capability could arrive "without touching this entry".
This is that capability.

### A third capability, never a remapping

`google.drive.file.content.read` → `https://www.googleapis.com/auth/drive.file`.

The two released capabilities keep their scopes **because production records name them**: KID-2
writes the capability key into `knowledge_external_references`, so a reference declared under
`google.drive.content.read` means "this fact arrived under a Drive-wide grant". Silently repointing
that key would rewrite the meaning of rows already written, and no reader could tell which
permission a document actually arrived under. A real-database test asserts both spellings land on
the same table from the two paths.

The choice of permission is fixed by **which function is called** — `admitPickedProviderDocument`
versus `admitProviderDocument` — never by a field, because the server actions build their input from
a form and a client that could name the capability could ask for a Drive-wide read recorded as
though it were per-file.

### The one boundary this deliberately widens

INT-4 and KID-1 proved a tenant's Google access token never leaves the server. **Google's Picker
cannot work that way**: it renders in the browser and requires an OAuth token through
`setOAuthToken`. So the adaptation makes a **conscious, bounded exception**, and says so in the
module rather than around it.

- **Exposed:** one Google *access* token, short-lived by Google's design.
- **Not exposed:** the refresh token, the client secret, the state secret, any credential or
  integration identifier, any vault material.
- **Gated:** the signed-in human must hold the Knowledge authoring band *and* the organization must
  hold the **per-file** capability. A tenant holding only the Drive-wide grant is **refused a token**
   — releasing one on that grant would put a key to the whole Drive in a web page, which is the
  thing this adaptation exists to prevent.
- **Bounded:** a firewall asserts **exactly one module** in the repository hands a token to a
  caller. A second is a decision somebody has to record there.

The browser-side alternative — Google Identity Services minting its own token — was considered and
**rejected**: it would create a second Google authorization path the connection authority does not
own and cannot see, which is the two-interpreters defect this codebase refuses everywhere else.

Two new configuration values are classified honestly rather than defensively: the Picker **API key**
is a browser key, and the **app id** is the Cloud project number. Both are browser-safe
configuration, both reach the browser by design, and neither is a secret. Treating them as secrets
would be a false claim in the other direction.

**The referrer restriction this section once claimed is NOT in force.** Production acceptance below
records what the deployment actually holds: the key's Application restriction is **None**, and its
API restriction is Google Picker API. A sentence describing a protection that was later removed is
the kind of false claim this repository refuses in the other direction too.

### What the surface does now

Connect Google → **Choose from Google Drive** → Google's own chooser, filtered to the admissible
types → one document → classify it → Admit. The chooser enables no multi-select feature and excludes
folders explicitly. The admission card no longer consumes the Drive-wide discovery listing at all,
which is what makes "the production path needs no restricted scope" structural rather than stated.
The discovery section above it is untouched and still admits nothing.

**Closing the chooser is not a failure.** It is a named outcome and is reported as a decision the
human made, alongside: Google not connected, per-file permission not granted, chooser not
configured, unsupported document, content read failed, Knowledge authorization refused, validation
refused, duplicate, admitted-with-incomplete-provenance, and fully admitted.

### Validation as released

Suite **605/605, fully green** (602 + 3 new suites). Typecheck clean, lint clean with zero errors, build compiles, `/knowledge`
renders. Three suites added; no released suite deleted.

**Eight bite-proofs were watched to bite**, each mutating real source and required to fail for the
intended reason — including the single change that would undo the whole adaptation while leaving
every name in place: repointing the per-file capability at `drive.readonly`.

**One bite-proof did NOT bite, and it found a real gap.** Dropping the capability argument at the
bridge's call site left the provenance test passing, because that test asserted the *helper* rather
than what an admission actually produced. The assertion now reads the bridge's own output. A second
weakness surfaced the same way: the suite's list of "restricted scopes" was derived from the
constants under test, so repointing one would have silently redefined what restricted meant. It is
now written as literals, with a pin tying Hebun's names to Google's classification.

**Seven released censuses were extended precisely, none relaxed** — three Google capability lists,
the scope-upgrade census, the Drive-scope allowlist, and the two Knowledge-action lists.

**Two released assertions were REPLACED rather than weakened, and both replacements are stronger.**

- KID-2 proved single-selection with a radio group. Selection now happens in Google's chooser, so
  the proof is that Google's multi-select feature is never enabled, folders are excluded explicitly,
  and exactly one identifier reaches exactly one call site.
- INT-3 banned the string `auth/drive.file` outright as "write-capable", and **its reason was real
  and is not dismissed**: `drive.file` does permit writing files the app itself created. A string
  ban can only prove a scope was not named. What replaces it proves no write can happen — every
  non-GET request in the Google transport goes through one helper whose call sites are pinned to the
  OAuth token and revocation endpoints, no Drive URL is ever posted, patched, put or deleted, and
  every Google capability declares an empty write set. **The concern outlived the mechanism that
  expressed it, so the mechanism was upgraded rather than the concern discarded.**

### Production acceptance — RUN, on a real document · **PASS**

```
IMPLEMENTED          = YES
CONFIGURED           = YES  (Picker API key + app id present in production)
AUTHORIZED           = YES  (a human granted the per-file scope; recorded grant carries drive.file)
EXECUTED             = YES  (real Picker, real Google Doc, real provider read, real admission)
VERIFIED             = YES  (measured in production against the released read seams)
RESTRICTED SCOPE REQUIRED BY THE ACCEPTED PATH = NO
CASA REQUIRED BY THE ACCEPTED PATH             = NO
```

The Director revoked Hebun's existing Google access first, re-authorized for identity +
`drive.file` only, opened Google's chooser, cancelled once, reopened, selected exactly one Google
Doc, classified it `policies` / company-wide, and admitted it. Heby then answered from it in the
`/knowledge` workspace, citing the record and its standing.

**Measured in production afterwards, not inferred from the screen:**

| Claim | How it was measured | Result |
|---|---|---|
| Grant carries `drive.file` | `integrations.scopes` | `openid`, `userinfo.profile`, `userinfo.email`, `drive.file` |
| No restricted Drive scope held | same row | `drive.readonly` absent, `drive.metadata.readonly` absent |
| The read ran under the per-file grant | connection last written 21:50:49Z; reference declared 22:15:48Z, connection unwritten since | **the whole path ran while Hebun held no restricted scope** |
| Provenance names the per-file capability | `knowledge_external_references` | `google-workspace` · `google.drive.file.content.read` · `document` · declared by a **human** |
| Provenance does NOT name the Drive-wide capability | same table | `google.drive.content.read` absent |
| One record, from the selected document | fact ↔ node ↔ reference join | exactly **1**, `chunkCount: 1` |
| Classification | `knowledge_facts` | `domain_key = policies`, `knowledge_scope = company-wide` |
| Standing | `knowledge_nodes` | `provisional` · `draft` · `ratification_decision_id` NULL · `ratified_at` NULL |
| Real provider content landed | node `statement` | 38 chars, contains the acceptance fact |
| Schema untouched | production migration ledger | **39**, equal to the repository journal |

**Coverage moved truthfully: 0/10 → 1/10.** `policies` now holds one fact in force and reports
**covered**. The released projection is explicit that this is correct — *"Coverage is not
RATIFICATION. A category covered entirely by unapproved drafts is covered."* The pre-existing
`engineering` fact still folds to no declared area and still contributes to nothing.

**Standing was NOT promoted.** The admitted record is provisional, draft, unratified. Nothing in
this acceptance ratified anything, and admission is not ratification.

### The Picker incident, classified honestly

The Picker first failed in production with Google's own `The API developer key is invalid.` The
API-key/app-id wiring was traced end to end — env resolver → session authorization → `setDeveloperKey`
/ `setAppId` — and every hop passes named fields with no possible swap. **No source defect was
found, and no source was changed.**

The Director then changed the key's **Application restriction from Websites/referrer to None**,
leaving the API restriction as Google Picker API, and after propagation the Picker opened and
worked. **That is a correlation with a fix, not a proven cause.** No Google-side evidence was
obtained; the key's value is write-only in the deployment system and this repository has no Google
Cloud read seam. The stronger claim is not made.

**The remaining implication is recorded rather than resolved:** the production Picker API key is
**not website-restricted**. It remains API-restricted to Google Picker API *per the Director's
Google Cloud configuration* — human-observed, not verified from here. This is a deployment security
tradeoff that may deserve hardening investigation later. **It does not invalidate the functional
acceptance, and this closure does not solve it.**

### One observation that is not a defect

Heby's answer rendered a parenthetical English gloss that translated *Mavi* as "Brown". The stored
Knowledge was checked: the node's statement contains the original fact and does **not** contain that
word. So the source, the provider read and the admitted record are all intact, and the gloss is a
presentation artifact of the model's own answer rendering. **Retrieval of the source fact
succeeded.** Nothing here is repaired, because nothing in the ingestion path is wrong.

### What this acceptance does NOT authorize

**Workspace availability is not global Heby availability.** This ran in `/knowledge` and is evidence
about `/knowledge`. It is **not** justification to widen Command grounding, and it opens no
milestone. `drive.file` is not widened. No second Knowledge or provenance authority exists.

---

## 13. Era III — Constraints and Future Direction

**Era III is OPEN, by explicit Director decision.**

It was **not** opened by Era II closing, **not** by the first governed production execution succeeding, and **not** by numbering — every one of those was refused in writing before this decision was taken (§12.9, §20). It was opened the only way this document permits: a separate Director decision, taken under §18 rule 12, from measured repository and production reality.

Opening the era selected no milestone and authorized no implementation. **That decision was then taken separately**: the Director selected **Agent Mandate Authority** as the first Era III program, and **AMA-1 — Authority Foundation — AMA-2 — Proposal Enforcement — AMA-3 — Product Surface and Heby Grounding — are all RELEASED, and AMA-4 — Production Acceptance — is PRODUCTION-ACCEPTED** (§20). **The Agent Mandate program is CLOSED.** Era III's state is therefore **OPEN**: one program closed, no program active, and an era outcome nobody has measured.

**AMA-4 closed the program by exercising it, not by extending it.** A human recorded an empty ceiling, watched an agent-originated proposal be refused `action-outside-agent-mandate` with no row written, revised the ceiling to `["send"]`, filed a real proposal that stopped at `pending`, and asked Heby what it was for. The empty ceiling had to come first: `AGENT_ORIGINABLE_ACTION_KINDS` is `["send"]`, one kind, so "outside the mandate" is reachable **only** through an empty scope — the revision was structurally required, not manufactured. One real defect was found at the acceptance gate and repaired: the durable record collapsed all three mandate refusals into `not-authorizable`, which is exactly what `action-authorization/contracts.ts` says may never happen. Closure: `docs/product-vision/runtime/hebun-ama4-production-acceptance-closure.md`.

**AMA-1 establishes what a mandate IS. AMA-2 makes it bite.** AMA-1 enforced nothing, and that absence was measured rather than promised; AMA-2 turned the measured absence into a bounded presence at exactly one seam, and **nothing else about a mandate changed**. A mandate is the organization's recorded statement of the bounded purpose one durable agent serves and the maximum surface inside which it may propose — a **ceiling**, never a grant, that can only ever SUBTRACT from what the released origination vocabulary already permits.

```
ERA III OPEN          != ERA III NEAR CLOSING
ONE PROGRAM CLOSED    != THE ERA OUTCOME IS MEASURED
PROGRAM CLOSED        != NEXT PROGRAM SELECTED
MANDATE RECORDED      != PROPOSAL-ENFORCED
MANDATE RECORDED      != HEBY-GROUNDED
MANDATE RECORDED      != PRODUCTION-ACCEPTED
PRODUCTION-ACCEPTED   != AGENTS FULLY BUILT
PRODUCTION-ACCEPTED   != A SECOND AGENT EXISTS
REFUSED               != COSTLESS
MANDATE               != AUTHORITY
MANDATE               != PERMISSION
MANDATE               != CAPABILITY
MANDATE               != PERMIT
MANDATE               != EXECUTION
MANDATED              != AUTHORIZED
IN SCOPE              != APPROVED
WIDER MANDATE         != MORE POWER
```

The era is constrained in advance, and opening it relaxes none of the following:

- Autonomy is exercised only where an authority to act was explicitly established and recorded.
- Observation of the operational chain never becomes authority over it.
- No Era III capability may be opened while Era I remains open.

### 13.1 Era III — Security direction

**FUTURE SECURITY CONSTRAINTS for consequential autonomy. None of the following is implemented, and Program V owns none of their runtime.**

- per-tenant containment — today's outbound kill switch is deployment-global, and its own module records that as a limitation rather than hiding it
- backup, restore and disaster recovery — no backup, restore or failover path exists anywhere today
- continuous security governance
- a security policy authority, **only if product requirements justify one**
- trust modelling, **only if real autonomous relationships require it**
- long-running authorization re-validation on material context change
- security exception handling — baseline, authority, residual risk, duration, expiry
- resilience and recovery evidence

Distinguish throughout: an operator ceremony that a human runs is not automated resilience. Credential rotation and bootstrap credential recovery exist today as **ceremonies**; that is what they are, and it is not disaster recovery.

#### 13.1.1 Secure Content Ingestion / Ingestion Guard · **PLANNED · NOT IMPLEMENTED**

**Recorded future capability. Not selected, not numbered, not authorized, and it creates no authority.** This is the single definition; §12.1 and §20.4 refer here and do not restate it.

**SCI-0 DESIGNED (2026-10-06) — architecture and trust boundary only, NOT IMPLEMENTED:** [`hebun-sci0-secure-content-ingestion-trust-boundary.md`](product-vision/runtime/hebun-sci0-secure-content-ingestion-trust-boundary.md). SCI owns security admissibility at the untrusted-content boundary and nothing else. **SCI-1 (instruction-channel integrity) CLOSED / PRODUCTION-ACCEPTED** `390be538`: [`hebun-sci1-instruction-channel-integrity.md`](product-vision/runtime/hebun-sci1-instruction-channel-integrity.md). Remaining SCI prerequisites: provenance-derived admissibility, version-level integrity binding. Secure Content Ingestion as a whole remains NOT IMPLEMENTED.

**Purpose.** Externally supplied content is treated as untrusted input **before** it can influence Knowledge, agents, reasoning, organizational decisions or execution.

**Scope, as applicable:** PDF and document uploads · URLs and web pages · books and long-form documents · video / transcript ingestion · email- and message-derived content · Google Drive and other connector-derived documents · any other externally supplied file or content.

**Constitutional candidate principle — recorded, not ratified:**

> *"Hebun'un bir içeriği okuyabilmesi, o içeriğe güvenmesi anlamına gelmez."* — reading is not trusting.

```
READABLE              != TRUSTED
EXTERNAL CONTENT      != TRUSTED BY DEFAULT
PARSED / RETRIEVED / SUMMARIZED / REASONED OVER != AUTHORITATIVE KNOWLEDGE
TECHNICALLY SAFE      != FACTUALLY TRUSTWORTHY
FACTUALLY USEFUL      != TECHNICALLY SAFE
SOURCE REPUTATION     != TRUTH
MODEL JUDGMENT        != SECURITY AUTHORITY
INJECTED INSTRUCTION  == DATA, NOT INSTRUCTION
```

**Principles.**

1. External content is untrusted by default.
2. It does not become authoritative organizational Knowledge because Hebun can parse, retrieve, summarize or reason over it. No silent promotion into Knowledge.
3. Security assessment and epistemic (truth) assessment are separate questions with separate answers.
4. An LLM is never the sole security authority. Enforceable security decisions belong to deterministic controls, isolation / sandbox boundaries and explicit policy, where applicable.
5. Prompt-injection and agent-manipulation content is data, never automatically an instruction.
6. Provenance survives ingestion, so Knowledge, reasoning and Governance can tell source, derived information and authoritative organizational truth apart.
7. Risk or uncertainty fails closed wherever the requested downstream use requires trust or authority.

**Capabilities to evaluate — candidates, not commitments:** claimed vs actual file type · integrity and malformed-file checks · active / embedded content detection · malware scanning through an appropriate security boundary · URL, domain and redirect-chain assessment · suspicious download / content behaviour · isolated or sandboxed extraction · prompt-injection and indirect prompt-injection detection · agent-manipulation detection · external-link discovery and risk classification · provenance capture · source trust / reputation signals (never equated with truth) · quarantine / block / restricted-use states · human or Governance review for appropriate risk classes · auditable security findings and decisions.

**Authority boundaries.** §7.3 governs: extend existing owners, never a central replacement.

- **No AI Security Agent as sole authority** (§20.4 already forbids a Security Agent / Sentinel authority). A future security agent may inspect, classify, explain and recommend; enforceable admission / security state belongs to an explicit Hebun security or ingestion owner that future repository architecture must determine — **not decided here**.
- **Knowledge remains the Knowledge authority.** The guard can refuse or restrict content; it cannot admit, ratify or promote it.
- **Governance remains the consequential decision and authorization authority**, unless future repository reality establishes another legitimate owner.

**What exists today — partial boundaries, not this capability.**

| Exists | What it does | What it does not do |
|---|---|---|
| TB-1 trust classes (§11) | Every model-request field is classified; retrieved material is `untrusted-content` | `detectsInjectedInstructions: false`, `neutralizesInjectedInstructions: false` — classifies and contains, does not detect |
| R4C.1 upload boundary | Authority first, extension allowlist, byte bounds, strict decoder, raw file never kept | No content-type verification beyond the decoder, no malware scan, no sandbox |
| R4C.2 PDF ingestion | Bounded parser behind its own gate | No isolated extraction, no active-content detection |
| KID-2 / §12B provider admission | One human admits one Drive document into draft / provisional Knowledge; a provider MIME string cannot select a parser | No security assessment, no reputation, no quarantine state |

This roadmap records **no** URL / web, book, transcript or message-derived ingestion path, and **no** malware scanning, sandboxed extraction, injection detection, quarantine state or security-finding authority. None of those is implemented.

**Prerequisite for future learning.** Any capability in which Hebun learns from books / PDFs, videos / transcripts, websites, research material or connector content depends on this boundary first. Conceptual flow — **not implemented**:

```
External Source
→ Secure Content Ingestion
→ Provenance-preserving extraction
→ Knowledge candidate / source material
→ reasoning and hypothesis generation
→ evidence / review
→ Governance / Director decision where required
→ authoritative Knowledge / Architecture / Constitutional admission — only where explicitly approved
```

**Agent Platform dependency.** This is a **cross-cutting security dependency of any future Agent Platform (§20.4)**, not a feature of one agent. An agent does not gain trust in external content because it can access or retrieve it.

### 13.2 TRH — the Turkish Rug House delivery line · recorded after the fact

**Recorded here after the fact, because this document did not know it existed.** TRH ran from `TRH-0`
to `TRH-25` while §9's baseline stayed at `0005f72` / ledger 39. That is a navigation failure in this
page, not a governance failure in the work: every phase carries its own closure record, and those
records — not this section — remain the authority for what each one measured. This is a pointer, and
deliberately not a summary of twenty closure documents.

**It was never selected as an Era III program, and this section does not retroactively make it one.**
§4 and §13 both still read *"no next program is selected"*, and they are **correct as written**: no
Director program-selection decision was ever recorded for TRH in this document, which is exactly the
gap being closed here. TRH was directed phase by phase against a real customer, not chartered as a
program. Calling it one now would be reconstructing a decision nobody took — the same failure §16
forbids when it says exit criteria are *"stated before the work begins, not reconstructed after it."*
So it is recorded for what the repository can prove it is: **a delivery line that ran, and closed
twenty phases, inside an open era.**

**What TRH is.** One real organization — Turkish Rug House, a real tenant with a real YouTube
connection — carried end to end through the authorities Eras I–III built, so that each authority is
proved by a customer rather than by a fixture. It is a **delivery line**, not a product line (§5) and
not an era (§18 rule 12): it opens no new top-level structure and every capability it exercised was
placed by an existing authority.

**Terminal states, as the closure corpus actually spells them.** Twenty closure records exist. They
end at `CLOSED`, `PRODUCTION-ACCEPTED`, or both. **`COMPLETE` is not a phase state in this
repository** — its single occurrence in the corpus qualifies a *revision* in TRH-8 — and TRH-25's
closure says so explicitly rather than inventing one.

**The numbering is not contiguous, and that is recorded rather than tidied.** `TRH-15` and `TRH-22`
were **discovery only** and correctly produced no closure. `TRH-2` is a **documentation gap —
reported, not repaired**: the work happened, the record was not written. `TRH-5`, `TRH-6` and `TRH-9`
were **never opened**. Force-renumbering any of them would violate §17.

**The arc, in one line each.** Tenant admission and Genesis governance (`TRH-0`, `TRH-1`) · knowledge
foundation and first ratification (`TRH-3`, `TRH-4`) · first durable agent identity and first
operational work (`TRH-7`, `TRH-8`) · Governance reviewing one exact artifact revision (`TRH-10`) ·
surface-truth and mock-gate repairs (`TRH-11`, `TRH-12`, `TRH-13`) · the agent's mandate and the
scope of governed work (`TRH-14`, `TRH-16`, `TRH-17`) · model contract, parse provenance and durable
proposal rationale (`TRH-18`, `TRH-19`) · the first governed growth proposal, which **abstained**
(`TRH-20`) · and then the observation chain: history (`TRH-21`), standing authorization (`TRH-23`),
one manual machine read (`TRH-24`), and an automatic trigger (`TRH-25`).

#### The observation chain, and why it is the line's result

Four phases built one capability by refusing to build it early. `TRH-21` gave a provider utterance a
durable owner and could not cause a read. `TRH-23` let a human authorize a scope to recur and
exercised it zero times. `TRH-24` performed exactly one machine read under that authorization, with a
NULL human actor, and created no scheduler. `TRH-25` added the scheduler and nothing else.

**`TRH-25` is PRODUCTION-ACCEPTED.** On 2026-09-09 at 10:00:20.919Z an hourly scheduler that holds no
authority over tenant, provider, capability, subject, connection, credential or Governance asked
whether anything was due; an ephemeral machine principal performed one permitted YouTube READ; and
Provider Observation History stored the provider's report with authorization + invocation provenance
and no human actor. Across all 66 timestamped production tables exactly one row moved. Closure:
`docs/product-vision/runtime/hebun-trh25-automatic-observation-trigger-closure.md`.

The proof the line was built for is the tick that **refused**: the 09:00 scheduler run wrote nothing
because the authorization was not due until 09:03:57Z. A trigger that decided WHETHER would have
observed at 09:00.

```
UNATTENDED OBSERVATION   != UNATTENDED ACTION
SCHEDULER FREQUENCY      != GOVERNANCE CADENCE
OBSERVED                 != UNDERSTOOD
ONE CAPABILITY OBSERVED  != A PROVIDER PROGRAM
PRODUCTION-ACCEPTED      != COMPLETE (no such phase state exists here)
```

#### What TRH leaves open, deferred or unavailable

| Item | State | Measured at this baseline |
|---|---|---|
| Observation → Knowledge / Work / proposal | **NOT CONNECTED** | Three observations exist and reach no other authority. `TRH-20` proved the honest path: the agent **abstained**, because the channel reports 0 subscribers, 0 views and 0 videos. There is nothing yet to reason from — a data condition, not a missing capability. |
| Per-tenant observation stop | **DEFERRED** | The provider-read kill switch is deployment-global, exactly as §13.1 already records for the outbound switch. Pausing one tenant pauses every tenant. The per-authorization stop is Governance's: withdrawal. |
| Duplicate provider CALL under distributed concurrency | **DEFERRED — bounded** | Duplicate *recording* is structurally impossible; duplicate *calls* are possible because cron delivery is best-effort by the platform's own documentation. Cost is provider quota, not truth. |
| Observable capabilities beyond one | **UNAVAILABLE** | `OBSERVABLE_CAPABILITIES` is a closed list with a single entry: YouTube public channel read. |
| Meta / Instagram as a provider | **UNAVAILABLE** | No provider module, no catalog entry, no capability, no transport, no credential kind. The string `instagram` exists only as a content **destination** on work artifacts. See §20. |
| `TRH-2` closure record | **UNAVAILABLE** | The work happened; the closure record was never written, and a later closure reports the gap rather than repairing it. A missing record is not a missing capability — it is this line's one documentation debt. |

### 13.3 Future commercial products · **FUTURE / DEFERRED** · recorded by Director instruction, 2026-10-14

**This section opens nothing.** It records commercial product directions so they are not lost. It starts no phase, selects no milestone, changes no existing sequence, creates no product line (§5, §18 rules 2 and 12), and authorizes no code, schema, provider connection, publication or paid operation. Each item needs its own discovery, design gate and Director decision before any work begins.

**Active priority is unchanged: Hebun Enterprise AI → Heby → AI Agents.** Every item below ranks after it and may not delay it.

**Source systems were not inspected for this record.** Every "source" below is a Director-named starting point. Its code, license, security, architecture, real runtime state and provider connections are **UNVERIFIED**. No source system is assumed sale-ready, reusable or sharing code with another.

| ID | Direction | Named source | Future target |
|---|---|---|---|
| **FC-A** | **Hebun Inventory** | `inventory.woolmount.com` (built for rug inventory) | Industry-neutral, multi-tenant, mobile-ready inventory platform |
| **FC-B** | **Commerce / Mulify** | `mulify.co` (SMB website platform), `woolmount.com` (live e-commerce), `turkishrughouse.com` (more advanced, in development) | E-commerce packages for SMBs, built only after a reusability review of the existing systems |
| **FC-C** | **Hebun Social Commerce** | The morning/evening product-posting system built earlier for Turkish Rug House | A sellable content automation package for stores |
| **FC-D** | **Hebun Business Automations** | None — ideas only | Small-business automation and agent packages |
| **FC-E** | **Hebun Marketplace — commercial scope** | The existing enterprise AI Marketplace (`docs/architecture-backlog/20-marketplace.md`, `docs/product-vision/marketplace-ecosystem.md`) | The same marketplace also offering Hebun-built commercial software, automations, agent packages and digital products |
| **FC-F** | **Hebun Security Cloud** (recorded 2026-10-29) | Hebun's own security capabilities, offered per tenant | Subscription application-security product — see **§13.4**, which also records Hebun Internal Security |

**FC-A — planned capabilities.** General product and stock management · multiple warehouses · barcode / QR · stock movements · Excel / CSV import and export · iOS and Android apps · mobile stock counting · stock queries over WhatsApp and Telegram · add, remove and update items by message · voice-message inventory operations · product drafts from a photo · critical-stock notifications · AI stock analysis · demand forecasting · supply and purchasing suggestions · e-commerce stock sync · Heby integration.

**FC-B — planned capabilities.** Reusability review of the existing systems · SMB e-commerce packages · mobile-ready storefront infrastructure · product and order management · FC-A integration · AI-assisted commerce automation. The existing projects are not modified by this direction.

**FC-C — planned capabilities.** Content prepared from e-commerce products · scheduled morning and evening posts · Instagram Reels · YouTube Shorts · TikTok · AI-assisted image, video and copy preparation · content calendar · performance analysis · multi-store support · a customer-facing automation package. **The real working state and provider connections of the existing TRH system must be verified separately**; this record claims neither.

**FC-D — ideas.** WhatsApp customer-support automation · Telegram business assistant · automatic product entry into e-commerce sites · product-description preparation · order and customer-service automation · social media and digital marketing automation · security tools for small businesses · AI agent and workflow packages.

**FC-E — boundary.** Proposed address `marketplace.hebun.ai`: **not configured, not deployed**. This extends the existing marketplace's scope; it is **not a second marketplace system**, and the existing routes, sidebar entry and product vision stay as they are. **Toreun / Company 01 products are independent and are not moved into the Hebun Marketplace.**

**Productization principles — binding on every item above.**

- No existing system is assumed ready for sale. Code, license, security and architecture are reviewed first.
- Multi-tenant data isolation is mandatory.
- Mobile and web use the same stock authority.
- WhatsApp, Telegram and Heby are authorized access channels only — never authorities.
- Every stock change passes through the Inventory authority.
- An AI suggestion grants no authority to act.
- No external service is shown as usable without a real connection and permission (§18 rule 7).
- Product publication and paid operations are authorized separately.

```
RECORDED          != SELECTED
FUTURE / DEFERRED != SCHEDULED
NAMED SOURCE      != VERIFIED SOURCE
EXISTING SYSTEM   != SALE-READY PRODUCT
CHANNEL           != AUTHORITY
AI SUGGESTION     != AUTHORIZATION
```

### 13.4 Hebun Security — Internal Security and Security Cloud · **PLANNED · NOT IMPLEMENTED** · recorded by Director instruction, 2026-10-29

**This section opens nothing**, exactly as §13.3. It records two planned product areas so they are not
lost; it starts no phase, creates no product line (§5, §18 rule 12), creates no Security authority (§7,
§20.4) and authorizes no code, schema, provider connection, tenant authorization, subscription or payment.
Strategy, catalog, packages and phase detail live in **one** document:
[`product-vision/security/hebun-security-product-strategy.md`](product-vision/security/hebun-security-product-strategy.md).
This section is its roadmap pointer and does not restate it.

| Product area | What | Placement | Status |
|---|---|---|---|
| **Hebun Internal Security** | Security expertise protecting Hebun's own platform and development: application, backend/API, database, cloud, AI/agent, identity, secrets, supply chain, DevSecOps, monitoring | A capability set in a planned **Software Engineering** department (§20.4 model: department → mandate-bounded agents → capabilities); a security agent, if any, has the SECURITY-AGENT-D1 shape — configuration, not authority | Planned · not implemented |
| **Hebun Security Cloud** | The same capabilities for customers, per tenant, by monthly subscription; first paid MVP proposed: *Continuous Application Security* on a customer-authorized repository | Future commercial product (FC-F, §13.3) | Planned · not implemented · not connected · not commercially available |
| **Shared security capabilities** | One capability set, two tenant contexts — never two engines; Internal Security is the product running in Hebun's own tenant | Reuses tenant context, Governance, Agent Identity/Mandate, Work, Work Artifacts and review, model gateway + External-AI Data Use, Integrations, audit | Planned |
| **Subscription strategy** | Startup $99 · Growth $299 · Business $799 · Enterprise custom — **price hypotheses**, limited by repositories, scan frequency, AI usage, retention, integrations, support | No billing, entitlement or subscription system exists | Proposed; not offered |
| **Development phases** | SEC-FOUNDATION-1 → SEC-CLOUD-MVP-1 → SEC-CONTINUOUS-1 → SEC-AI-ENGINEER-1 → SEC-ENTERPRISE-1 (strategy §13); recommended: build FOUNDATION and CLOUD-MVP as one tenant-scoped capability | — | Each Planned · not selected |

**Governance and tenant isolation requirements (binding on every phase).** Trusted tenant identity only
from authentication. Separate findings, reports, provider permissions, authorization scope and audit
provenance per tenant, Hebun's included. A security capability reads what the tenant authorized and
prepares; it never decides, deploys or writes to a customer system. Findings need an owner that extends
existing authority (§7.3) — a Director design decision. A model's judgment is never the only control.

**Measured gaps (at `03817c82`) — each a Director decision before any phase.**

- The GitHub App deliberately requests no `contents:read` (`provider-github/contracts.ts`): no source read exists.
- External-AI Data Use has no source-code data class and no security purpose.
- No findings record or owner, no vulnerability-data source, no cloud / IdP / CI connection.
- No billing, entitlement or subscription system.
- Production Anthropic readiness is BLOCKED (GATE-D-PROVIDER-RECONCILIATION-1).

**Commercial validation gates.** Demand from named prospects · measured cost per scan and plan-month ·
tenant-isolation proof · data-use decision for source code · legal terms and DPA · one manually invoiced
pilot · only then billing. Never presented as included: 24/7 SOC, incident response, compliance
certification, guaranteed detection, autonomous remediation, unlimited usage, a production-ready Security Cloud.

**Priority unchanged.** §13.3's order (Hebun Enterprise AI → Heby → AI Agents) and every active program,
including RA-PREP-1 and the Research Agent, keep their state; selecting any SEC phase is a Director decision.

```
PRODUCT AREA      != PRODUCT LINE
SHARED CAPABILITY != SHARED TENANT DATA
SECURITY FINDING  != SECURITY AUTHORITY
PRICE HYPOTHESIS  != PRICE
PLANNED           != AVAILABLE
```

---

## 14. Major Capability Placement

### Director Intelligence → within **Hebun Intelligence** (Era II)

It does **not** get a separate top-level era, and it is **not** in the E2-1 → E2-3 sequence (§12), which is now closed and exhausted. It remains future work, and nothing selects it. **Director ruling recorded at Era II closure (§12.9): it is NOT an Era II closure blocker.** An era closes against its established outcome, not against every future program positioned beneath it — and §4's outcome reaches synthesis, while Director Intelligence introduces the later level `SYNTHESIZED EVIDENCE → ADVISORY INTELLIGENCE → DIRECTOR CALIBRATION`. Being placed under Era II is where it would land **if** activated; it is not a debt Era II owed. It may later benefit from organizational evidence, decision history, agent evidence, outcomes, Knowledge and Governance evidence — none of which activates it.

It must **not** be claimed as implemented merely because adjacent Agent Intelligence exists. A naming collision exists in repository history between Director-facing agent intelligence work and Director Intelligence as a capability; that collision is **preserved, not resolved by renaming**. Future activation begins with repository discovery.

```
DIRECTOR INTELLIGENCE != DIRECTOR AUTHORITY
DIRECTOR TWIN         != DIRECTOR
ADVICE                != APPROVAL
MODEL OUTPUT          != GOVERNANCE DECISION
```

### Self-Improving Agents → under the **Agents** product line

Truthful current state: the pre-application loop **OBSERVE → EVALUATE → PREPARE → FILE → GOVERN** is implemented and product-reachable according to released evidence (§9). Advanced application remains **deferred**.

Agent behavioral configuration is not currently a legitimate durable runtime mutation surface. **Nothing in Hebun today implies that an agent can modify itself.**

```
SELF-IMPROVING          != SELF-MODIFYING
GOVERNANCE ACCEPTANCE   != APPLICATION AUTHORIZATION
APPLIED                 != IMPROVED
```

### Security Center → a released surface under the **Enterprise Security & Trust** constraint (§7)

It is **not** a product line and does not become one by being implemented.

Truthful current product classification:

- an implemented and released **UI surface**
- a **read-only observation vocabulary and boundary** surface
- **not** a connected security-operations authority
- **not** an incident authority · **not** a policy authority · **not** an identity authority · **not** an authorization authority · **not** an execution authority

Its own released model says so: it detects, explains, investigates and prepares; a human decides; an authorized runtime executes. Every collection it can render is empty, and nothing is fabricated to fill them.

```
EMPTY HONEST SECURITY UI != SECURITY OPERATIONS
SECURITY CENTER          != INCIDENT AUTHORITY
SECURITY CENTER          != POLICY AUTHORITY
SECURITY CENTER          != IDENTITY AUTHORITY
SECURITY CENTER          != AUTHORIZATION AUTHORITY
SECURITY CENTER          != EXECUTION AUTHORITY
```

**Security Operations is not implemented.** An honest empty surface is a truthful surface, not a capability. Connecting it is future work gated by §11.1 and §12.1, and is not authorized here.

---

## 15. Authority Boundaries

| Boundary | Statement |
|---|---|
| Roadmap vs architecture | This document coordinates delivery. Architecture contracts govern technical rules. |
| Visualization vs truth | A surface that renders a fact does not own it. |
| Observation vs authorization | Seeing an act does not confer the right to perform it. |
| Acceptance vs application | A Governance decision to accept a hypothesis is not authorization to apply it. |
| Advice vs approval | Model output is never a Governance decision. |
| Presence vs authority | A route, a table, or a component is not an authority. Authority is a writer with an owner. |

**This document creates no execution authority and no authorization authority.** It authorizes no phase to begin. Each phase requires separate Director authorization.

---

## 16. Versioned Closure Model

A product version closes **only** against explicit, measurable exit criteria.

- Exit criteria are stated before the work begins, not reconstructed after it.
- "Verified" means a measurement was taken and its result recorded.
- "Released" means the implementation is committed and pushed to `main`.
- "Deployed" and "production-accepted" are separate, later, independently measured states.
- A closure record states which of those states was actually reached and which was not.

### 16.1 Closure Contract v1 — every closure record written from Phase A onward

This subsection makes the five lines above checkable. It adds no new authority and no new status
system: the states below are §16's own terms plus §9's `DESIGN ONLY`, and the evidence still lives in
the closure record under `docs/`, never in this page.

**Scope and legacy boundary.** A closure record is a file under `docs/` whose name ends in
`-closure.md`. Every closure record written before this subsection is **legacy evidence**: valid as
written, never retrofitted, never re-graded (§18 rule 3). Every new closure record carries the
contract below. The boundary is not a date or a commit: the continuity test pins the census of
legacy records (count + digest of their paths), so a new closure record without the contract — or
a deleted, renamed or moved legacy record — fails instead of passing silently. The census guards the
*set* of legacy records, not their content; appended amendments to a legacy record do not change it.

**Legacy maintenance — the only way the census changes.** Renaming, moving, deleting a legacy record,
or adopting the contract on one, is a change to historical evidence (§18 rule 3) and needs:

1. A Director approval for that specific maintenance.
2. A contract closure record for the maintenance, stating the new census verbatim as
   `Legacy census: <count> records, sha256 <digest>` and naming the approval in `Director approvals`.
3. In the same change, the test's pinned census (count, digest, and the path of that record) updated
   to those values.

The test reports the census it found when it fails, so the values are never computed by hand; and it
rejects pinned values that no contract record states (`LEGACY_CENSUS_UNRECORDED`). Copying the found
values into the test alone therefore still fails; passing requires a visible edit to a closure record,
which review can see and which must name its approval. The test proves the change is recorded, not
that it was approved.

**Reached state — the highest state the evidence supports.** A phase may close at any state. No state
implies a later one: verified is not released, released is not deployed, deployed is not
production-accepted.

| Reached state | Meaning | Minimum evidence in the record |
|---|---|---|
| `DESIGN ONLY` | Design recorded, nothing implemented (§9 term) | — |
| `IMPLEMENTED` | Change exists, not yet verified | Commit hash, `THIS COMMIT`, or `PENDING — NOT COMMITTED` |
| `VERIFIED` | §16 "Verified": a measurement was taken and recorded | + verification evidence and test environment |
| `RELEASED` | §16: committed and pushed to `main` | + commit hash (never `PENDING`) |
| `DEPLOYED` | §16: running in the named deployment | + deployment identifier |
| `PRODUCTION-ACCEPTED` | §16: accepted against production reality | + production acceptance evidence |

Scope qualifiers that historical records wrote into the state ("schema-accepted", "storage-port
level", "real external send NOT VERIFIED") belong in the evidence text. The state stays one of six.

**The contract block.** Exactly this heading, then one `- Field: value` line per field:

```
## Closure Contract (v1)

- Phase: <identifier>
- Owner: <authoritative subsystem or document that owns the change>
- Reached state: <one of the six states>
- Implementation commit: <hash(es)> | THIS COMMIT | PENDING — NOT COMMITTED | N/A — <reason, DESIGN ONLY only>
- Verification level: V0–V3 — <justification>
- Verification evidence: <commands, counts, exit codes> | N/A — <reason>
- Test environment: <where it ran> | N/A — <reason>
- Deployment evidence: <deployment id / URL> | N/A — not deployed
- Production acceptance evidence: <production measurement> | N/A — <reason>
- Deferred risks: none | <RISK-ID> (<DEFERRED|BLOCKED|CLOSED>); …
- Director approvals: <what was approved, when; never implied>
```

**Evidence rules.**

1. A value beginning `N/A`, `UNAVAILABLE`, `PENDING` or `NONE` is an absence. **An absence never
   satisfies a required field**, and it is never written as a pass.
2. The state decides what is required, in both directions: a state that needs deployment or production
   evidence must name it, and a state below `DEPLOYED` / `PRODUCTION-ACCEPTED` must write `N/A` there.
   A record cannot claim evidence its state does not reach.
3. A test PASS is verification evidence, never deployment or production evidence. Production evidence is
   a measurement of production — a deployment record, a read-back, a ledger read. A provider capability
   is claimed only with a real provider result.
4. **Commit identity — git is the authority; a record never carries its own hash.** Three commits are
   distinct: the *implementation commit* (contains the change), the *closure commit* (adds this record)
   and the *release* (the implementation reachable from `main`, §16 "Released"). `Implementation commit`
   names the first. A record written before any commit says `PENDING — NOT COMMITTED`. When the change
   and the record land in the same commit, the record says `THIS COMMIT` — the commit that adds this
   file, resolved by git (`git log --diff-filter=A --format=%H -- <record path>`), never by a hash typed
   into the file. Both are accepted only below `RELEASED`. When the phase is released, one later
   documentation change writes the real hash, raises the reached state and updates the §21 pointer.
5. The verification level and its justification are defined once, in `CLAUDE.md` (Faz Sözleşmesi).
   Closure records written before V0–V3 existed name them `L1`–`L3`; those labels are test levels, not
   the Era I milestones `L1`–`L4` of §10.

**Relationship to this roadmap.** Each contract record has exactly one row in §21, and that row's state
equals the record's. Rows change on real state transitions, not on every commit. §21 is navigation and
§21 never grants a state the record does not hold.

**Deferred risks.** A risk a phase leaves open is written in its closure record and listed in §22.
The **detail record is the authority**; §22 is a discoverability index that copies the record's
disposition and never sets one. Dispositions use §9's existing words.

| Event | Who may do it | What changes |
|---|---|---|
| Register | The phase that defers the risk | Its closure record lists `ID (DEFERRED)`; a §22 row points to that record |
| Accept as non-blocking | The Director | The approval is written in the detail record's `Director approvals` |
| Review | Every phase's Orient step | §22 rows touching the phase's area are read before planning |
| Block | The owning phase or the Director | The detail record says `BLOCKED` and names the acceptance it blocks; §22 copies it |
| Reopen | The owning phase or the Director | A new record lists the ID as `DEFERRED` or `BLOCKED`; the §22 pointer moves to it |
| Resolve | The phase that fixes it | Its closure record lists `ID (CLOSED)`; the §22 pointer moves to it |

Not every deferred risk blocks a release. Only a `BLOCKED` row does, and it names what it blocks.

**Enforcement, stated exactly.** `apps/dashboard/tests/development-continuity/closure-contract.ts`
checks this subsection against the repository: contract fields, state/evidence consistency, §21 and
§22 references, and the legacy census. It runs whenever the test runner runs, and in CI: it is a step of the required `quick` check on every
pull request to `main` (`.github/workflows/ci.yml`, ruleset `HEBUN-MAIN-QUALITY-GATE`, CI-QUALITY-GATES-1).
The Vercel build still only type-checks tests without executing them. The test
cannot judge whether evidence is *true*; it checks only that evidence is present and consistent with
the claimed state. That judgement, every commit, push and deploy, and every production acceptance
remain Director gates (`CLAUDE.md`). A record documents an approval. It never grants one.

---

## 17. Naming Hierarchy

**Every historical identifier is preserved.** `SIA-*`, `ASA-*`, `R2D`, `K4`, `G5A`, `INT-3`, `CMD-*` and every other released or historical identifier keeps its name. Historical work is **never force-renumbered**.

For *future* work, the preferred conceptual hierarchy is:

```
ERA
  → PRODUCT LINE / PROMOTED PRODUCT SURFACE
    → VERSIONED MILESTONE
      → PROGRAM
        → IMPLEMENTATION PHASE
          → SUBPHASE
            → RELEASE
```

Where useful, future roadmap milestones may carry explicit ownership identifiers — as `L1`–`L4` do in §10, and as `E2-1`–`E2-3` do in §12. An identifier is a delivery label, not an authority: `E2-1`, `E2-2` and `E2-3`, all now closed, each name **one bounded released capability**, never the whole product line or cross-cutting program it sits in. `E2-3` names one derived observation attached to one node kind — not Live Map, and not Live Map Intelligence.

---

## 18. Roadmap Change Control

1. New technical discovery may add implementation work **without** creating a new Master Era.
2. A new subsystem does **not** automatically become a product line.
3. Released historical phases are immutable historical evidence.
4. A product version closes only against explicit measurable exit criteria.
5. **Repository truth overrides roadmap assumptions.**
6. Architecture discovery precedes consequential authority creation.
7. Mock, seed, or simulated state must never be promoted to organizational truth.
8. Authority precedes automation.
9. Measurement precedes self-optimization.
10. Intelligence precedes autonomy.
11. Prefer closing coherent product milestones over opening many new programs.
12. A change to the three top-level eras, or to the major product-line model, **requires explicit Director architectural review.**

---

## 19. Relationship to Architecture Documents

`docs/architecture/` contains **737 Markdown documents** at this baseline. They are historical design authority and **are preserved unmodified**. This roadmap rewrites none of them and mass-edits no status field.

**Critical distinction.** An architecture document marked `COMPLETE`, `CLOSED`, or `PUBLISHED` may represent completed **architectural design**. Those labels MUST NOT be automatically interpreted as:

```
IMPLEMENTED · PRODUCT-REACHABLE · DEPLOYED · PRODUCTION-VERIFIED
```

A design can be complete and closed while the capability it describes has never been built. `docs/architecture/` records what was *designed*. This roadmap interprets delivery status from **released repository reality** — and where the two disagree about delivery, the repository wins.

Release and closure records for implemented work live in `docs/product-vision/runtime/`. Cross-phase engineering lessons live in `learnings.md`.

### 19.1 Program V — Enterprise Security traceability

Program V Phase 30–36 define security **semantics and constraints**. Delivery may satisfy those constraints through existing or future authorities **without phase-name coupling**.

```
NO PHASE-NAMED CODE          != NO IMPLEMENTATION
PHASE COMPLETE/PUBLISHED     != PRODUCT IMPLEMENTED
PROGRAM V                    != IMPLEMENTATION BACKLOG
```

Both directions matter. A capability may fully satisfy a Phase 30 constraint while referring to no phase identifier anywhere — and Hebun's identity, tenant-isolation, credential and execution-boundary work does exactly that. Equally, all seven phases being published closes an architectural design and builds nothing.

**No phase-by-phase mapping table is maintained here.** That would make this navigation document a second security architecture and would rot against both sides. Discovery evidence stays in discovery records and repository history; it is not a second roadmap authority.

### 19.2 Correction carried forward from HMR-0

HMR-0 claimed that Heby's Executive Overview currently presents mock organization as fact. **That claim was withdrawn after HMR-1 re-measurement** and is re-confirmed withdrawn here: the adapter gate returns `unavailable` when organizational demo data is not permitted (§9).

HMR-0's "Foundation ~70%" estimate is **not preserved**. It had no defensible denominator. It is quoted here once, in order to retire it, and no percentage is used as a status or progress claim anywhere in this document.

---

## 20. Next Milestone

**NONE SELECTED.** **Era II is CLOSED** at `6b4a72b` against the §4 outcome (§12.9), with **no active milestone** and **zero remaining required Era II milestones**. E2-4, E2-5, E2-6, E2-7 and E2-8 are all **PRODUCTION-ACCEPTED**; **no E2-9 is opened, no era is activated, and no closure schedules ASA-2.**

**An era closing selects nothing.** Era III is **NOT started** (§13) and is not opened by Era II closing, exactly as Era II was not opened by numbering. The next program or era is a **separate Director decision**, taken from measured repository and product reality.

> **SUPERSEDED AS CURRENT STATE — the rule stands, its status line does not.** The separate Director decision the sentence above requires has since been taken: **Era III is OPEN** (§13, and *"ERA III OPENED"* at the end of this section). The rule itself is unchanged and is what made that a decision rather than a consequence; only the words "Era III is NOT started" are out of date, and they are preserved unrewritten under §3 principle 8. **No milestone is selected**, then or now.

**That decision was taken, and it did not open an era.** After a Post-Era-II Strategic Product Gate measured production — 40 Heby messages and 275 grounding-evidence rows against **one** Knowledge fact, zero permits and zero execution attempts — the Director selected **Knowledge Ingestion Depth (KID)**, a finite two-milestone program (§12A). **KID-1 and KID-2 are both RELEASED, and the program's PRODUCTION ACCEPTANCE is now PASS.** Those were different states and both are now true; no KID-3 exists — waiting for a provider was a release gate, not a milestone. **What it was blocked ON changed twice**: an enablement gate found that Hebun held TWO restricted Google scopes, not one, so the Director adapted the permission model rather than pay for restricted-scope verification and an annual CASA assessment; the production admission path became Google Picker + the non-sensitive `drive.file` scope (§12B), which left acceptance blocked on configuration and one human grant. Both were then supplied, and the whole path — Picker, real Google Doc, real provider read, human admission, provenance, coverage 0/10 → 1/10, Heby answering in `/knowledge` — ran in production while Hebun held **no restricted Drive scope**. A program is not an era: Era II stays **CLOSED**, Era III stays **NOT STARTED**, and no Era II milestone is reopened.

**A release gate followed it, and it was run: Knowledge ratification is PRODUCTION-ACCEPTED.** KID
left production holding two Knowledge facts and **zero** ratified ones, while K4's ratification
runtime had been released and wired to `/knowledge` for milestones without ever being exercised —
because `GOVERNANCE_SUBJECT_TYPES` is closed at `knowledge_node` and, until KID, no such row existed.
KID created the first ratifiable subject. The Director then reviewed version 1 of the admitted
`policies` record in the released review card and ratified it. **This opened no milestone and wrote
no code** — running an existing released capability in production is a gate, the same rule KID's own
closure applied to itself.

Measured afterwards through the released seams, against a baseline captured before the click:

| | before | after |
|---|---|---|
| Knowledge facts / nodes | 2 / 2 | **2 / 2** — no duplicate, no v2, no superseding node |
| Ratified versions | 0 | **1** |
| Governance decisions | 2 | **3** — `ratify` · subject `knowledge_node` · outcome `ratified` · human actor · human authority source |
| Governance sessions | 2 | **3** |
| Audit rows | 25 | **27** — `governance.decision.recorded` and `knowledge.ratify`, both `committed`, at the identical instant |
| Declared-area coverage | 1/10 | **1/10 — unchanged** |
| Permits · execution attempts | 0 · 0 | **0 · 0** |

The decision is bound to that exact version and nothing else: the decision's subject id is the
version's row id, the version points back at that decision, the session matches, the actor is the
same human, and both timestamps are the same instant — one transaction, as K4 specifies.

**RATIFICATION DID NOT PROMOTE THE AUTHORITY FIELD, and that is the released design.** The record
still reads `provisional` / `draft` after ratification, because the writer sets exactly eight columns
— the decision, the session, the ratifying actor pair, `ratified_at`, and the `updated_*` trio — and
`knowledge_authority` is not among them. The Company Understanding tallies are therefore
**overlapping buckets, not a partition**: `policies` now reports *1 fact in force · 1 carrying a
bound Governance decision · 1 not marked authoritative*, and all three describe the same record.
A reader who takes the third line as "ratification failed" has misread it.

```
ADMITTED     != RATIFIED
PROVISIONAL  != RATIFIED
RATIFIED     != TRUE
RATIFIED     != EXTERNALLY VERIFIED
RATIFIED     != PERMANENTLY FRESH
RATIFIED     != AUTHORITATIVE (the authority field is untouched)
```

Ratification applies to **this exact version only**; a future version requires its own Governance
decision, and the card says so before the act. The gate proves the released authority can perform
the transition in production. **It creates no ratification policy, no automatic ratification, and no
permit or execution authority** — all three execution tables remain empty.

**Knowledge Governance Attention (KGA) — released, not numbered.** A bounded discovery after the
ratification gate found a blind spot: E2-4's attention observation could surface proposals, permits
and recorded acts, and could not see a Knowledge version waiting on a Governance decision. The
Director had to open `/knowledge` and look. **It is an extension of a released authority, not a new
milestone** — no E2-x number, for the reason §12B carries none: numbering is not how work is
selected here.

**The predicate is the whole design, and the obvious one is WRONG.** "Unratified" and "undecided"
are different populations, because K4 writes **nothing** to Knowledge for a REJECT — recorded in
three places, including the audit vocabulary, where `knowledge.reject` is absent since "a rejection
records a Governance decision and changes NOTHING in Knowledge". So in Knowledge's own tables a
rejected version is indistinguishable from an unseen one, and an observation built on
`ratification_decision_id is null` would tell a Director that a decision they already took is still
outstanding. That is not a smaller truth; it is a false statement about who owes an answer.

    UNDECIDED != UNRATIFIED        UNDECIDED != UNREAD        DECIDED != APPROVED

**Two owners, one subtraction, no join.** Neither side can answer alone: Knowledge cannot see a
rejection, and Governance does not know which versions exist. So each answers only about its own
tables and the composition subtracts.

| Question | Owner | Seam |
|---|---|---|
| Which versions currently exist? | Knowledge | a new uncapped repository read returning **identities and one timestamp** — no statement, label, domain or provenance |
| Which of them has Governance decided? | Governance | a new read over `decision_records`, `subject_type = 'knowledge_node'`, returning **identities only** |
| Which are still waiting, and for how long? | the E2-4 composition | subtracts one set from the other; holds no handle to either table and constructs no statement |

`ratify` and `reject` are deliberately **not** distinguished by the Governance read. Both answer
"nobody still owes an answer", and a caller that could tell them apart could rank one above the
other — a judgement no subsystem outside Governance may hold. A firewall asserts the read filters on
neither `decision_type` nor `outcome`.

**Both availabilities stay separate, and the block fails closed.** A readable Knowledge list with an
unreadable decision set would make every current version look undecided, so the block reports
unavailable and names which half failed. `UNAVAILABLE != NOTHING AWAITING REVIEW`.

**What reaches Command: a count, a duration, a basis and a route.** No statement, title, domain,
scope, node id or tenant id — E2-8's boundary holds because the observation carries no field that
could hold any of them. The sixth timestamp basis, `knowledge-node.created_at`, states exactly one
thing: this version has had no Governance decision naming it for this long. Its `doesNotMean`
explicitly rejects urgent, important, priority, overdue, late, stalled, critical, risky, SLA breach,
should-approve, should-reject, unread and unreviewed. Heby observes and routes to `/knowledge`;
**K4 and G2 remain the authorities for the act.**

**Validation.** Suite **607/607** (605 + 2 new suites), typecheck clean, lint zero errors. The
rejection case is proved against a **real** PostgreSQL database, because it is the one case a fake
would have to be told about — the seed reproduces K4's asymmetry exactly, writing a decision and no
Knowledge mark. **Two bite-proofs were watched to bite:** ignoring the decided set failed on the
ratified assertion, and narrowing the Governance read to `ratify` failed on the rejected one. Three
released E2-4 censuses were **extended, never relaxed** — the basis union 5 → 6 with the new entry
named in its closed `deepEqual`, basis usage 5 → 6, and the item count 4 → 5.

**Zero schema, zero migration, zero writer, zero new authority** — ledger unchanged at 39. No
execution or authorization path became reachable, asserted structurally and against the database.

**PRODUCTION-ACCEPTED.** Released `dce8a76`, deployed with commit binding VERIFIED and aliased to
the production domain. The Director asked Heby, in Command, what Knowledge is waiting for a
Governance decision, and Heby answered from the released grounding: one version awaiting a decision,
oldest authored 4 days 22 hours ago, basis `knowledge-node.created_at`, no ratify or reject decision,
decided in the Knowledge workspace. It stated plainly that the content, identifier and subject matter
were **not carried in grounding**, invented nothing to fill the gap, and used no urgency, priority,
overdue, risk, SLA or ranking language.

Corroborated afterwards against production through the released predicate, and against a baseline
captured before the query:

| Claim | Measured |
|---|---|
| Versions awaiting a Governance decision | **1** |
| The undecided version is included | `engineering` — human-authored, current, in force, named by no decision |
| The decided version is suppressed | `policies` — carries a decision, correctly absent |
| Elapsed basis | `knowledge-node.created_at`, and 4 days 22 hours matches the row exactly |
| Production mutation | **NONE** — facts 2, nodes 2, decisions 3, sessions 3, audit 27, permits 0, attempts 0, all unchanged |

No test record was created, and the already-ratified version was not touched.

### One product behaviour observed, recorded, and deliberately NOT solved

The first acceptance attempt asked the broader question — *what needs my decision?* — and Heby's prose
named only the action-request category, though three pending proposals made that answer correct as far
as it went. **The released runtime was measured against the production database and every hop was
right**: the Knowledge read returned, the Governance read returned, the observation reported one
version awaiting a decision, the grounding source emitted five items, and `groundingLines` carries
every item with no cap, so the fifth line reached the model verbatim. `assembleEvidence` had already
put it in the response's evidence set, unfiltered by the prose.

    DETERMINISTIC EVIDENCE COVERAGE != GUARANTEED PROSE COVERAGE

An item can be in context, in evidence, and absent from the sentence a human reads, because the prose
is a summary and the model chose one of two candidates. **This is not a KGA runtime defect and it is
not repaired here.** Whether Hebun wants a coverage guarantee over Heby's prose is a Heby-wide
question touching every workspace and every source class; forcing enumeration to fix one summary would
trade a model's judgement for a rigid output shape across the product. It is recorded so the property
is written down somewhere, and it is deferred.

```
IMPLEMENTED          = YES
DEPLOYED             = YES  (commit binding verified, aliased)
VERIFIED             = YES  (runtime measured against the production database)
PRODUCTION-ACCEPTED  = YES  (authenticated Heby answer, corroborated by rows)
```

**A Step A finding is recorded and deliberately NOT solved.** `knowledge_authority` supports
`authoritative | provisional`; **two writers exist and both hard-code `provisional`**, so nothing in
the repository can produce `authoritative`. Heby's Knowledge source computes `authoritative:` as
"every record is authoritative", which is therefore a **constant, not a measurement** — truthful, and
structurally unable to become anything else. No architecture document, roadmap entry, test or writer
defines a `provisional → authoritative` transition. Ratification is not it: K4's frozen non-effects
say it "does not grant anyone new authority", K1 records that Knowledge "cannot promote its own
authority", and `knowledge_lifecycle_status` already has a `ratified` value that K4 deliberately
refuses to write rather than "fabricating semantics the repository never defined". **The open
architecture decision is what Hebun means by authoritative Knowledge and which authority may confer
it.** It is a Director decision and nothing here presumes it.

**ESA — Production external-send arming gate · RELEASED, NOT ARMED.** A discovery pass toward Era III
found the execution chain already complete: `/send` inlet → `prepareAction` → `recordActionRequest`
→ `/approvals` → permit → R3B's transaction → a REAL Resend adapter → attempt row → audit → outcome
observation. Production holds three pending `send-external-communication` requests, one active
recipient and three active drafts. **Nothing was missing except reachability — and reachability was
refused by design.**

`provider-connectivity.ts` refuses `external-send` in a production posture, in its own words:
arming it *"sends real messages to real recipients and that reachability belongs to its own gate…
It is a DEFERRAL with a named owner, not a prohibition: production arming earns its own gate, where
the send configuration, the recipient authority and the blast radius are the subject rather than a
side effect of a connectivity change."* **That gate did not exist. This is it, and it makes those
three things the subject.**

### What it is, and what it deliberately is not

**No new state owner.** `provider_connectivity_controls` remains the one authoritative row, and the
write is `setProviderConnectivity` — the same released function, same four columns, same optimistic
predicate, same `configuration-incomplete` refusal underneath. **No new authority.** The root is
unchanged: possession of the deployment, proved by G4's signal and a pinned cluster, with
`updated_by` left NULL because a trust root causes an operation without identifying the operator.
**No new execution authority.** Arming makes sending REACHABLE and nothing else.

    ARMED != AUTHORIZED     REACHABLE != APPROVED     CONFIGURED != VERIFIED

**A separate command, not a widened one.** G4's reason for the deferral was reachability — *"a
production-reachable arming switch is one command away from armed."* Folding this into the generic
CLI would restore exactly that. `npm run platform:external-send -- arm` is production-posture-only,
demands a longer confirmation phrase than a provider key, and carries preconditions the generic path
does not have. **The generic ceremony's refusal is untouched and a test asserts it** — `external-send`
remains unreachable through `provider:connectivity` in production. Its refusal message now names
where the gate went, which weakens nothing.

**Arming refuses unless:** the posture is production; the credential, sender and subject are all
present (by NAME in the diagnostic, never by value); the recipient table is readable; and the
deployment holds at least one active recipient. **An unreadable recipient table is refused, never
read as zero** — a failed read and a deployment with nobody to send to are different facts.

**Disarming is deliberately easier than arming, and that asymmetry is the point.** It checks posture
and current state and nothing else. The writer already states the rule for its own gate — *"a kill
switch that could not be turned off under a degraded configuration would be the wrong failure
direction"* — and a gate that could arm production sending without closing it again would be a
one-way door. **Today's generic refusal blocks BOTH directions in production, so before this gate
existed there was no way to disarm production external send either.** That is now fixed.

### Blast radius, stated rather than softened

The control row is root-scoped: no `tenant_id`, one row per provider key for the whole deployment.
Arming makes outbound sending reachable **for every tenant at once**. The ceremony prints that, prints
the deployment-wide count of active recipients and how many tenants hold one, and states plainly that
per-tenant containment does not exist. **Per-tenant containment is required before multi-tenant
production execution** — recorded here, not designed here, and not needed for the current
single-tenant state.

### Validation

Suite **609/609** (607 + 2 new suites), typecheck clean, lint zero errors. The write is proved
against a real PostgreSQL database: the production root is recorded, `updated_by` stays NULL, exactly
one control row exists, and **eight watched tables are unchanged across four transitions** — requests,
permits, attempts, decisions, sessions, audit, Knowledge and recipients. **Four bite-proofs were
watched to bite**: dropping the production-posture gate, treating an unreadable recipient table as
zero, gating disarm on configuration, and skipping the confirmation check.

```
GATE RELEASED        = YES
CONFIGURED           = NO   (no Resend credential, sender or subject in production)
ARMED                = NO   (no external-send control row exists)
REQUEST APPROVED     = NO   ·  PERMIT = NONE  ·  ATTEMPT = NONE  ·  SEND = NONE
```

**Era III is still NOT STARTED.** The gate is a prerequisite, not the first governed execution.

**FIRST GOVERNED EXECUTION — PRODUCTION-ACCEPTED. Hebun has acted on the outside world, once.**
A human-proposed `send-external-communication` request was authorized in the product, a bounded
permit was issued and spent, and R3B's transaction made one real call to Resend, which accepted it.
**This does NOT start Era III** — see the determination below.

Measured afterwards through the released seams, against a baseline captured before the ceremony:

| | before | after |
|---|---|---|
| Request 1 (human-proposed) | pending | **approved**, human decider, no rejection |
| Governance decisions | 3 | **4** — `approve` · subject `heby_action_request` · outcome `action-authorized` · human actor and human authority source |
| Governance sessions | 3 | **4** |
| Permits | 0 | **1** — issued 10:11:52Z, TTL 3600s, **consumed** 10:13:36Z, never revoked |
| Execution attempts | 0 | **1** — `accepted`, adapter `resend-email-v1`, provider message id present, 320 ms |
| Audit rows | 27 | **31** — `governance.action.approved`, `…permit.issued`, `…permit.consumed`, `…execution.attempted`, all `committed` |
| Requests 2 and 3 (agent-proposed) | pending | **pending, untouched** — 0 permits, 0 attempts, 0 sends each |

**Every binding holds.** The permit names request 1 and the approval decision that authorized it; its
`bound_payload_digest` equals the request's; the attempt names that permit, carries the same
`handoff_id`, the same payload digest, and the same recipient-endpoint and draft-revision digests the
request froze. **One decision, one permit, one attempt, one accepted send — no duplicate anywhere.**

### The four semantics, each now at a different value

```
CONFIGURED  != VERIFIED    configured at the ceremony; VERIFIED only now, by a real provider call
ARMED       != AUTHORIZED  armed by possession ceremony; authorized by a Governance decision, later
AUTHORIZED  != EXECUTED    approved 10:11:52Z; executed 10:13:36Z — 104 seconds and a human click apart
ACCEPTED    != DELIVERED   Resend accepted the request. Hebun does not know it arrived.
```

**Delivery is HUMAN-OBSERVED and is not system truth.** The Director saw the message in the intended
inbox, with the configured subject and the drafted body. **Hebun holds no delivery-status seam** — no
webhook, no reconciliation, no status lookup, and `ExternalSendAdapter` has exactly one operation.
The attempt's `accepted` is the provider's acknowledgement of the request and nothing more, and the
adapter's own descriptor says so: *"Acceptance is not delivery."* The sighting is recorded here as a
human observation and is not promoted into an authoritative delivery record, because no such record
exists to promote it into.

The attempt is not in `UNRECONCILED_ATTEMPT_STATUSES` — `accepted` is a confirmed outcome, so no
human reconciliation is owed. External send remains **armed**, version 1, `production-operator-ceremony`.

### Era III determination — NOT STARTED, and this execution does not start it

**The roadmap's rule is explicit and repeated:** *"An era closing selects nothing… The next program
or era is a **separate Director decision**, taken from measured repository and product reality"*, and
Era III *"is not opened by Era II closing, exactly as Era II was not opened by numbering."* Nothing in
this document says an era is opened by a capability succeeding. **A successful first governed
execution is a fact about a capability, not a decision about an era**, and inferring one from the
other is precisely the succession this roadmap refuses everywhere else.

So: **First Governed Execution = PRODUCTION-ACCEPTED. Era III = NOT STARTED.** Activating it remains a
Director decision, recorded as such, taken from measured reality — and this record is part of that
measured reality without being that decision.

```
GATE RELEASED = YES · CONFIGURED = YES · ARMED = YES · AUTHORIZED = YES (one request)
EXECUTED = YES (once) · PROVIDER ACCEPTED = YES · DELIVERED = HUMAN-OBSERVED ONLY
ERA III = NOT STARTED · NEXT MILESTONE = NOT SELECTED
```

### ERA III OPENED — by Director decision, and it selects nothing

**This supersedes the line above as current state, and does not rewrite it.** *"First Governed
Execution = PRODUCTION-ACCEPTED. Era III = NOT STARTED"* was true when it was written, and the
reasoning that produced it — that a capability succeeding is a fact about a capability, never a
decision about an era — is the reasoning that made this a separate decision rather than a
consequence. It is preserved unrewritten under §3 principle 8, exactly as §12.3–§12.8's
"Era II remains OPEN" lines are preserved under §12.9.

**The Director has opened ERA III — HEBUN AUTONOMOUS ENTERPRISE.** Taken under §18 rule 12 as an
explicit architectural review, from measured repository and production reality. The §13 entry
constraint was checked rather than assumed: Era I is CLOSED at `047dde8`.

**It selects no milestone.** Era III's state is **OPEN** as §9 defines it — not closed, no milestone
active. **Nothing is implemented**: no schema, no migration, no writer, no route, no production row,
ledger unchanged at **39**.

**Agent Mandate Authority is the first CANDIDATE, and was gated before it could become work.** The
Director selected it subject to a mandatory read-only architecture boundary discovery **before any
implementation**, and required that the previous conclusion be proved or rejected from repository
architecture rather than inherited. That discovery is complete, read-only, and recorded at
`docs/product-vision/runtime/hebun-era3-agent-mandate-authority-boundary-discovery.md`.

**Two of its findings contradict the previous recommendation, and are recorded here because a
roadmap that only carried the agreeing half would be the succession this document refuses:**

1. **"A mandate is just a Governance subject" is REJECTED as stated.** A mandate *change* must be a
   Governance subject; a mandate is not a Governance-owned fact. Governance authority itself resolves
   from `decision_records` and nothing else (G6A), so storing mandate state there would make "what
   this agent is for" a Governance-derived fact — turning Governance into the workforce authority.
   Six released subsystems already prove the correct shape: each owns its own subject's state and
   borrows only `writeGovernanceDecisionWithin`, which accepts eight subject types today over a
   `text` subject column. The recommended owner is a **dedicated Agent Mandate Authority** owning a
   versioned, agent-bound sibling table through the composite anchor `agents_tenant_id_uq` that two
   sibling tables already use.

2. **"Establish a second real agent" is REJECTED as a production acceptance condition.**
   `createDurableAgentIdentity` counts rows under `lock table agents in share row exclusive mode`
   and refuses `agent-identity-already-exists`, with retired and soft-deleted rows counted; production
   already holds one durable identity. `resolveAgentProposer` independently refuses
   `ambiguous-durable-agent-identity` above one in service. A second agent therefore requires
   reopening a released one-way ceremony **and** designing agent selection — two authorities
   manufactured so a test could pass. The mandate is proved against Heby's existing identity, which
   is also the stronger proof: it constrains the only agent that actually proposes in production, and
   the multi-agent property is carried by schema shape rather than by inventing an agent to look at.

**What remains a Director decision:** whether Agent Mandate Authority becomes the first Era III
program. Nothing blocks it — every seam it needs is released and production-exercised — and it would
be the first Era III capability to carry a migration (**39 → 40**) and the first agent work since
AGENT-ID-0.1 to write a durable row. Every Era II milestone was zero-schema; this one is not.

### AMA-1 RELEASED — the Agent Mandate Authority exists, and it enforces nothing

**Agent Mandate Authority is the first Era III program**, selected by Director decision after the
boundary discovery it was gated on. **AMA-1 — Authority Foundation — is RELEASED.**

The discovery's recommendation was implemented as given: a **dedicated authority** owning a
versioned, agent-bound sibling table, with Governance authorizing every transition through the
transaction-joinable decision writer and owning none of the state. **Governance gained a ninth
subject type and no mandate-state writer**, and a firewall asserts no file under
`governance-decision/` can name the mandate table.

| | |
|---|---|
| Table | `agent_mandates` — one, additive. **No existing table altered**; `agents` byte-unchanged |
| Migration ledger | **39 → 40** — the first Era III schema. Production stands at 39 until its own gated ceremony |
| Enum | one value: `governance_domain` gains `agent-mandate`. The unused `agent-registration` was **refused** — registration is an agent coming into existence, which `agent-identity` owns |
| Governance subject | `agent_mandate`. **No migration** — `decision_records.subject_type` is `text` |
| Writer / read seam / audit sibling | one each. The audit sibling is the **seventh**, over the same shared `audit_log` sink |
| Human-only CHECKs across the database | **8 → 9** — `agent_mandates_human_establisher_chk` |
| Validation | **612/612**, typecheck clean, lint zero errors, **12/12 bite-proofs bite** |

**The ceiling is a TYPE, not a check.** A mandate's scope is `AgentOriginableActionKind[]` — the
released origination vocabulary itself, the same reference rather than a copy — so a superset does
not compile. The table repeats the list once in SQL, because a CHECK cannot import TypeScript, and a
test pins the two equal so the only possible drift direction is the database being **narrower**.

**One revision is EFFECTIVE, and nothing is ever updated.** Effective is `max(mandate_revision)`,
enforced by a UNIQUE ordinal rather than a partial index over an effective flag — because a partial
index would require the writer to **edit the previous row** on every change, and a historical record
a superseding write can edit was never a record. Withdrawal is an **empty scope**, not a boolean:
`NO MANDATE != EMPTY MANDATE`. The unique ordinal is also the concurrency guarantee, which is why
this writer needs no table lock where the agent identity ceremony does.

**An agent cannot establish or widen its own mandate**, for two independent reasons: there is no
agent authentication in Hebun, and the establisher column carries a CHECK admitting only `human`. A
mandate for another tenant's agent is refused by a composite foreign key, not by a predicate.

**`agents.authority_ceiling` is never named** — not in the feature, the schema, the audit sibling or
the migration. It has no writer and **does** have a reader that summarizes it into canonical actor
resolution, so filling it would publish a constraint as an authority with nothing else failing. The
boundary discovery found that hazard; a bite-proof now defends it.

**AMA-1 ENFORCES NOTHING, and the absence is measured rather than promised.** A census over all of
`src/` proves exactly three modules outside the feature can see a mandate — the schema barrel, the
audit sibling and the Governance decision writer — and none is a proposal path.
`AGENT_ORIGINABLE_ACTION_KINDS` is untouched, `/agents` is unchanged, no surface renders a mandate,
and every audit row carries `enforced: false`.

**Two real regressions were found by the suite and fixed, not worked around**: 26 absolute
migration-ledger pins, and the human-only CHECK census. Every one was **extended, never relaxed** —
loosening an enumeration to "at least N" would let a future phase delete a released constraint and
still pass. Three pins were additionally repaired to be **derived** rather than literal, because each
had already gone stale once.

**AMA-2 is proposal enforcement, and only that.** It was not opened by AMA-1 closing; it was authorized separately, and it is now **RELEASED** — see the section below.

```
ERA III = OPEN / ACTIVE · AGENT MANDATE AUTHORITY = FIRST PROGRAM
AMA-1 = RELEASED
AMA-1 != PROPOSAL-ENFORCED
AMA-1 != HEBY-GROUNDED
AMA-1 != PRODUCTION-ACCEPTED
AMA-1 RELEASED     != AMA-2 AUTHORIZED
ONE PROGRAM ACTIVE != THE ERA OUTCOME IS MEASURED
AGENT IDENTITY     != AGENT MANDATE
AGENT MANDATE      != CAPABILITY
AGENT MANDATE      != GOVERNANCE AUTHORIZATION
AGENT MANDATE      != PERMIT
AGENT MANDATE      != EXECUTION
MANDATED           != AUTHORIZED
NO MANDATE         != EMPTY MANDATE
NO MANDATE         != UNBOUNDED
UNAVAILABLE        != NO MANDATE
```

### AMA-2 RELEASED — the mandate stops being a record and becomes a constraint

**AMA-2 — Proposal Enforcement — is RELEASED.** The Agent Mandate Authority is now
**PROPOSAL-ENFORCED**. It is still **not Heby-grounded**, **not surfaced**, and **not
production-accepted**, and none of those is implied by this.

**The invariant, as the formula the code implements:**

```
proposal proceeds  REQUIRES  mandate exists AND kind ∈ mandate.proposal_scope   (necessary)
kind ∈ mandate.proposal_scope  IMPLIES  nothing                                 (never sufficient)
```

| | |
|---|---|
| Enforcement seam | ONE: `recordAgentOriginatedActionRequest`, checked **before** `insertActionRequest` |
| Schema / migration | **ZERO.** Ledger unchanged at **40**. Only AMA-1's migration ever touched mandate storage |
| Fail-closed states | THREE, and they may never collapse — see below |
| Human path | **UNCHANGED.** `recordActionRequest` reads no mandate; its body is asserted to contain no mandate symbol |
| Validation | typecheck clean, lint zero errors, **14/14 bite-proofs bite**, one full suite |

**Three states, three names, because they are three different facts about the organization.**
`agent-mandate-authority-unavailable` (Hebun could not look), `no-agent-mandate` (Hebun looked, and
nobody has bounded this agent), `action-outside-agent-mandate` (a bound exists and excludes this
kind). All three refuse and **all three write no request row**. One value would make an outage
indistinguishable from a deliberate withdrawal — the fabricated-absence defect this repository has
repaired more than once. **AMA-1 predicted two; there are three.**

**The finding this milestone rests on: the two vocabularies were never the same strings.**
`mandate.proposal_scope` holds ALIASES (`"send"`) and `prepared.actionKind` holds REGISTRY KINDS
(`"send-external-communication"`). A ceiling comparing them directly matches **nothing** and refuses
**every** agent proposal, including the ones a mandate admits — and that failure is invisible to any
test that only checks that out-of-mandate proposals are refused, because it looks perfectly
fail-closed while enforcing the wrong thing. The correspondence, previously a fact about control
flow only, is now `AGENT_ORIGINABLE_REGISTRY_KIND`: a **total** record in the vocabulary's own
module, valued by the released constant itself, with **no reverse direction** — a registry kind no
alias denotes is exactly what a ceiling must be able to refuse.

**Enforcement is at the durable write, and AMA-1's guess was corrected.** AMA-1's closure named
`buildOriginationCandidates` as a possible seam. It was rejected: candidate building shapes what a
model is offered, so a gate there is a **prompt constraint** that a proposal assembled another way
would never meet. UI, prompt, capability descriptor, seeded adapter, Governance, execution and
provider homes are each asserted **unreachable**, not merely unused.

**AMA-1's enforcement-absence census was INVERTED, not relaxed.** *"Exactly three modules, none a
proposal path"* became *"exactly four, exactly one a proposal path"*, with the seam exempted **by
name** rather than by directory — `action-authorization` also holds the decision writer, the permit
consumer and the revoker, and none of those may acquire a ceiling of its own. New assertions were
added: the seam reads the read seam module and not the feature barrel (importing the barrel would
put a Governance-bound mandate **writer** into the proposal path's import graph — G6C's defect), and
it writes no mandate state.

**Enforcement is real, and SIX released suites are the evidence.** AGENT-PROPOSAL-1, -2, -4B, SIA-1,
SIA-2 and SIA-2.6 all began failing at their central assertion the moment the gate went in, because a
durable agent that exists but has not been bounded can no longer propose. Three were found by
targeted runs and **three only by the full suite**, because they use agent origination as a fixture
for something else rather than as their subject. They now record a ceiling first, through the
released writers. Two of their consequence censuses had to become **honest rather than convenient**:
global zeros over `decision_records` and `governance_sessions` were never the claim being made —
*"nothing was decided about this act"* was — so they are now a delta across the proposal and a scope
over the action-authorization subjects, both strictly harder to satisfy than the zero they replaced.

**One released test anchor was repaired, and the assertions were not weakened.**
AGENT-PROPOSAL-1's firewall sliced the writer's signature from an `indexOf` on `export function …`;
making the function `async` turned that into `-1`, and `slice(-1)` is the file's last character, so
two assertions would have begun reporting a missing parameter that is plainly still there. A
brittle anchor that fails for the wrong reason is a guard aimed wrong.

**One guard was re-aimed for the same reason.** The directory ban was a bare `agent-mandate`
substring check, and the new refusal vocabulary legitimately contains that substring —
`no-agent-mandate` and `action-outside-agent-mandate` are the **names of two refusals**. A name is
not a read. The ban is now on the import, the table and the read symbol.

**AMA-3 is not selected and is not implied.** What remains: Heby grounding on a mandate, a surface a
human can record or revise one through, and production acceptance. Every mandate in existence was
written by a test or a script.

```
AMA-2 = RELEASED · AGENT MANDATE AUTHORITY = PROPOSAL-ENFORCED
IN MANDATE          != AUTHORIZED
NO MANDATE          != UNLIMITED MANDATE
PROPOSAL REFUSED    != GOVERNANCE REJECTION
PROPOSAL-ENFORCED   != HEBY-GROUNDED
PROPOSAL-ENFORCED   != SURFACED
PROPOSAL-ENFORCED   != PRODUCTION-ACCEPTED
ENFORCED FOR AGENTS != ENFORCED FOR HUMANS
AN ALIAS            != A REGISTRY KIND
A REFUSAL NAME      != A READ
A PROMPT GATE       != ENFORCEMENT
AMA-2 RELEASED      != AMA-3 AUTHORIZED
```

### AMA-3 RELEASED — a human can reach the mandate, and Heby can say what it is for

**AMA-3 — Product Surface and Heby Grounding — is RELEASED.** Agent Mandate Authority is now
**HUMAN-PRODUCT-REACHABLE** and **HEBY-GROUNDED**. It is still **NOT production-accepted**, and
nothing here establishes that.

**What it closed.** AMA-1 built the authority; AMA-2 made it refuse real proposals. Between them the
authority was **live and unreachable** — every mandate in existence had been written by a test or a
script, and no human product workflow existed to establish one.

| | |
|---|---|
| Product surface | `/agents`, directly below the identity ceremony and above everything derived |
| Human workflow | one thin server action → the ONE released writer; no INSERT, no table import, no gate |
| Client may send | exactly five values: agent, purpose, scope, justification, observed revision |
| Heby | new source class **`agent-mandate`** — the 17th, Command only, `authoritative: true` |
| Schema / migration | **ZERO.** Ledger unchanged at **40** |

**The class was NOT folded into `agents`, for a mechanical reason.** `agents` (E2-5) is DERIVED —
`authoritative: false` — because it carries recomputed counts, and `SourceResolution.authoritative`
is ONE boolean per class, so in that file's own words *"a class cannot assert one standing and cite
under another"*. A mandate is a durable row a human wrote under a bound Governance decision. Filing
it under a derived class would give the one thing on that surface a human actually **decided** the
standing of a recomputed number. `workforce` did not gain it either: `RUNTIME AGENT != WORKFORCE
IDENTITY`.

**Six truth classes are kept apart on the surface**, and the two that must never merge are two
different rendered states: a **measured absence** (*"an agent with no mandate may propose
NOTHING"*) and an **unreachable authority** (*"UNAVAILABLE is not NO MANDATE"*) — and the
unavailable state offers **no form**, because a ceiling nobody could read cannot be responsibly
revised.

**Heby gained a READ and only a read.** The projection lives inside the mandate authority, holds no
insert, update, delete or transaction, and imports the read seam module rather than the barrel that
re-exports the writer. Every item carries the denial with it, so `IN MANDATE != AUTHORIZED` travels
with the record rather than depending on a prompt.

**The seeded catalog was MEASURED AND NOT PROMOTED.** It was already honestly labelled by UI Phase
25B and AGENT-ID-0.1 — provenance-badged, rendered last, named as an in-memory simulation in the
page header. So AMA-3 pinned that with a firewall (render order, the seeded modules' inability to
reach a mandate, the mandate surface being typed on the durable identity record) and **changed
nothing**. Not every phase that touches a surface owes it a correction.

**The census was inverted a SECOND time and relaxed neither time.** Three modules at AMA-1, four at
AMA-2, **eight** at AMA-3 — each named. The enforcement claim did not move: AMA-2's firewall proves
separately that exactly one module reads a mandate to CONSTRAIN an act, and each of the four new
readers is asserted unable to reach the proposal writer, the request table or the ceiling gate.
Two directory-wide bans became **name-scoped exemptions**, because exempting the directories would
have let any page in the product — or any file in Heby's answer path — acquire a ceiling of its own.

**Verified on the running product**, signed in against a local control plane with a real durable
agent and two real revisions: identity → mandate → derived → seeded, `AUTHORITATIVE · REVISION 2`,
`MAY PROPOSE: SEND`, history and Governance binding both collapsed, and the caveat that a proposal
inside the ceiling *"is not approved, not permitted and not executed by being inside it"*.

```
AMA-3 = RELEASED
AGENT MANDATE AUTHORITY: durable YES · Governance-bound YES · proposal-enforced YES
                         human-product-reachable YES · Heby-grounded YES
                         production-accepted NO
RENDERING A CEILING  != ENFORCING ONE
GROUNDING ON ONE     != ENFORCING ONE
RECORDED MANDATE     != DERIVED OBSERVATION
SEEDED               != DURABLE
NO MANDATE           != EMPTY MANDATE
LOCAL EVIDENCE       != PRODUCTION ACCEPTANCE
AMA-3 RELEASED       != AMA-4 AUTHORIZED
```

```
NEXT MILESTONE = NOT YET SELECTED
```

Era I is **CLOSED** at `047dde8` (§11.3). **Era II is CLOSED** at `6b4a72b` (§12.9) — and it did not close because nine milestones closed beneath it; it closed because the §4 outcome was **measured** satisfied, clause by clause, which is the only thing that ever closes an era here. *(The per-milestone closure records in §12.3–§12.8 each say "Era II remains OPEN". Every one was true when written and is preserved unrewritten under §3 principle 8; §12.9 supersedes them as current state.)* The bounded order E2-1 → E2-2 → E2-3 was exhausted; LMX-1 followed E2-3 as a **product-experience** milestone by Director decision, and **E2-4 followed it as an Era II milestone by Director decision after a read-only discovery pass** — which is exactly how the next one must also be chosen, from measured repository and product reality, never from numbering.

**E2-1 is CLOSED.** Released and pushed at `dfa76248c38bad2c994e1494ac41896296b09067`, **not deployed**. Heby grounds on the Organization Authority as one ordinary evidence source; it does not consume Live Map, internal organization structure remains unavailable, no agent fact is admitted, and no new authority was created. **E2-1 closed is not Heby Intelligence complete.**

**E2-2 is CLOSED.** Released and pushed at `7b30893b5231e8a891602964c67842bccf042c87`, **not deployed**, and every closure claim was re-measured from the repository before this status was recorded (§12). The Security Center holds exactly one connected source class — `audit` — read tenant-scoped and bounded through a projection it does not own, and reported as **derived** over authoritative records. It gained no finding authority, no incident authority, no policy authority, no trust authority, no score, and no write, authorization or execution authority. **E2-2 closed is not Security complete, and not a Security Command Center.**

**E2-3 is CLOSED and PRODUCTION-ACCEPTED.** Released and pushed at `00eda193948c6f86b422e84d198ef03363adf761`, learnings at `2aff2376ee72a6229c6a4ab5af15673e04a6408a`, **deployed and production-accepted** (§12.3) — server-side and authenticated UI acceptance both PASS, after a production migration repair 37 → 39. Existing authoritative Live Map agent nodes are enriched with a derived cumulative Agent Outcome observation through an id-keyed read-only projection owned by the outcome authority. It created **no node type, no edge type, no writer, no schema, no migration and no authority**; `LiveMapTruth` is unwidened, the ledger is unchanged at 39, and the enriched import closure contains no durable writer at any depth. **E2-3 closed is not Live Map complete, and not Live Map Intelligence complete.**

**LMX-1 is CLOSED and PRODUCTION-ACCEPTED.** Released and pushed at `8fb299e1aaac36d5f1db295d05877395de91b1e2`, learnings at `1b9f88a007ee40fda2c4cc239b87554f67e2f680`, **deployed and production-accepted** (§12.3).

**E2-4 is CLOSED and PRODUCTION-ACCEPTED.** Organizational Attention Observation — released and pushed, **deployed with commit-binding VERIFIED, and production-accepted** (§12.4) — server-side and authenticated UI acceptance both PASS, with no production defect found and no source, schema, migration or production row changed to obtain it. Hebun now reads the timestamps its authorities were already writing: how long a proposal has awaited a decision, how long the oldest has waited, how long something approved has gone without an attempt, how long an unspent authorization has left, and how long since the last recorded governed act. It created **no schema, no migration, no writer, no node type, no edge type and no authority**; the ledger is unchanged at 39. **It is not a policy authority: AGE != IMPORTANCE, WAITING != LATE, NO THRESHOLD IS A POLICY.** Deciding what a duration means would need its own discovery and its own authorization. `/live-map` is now an organization-centred visual map whose agents open into an inspector separating authoritative identity from derived cumulative outcome, and the authenticated landing carries a Live Map Live / Security Live awareness band built from released seams. It created **no node type, no edge type, no writer, no schema, no migration and no authority**, and it added an executable guard that the authenticated dashboard cannot regress into reusable static HTML. **It is a product-experience milestone, not E2-4** — see §12.

**E2-5 is CLOSED and PRODUCTION-ACCEPTED.** Heby Agent Grounding — released and pushed at `a9815fb`, its production validator defect fixed at `33cd99f`, **deployed with commit-binding VERIFIED and production-accepted** (§12.5) — server-side and authenticated Heby acceptance both PASS. Heby can now answer which durable agents this organization established and what became of what each proposed, grounded in E2-3's production-accepted outcome observation under a source class of its own — including about itself, since Tenant Zero's one durable agent is Heby. It created **no schema, no migration, no writer, no agent authority, no lifecycle act, no node type and no edge type**; the ledger is unchanged at 39. **It is not a mandate authority: OUTCOME != MANDATE, APPROVED != EXECUTED, RUNTIME AGENT != WORKFORCE IDENTITY.** What an agent is FOR still has no owner, and `workforce` deliberately did not gain the class.

**E2-6 is CLOSED and PRODUCTION-ACCEPTED.** Heby Recorded Act Grounding — released and pushed at `f0afc2d`, its production truth-semantics defect fixed at `46d9caf`, **deployed with commit-binding VERIFIED and production-accepted** (§12.6) — server-side and authenticated Heby acceptance both PASS. Heby can now answer what this organization has recently done, from the acts Hebun's own writers durably recorded, instead of only how many there were. It created **no schema, no migration, no writer, no authority, no node type and no edge type**; the ledger is unchanged at 39. **It is not a history authority: RECORDED ACT != ALL ORGANIZATIONAL ACTIVITY, RECENT != IMPORTANT, CHANGE != CAUSATION.** Hebun records some acts and not others, and the class states the total behind its bounded page every time it answers.

**E2-7 is CLOSED and PRODUCTION-ACCEPTED.** Heby Windowed Recorded-Act Intelligence — released and pushed at `c275d12`, **deployed with commit-binding VERIFIED and production-accepted** (§12.7) — server-side, Heby grounding and authenticated Heby acceptance all PASS, with no production defect found. Heby can now count how many acts Hebun recorded inside an explicit half-open period and report two adjacent equal-length periods side by side, instead of only a bounded recent page. It created **no schema, no migration, no writer and no authority**; the ledger is unchanged at 39. **It is not a trend authority: TIME WINDOW != TREND, MORE != BETTER, LESS != WORSE, CHANGE != CAUSATION.** It computes no delta, direction, rate or projection, and Hebun still holds **no definition of "recent"** — every window is reported with its exact instants.

**E2-8 is CLOSED and PRODUCTION-ACCEPTED.** Heby Knowledge Coverage Grounding — released and pushed at `08bd22a`, **deployed with commit-binding VERIFIED and production-accepted** (§12.8) — Knowledge authority, Heby grounding and authenticated Heby acceptance all PASS, with no production defect found; the first human attempt was a truth-safe refusal caused by asking from `/heby`, which resolves to Command by design, and Command was deliberately not widened. Heby can now answer which declared knowledge areas this organization holds facts in force in, and — the part retrieval structurally could never reach — which declared areas it holds nothing in. It created **no schema, no migration, no writer and no authority**; the ledger is unchanged at 39. **It is not a knowledge quality authority: A RETRIEVAL RESULT != AN INVENTORY, COVERAGE != CORRECTNESS, COVERAGE != RATIFICATION, MISSING != THE ORGANIZATION LACKS IT.** It computes no score, percentage, confidence, readiness or priority, and it reaches the Knowledge workspace ONLY — Command gains no knowledge inventory.

**No next milestone is selected.** Organization Structure Authority stays unavailable, the generic Agent Registry stays rejected, **ASA-2 stays blocked** — unchanged by E2-8, which reads Knowledge rather than agent evidence and adds no time window at all, and re-measured at E2-7: still no time-window predicate exists in `agent-outcome-observation/`, `agent-evaluation/` or `agent-improvement-hypothesis/`. E2-7 built the repository's first windowed read, but over `audit_log` in the recorded-act authority, **not** over agent evidence, so ASA-2's prerequisite is untouched and unauthorized — Director Intelligence stays outside the sequence, and the Knowledge, Security and Integration Live Map layers stay deferred — none of them is opened by E2-3 or E2-4 closing. Selecting what follows requires reading the repository again, not continuing a number.

Nothing in Era II is authorized by this document. In particular, a candidate being technically safe to build is not a reason for it to be next, and a closed milestone authorizes nothing that follows it.

```
ERA I CLOSED     != PRODUCT FINISHED
ERA II CLOSED    != ALL ERA II WORK AUTHORIZED
E2-2 CLOSED      != SECURITY COMPLETE
E2-3 CLOSED      != LIVE MAP COMPLETE
LMX-1 CLOSED     != LIVE MAP COMPLETE
DEPLOYED         != PRODUCTION-ACCEPTED
PRODUCTION-ACCEPTED != LIVE MAP COMPLETE
MIGRATION APPLIED   != APPLICATION ACCEPTED
SERVER-SIDE PASS    != UI ACCEPTED
AGE                 != IMPORTANCE
WAITING             != LATE
NO THRESHOLD IS A POLICY
ELAPSED TIME        != A WINDOW
E2-4 CLOSED         != ASA-2 UNBLOCKED
E2-4 PRODUCTION-ACCEPTED != NEXT MILESTONE SELECTED
COMMIT-BINDING VERIFIED  != COMMIT-BINDING INFERRED
E2-5 PRODUCTION-ACCEPTED != HEBY INTELLIGENCE COMPLETE
E2-6 PRODUCTION-ACCEPTED != ORGANIZATIONAL HISTORY AUTHORITY
E2-7 PRODUCTION-ACCEPTED != TREND AUTHORITY
E2-8 PRODUCTION-ACCEPTED != KNOWLEDGE QUALITY AUTHORITY
WORKSPACE AVAILABILITY   != GLOBAL HEBY AVAILABILITY
A TRUTHFUL REFUSAL       != A DEFECT
MISSING EVIDENCE         != ORGANIZATIONAL IGNORANCE
UNAVAILABLE              != MISSING
A RETRIEVAL RESULT  != AN INVENTORY
COVERAGE            != CORRECTNESS
COVERAGE            != RATIFICATION
MISSING             != THE ORGANIZATION LACKS IT
TIME WINDOW         != TREND
MORE                != BETTER
LESS                != WORSE
A STATED BOUNDARY   != A DEFINITION OF RECENT
RETRIEVAL COVERAGE  != REAL-WORLD COVERAGE
COMPLETE RETRIEVAL  != COMPLETE HISTORY
DERIVED             != AUTHORITATIVE
A COUNT OF ACTS     != A HISTORY OF ACTS
CONSTITUTION        != HISTORY
RECORDED ACT        != ALL ORGANIZATIONAL ACTIVITY
CHANGE              != CAUSATION
UNAVAILABLE CONTENT != PERMISSION TO DESCRIBE IT
OUTCOME             != SUBJECT
OBSERVATION         != ACTION CLAIM
RUNTIME AGENT       != WORKFORCE IDENTITY
OUTCOME             != MANDATE
NEW SOURCE CLASS    != NEW AUTHORITY
SIX CLOSED          != ERA II CLOSED
FOUR CLOSED      != ERA II CLOSED
NUMBERING        != A MILESTONE
LIVE MAP         != TRUTH AUTHORITY
TRUTH BEFORE GRAPH COMPLETENESS
RELEASED         != DEPLOYED
ROADMAP          != ARCHITECTURE AUTHORITY
DISCOVERY RESULT != REPOSITORY TRUTH
```

---

### 20.1 Current frontier — reconciled at `098d49e`

**Everything above this line was written before the TRH delivery line existed in this page.** None of
it is rewritten; §18 rule 3 forbids that and §3 principle 8 explains why. This subsection states
where the work stands **now**, and nothing else.

**Era III is OPEN.** One **program** has closed inside it — **Agent Mandate Authority** (§13). Beside
it, and never chartered as a program, the **TRH delivery line** (§13.2) ran twenty phases against a
real customer and its last phase `TRH-25` is PRODUCTION-ACCEPTED. **No program is active. No successor
is selected**, and none is implied by TRH-25 closing — the rule this document has applied since §12.9
is unchanged: *the next program is a separate Director decision, taken from measured repository and
product reality, never from numbering.*

**What Hebun can now do that it could not at the previous baseline:** observe an authorized provider
scope **unattended**, on a Governance-bounded cadence, with an operator stop, truthful machine
provenance and no human session. That is the frontier. It is an **observation** capability and confers
no authority to act on what it observes.

#### Candidates measured, and not privileged

| Candidate | State | Why |
|---|---|---|
| **Meta / Instagram provider** | **PLANNED** — recorded direction, no discovery run, authorized for nothing (§9 vocabulary) | The commercially strongest direction: Turkish Rug House's YouTube channel reports 0/0/0, so the observation chain currently observes an empty room, and the organization's real audience is elsewhere. But **nothing exists**: no provider module, catalog entry, capability, transport or credential kind. Under §18 rule 6 — *architecture discovery precedes consequential authority creation* — this must run **discovery first**, as a separate phase. It is not authorized by appearing here. |
| **Observation → proposal / Knowledge / Work** | **NOT CONNECTED — data-blocked, not capability-blocked** | `TRH-20` already proved the honest path end to end and the agent **abstained**, correctly, because there was nothing to reason from. Building more of this against 0/0/0 would produce a mechanism nobody can evaluate. It is waiting on observable reality, not on code. |
| **Per-tenant provider-read stop** | **DEFERRED** | Recorded in §13.2 and consistent with §13.1's existing entry for the outbound switch. Real, bounded, and not blocking anything measured today. |

**Recommended reading of the above, offered as navigation and not as a decision:** discovery on
Meta/Instagram, because it is the only candidate whose prerequisite is *information* rather than more
code, and because the observation capability Hebun just proved is currently pointed at an empty
channel. **Selecting it remains a Director decision** and this page does not take one.

```
RECORDED DIRECTION   != SELECTED PROGRAM
SELECTED PROGRAM     != AUTHORIZED IMPLEMENTATION
DISCOVERY            != IMPLEMENTATION
STRONGEST CANDIDATE  != DECISION TAKEN
ROADMAP RECONCILED   != HISTORY REWRITTEN
```

#### What this reconciliation did and did not do

It moved **navigation** back into line with the repository: a current baseline in §9, the TRH line in
§13.2, and this frontier. It rewrote no released history, re-measured no Era I or Era II row, changed
no era or product-line model (§18 rule 12), and took no program decision. The authority for what each
TRH phase measured stays where it has always been — in `docs/product-vision/runtime/`, one closure
record per phase. This page points at them; it does not absorb them.

---

### 20.2 Social Intelligence — recorded direction, reconciled at `f735450`

**§20.1 is not rewritten.** It was accurate at `098d49e` and §18 rule 3 makes it immutable evidence.
This subsection records what changed since, and one Director-selected direction.

**§20.1's Instagram row is now historical.** It read *"**UNAVAILABLE** — no provider module, no
catalog entry, no capability, no transport, no credential kind."* Every clause of that has since been
answered: the Instagram provider shipped, OAuth credential admission shipped, two observable
capabilities were added (`instagram.account.public.read`, `instagram.media.public.read`), Governance
authorized both to recur, and a production surface renders the stored evidence.
`OBSERVABLE_CAPABILITIES` is no longer a single-entry list — §13.2's row saying it is describes the
baseline it was written at.

#### Measured evidence at this baseline

| Provider · capability | Stored observations | Span | Standing authorization |
|---|---|---|---|
| `youtube.channel.public.read` | **4** | 2026-09-07 → 2026-09-10 | active, rev 1, 1440 min |
| `instagram.account.public.read` | **1** | 2026-09-10T08:00:18.986Z | active, rev 1, 1440 min |
| `instagram.media.public.read` | **1** | 2026-09-10T14:00:19.320Z | active, rev 1, 1440 min |

**The frontier has moved from *can Hebun observe* to *can Hebun make sense of what it observed*.**
Three scopes are observed unattended on a Governance-bounded cadence. Exactly one product surface
consumes any of it, and no surface composes across providers.

#### The direction, and the single decision it requires

**SOCIAL INTELLIGENCE** — one workspace answering *what is happening across the social channels this
organization has connected*, kept separate from Integrations, which answers *what is connected*.
Full specification: `docs/product-vision/ui/hebun-social-intelligence-specification.md`.

The navigation decision is the consequential part, and it is **not** a free addition. The live shell
is `workspace-nav.ts` — seven workspaces, with `WORKSPACES.length === 7` asserted in six released
test files and *"the top level does not grow"* stated as principle 2 of the Navigation Architecture.
Intelligence's Level 2 is locked at six surfaces by `tests/intelligence-l2/navigation.ts` and by an
exact label list in `tests/phase-20d/closure.ts`.

**Recommended: Social Intelligence enters as a seventh Intelligence Level-2 surface at
`/intelligence/social`; per-platform drill-down stays at Level 3 and never enters navigation.** An
eighth workspace is rejected — §18 rule 12 reserves changes to the product-line model for explicit
Director architectural review, and principle 2 exists to stop normal product growth from widening
the top level. Platform is rejected — it owns connection, not analysis, and is director/admin-only.

Per-platform navigation entries are forbidden for a reason this repository already paid for: the
deleted Gmail/GitHub/Supabase/Vercel entries claimed connections that did not exist, and the `status`
badge variant was removed so a false badge is unrepresentable. Navigation is build-time and shared
across tenants; connection truth is per-tenant and per-request.

#### The measured inversion

The assumption entering this phase was that Instagram leads. **It does not.** YouTube holds four
observations and is the only platform with comparable history today; Instagram holds one and its
delta phase is data-blocked. Instagram has the richer content evidence; YouTube has the only time
series. `YT-SOC1` is therefore the only analytics phase that is not data-blocked — and the honest
YouTube chart is a flat line at zero, because the channel genuinely reports 0/0/0 with
`hiddenSubscriberCount: false`.

**SUPERSEDED 2026-09-11 at `fcd5f6495ac9de23db49c906fb049da5caa1daf1`.** The finding above was true
when recorded and is now spent: the flat-zero chart was built and accepted in production, and
Instagram's second observation arrived at `2026-09-11T10:00:20.258Z`, so `IG-AN2` is no longer
data-blocked. The reconciled per-phase state lives in the Social Intelligence specification §11 and
is not restated here.

#### Sequence, by dependency

`SOC-0` **APPROVED** `6c4e1ef` · `IG-AN1` **RELEASED** `f735450` · `YT-SOC1` **RELEASED** `ad81811` ·
`YT-SOC2` **RELEASED** `a373639` (channel measurement COMPARISON — not the recent-content consumer
this line once named) · `SOC-UI1` **RELEASED + PRODUCTION-ACCEPTED** `ddf7803` · `IG-AN2`
**RELEASED + PRODUCTION-ACCEPTED** `fcd5f64` · `SOC-ACT1` **RELEASED + PRODUCTION-ACCEPTED** `fe395086` (governed pending work request from a stored observation) · `SOC-UI2` **satisfied by SOC-UI1** · `SOC-UI3`
**partially satisfied** (recent content delivered for Instagram and YouTube; "performance" has
no authority) · `YT-SOC3` **RELEASED + PRODUCTION-EMPTY-STATE-ACCEPTED** `81a5fcba` (YouTube recent-content consumer; populated state outstanding) · `IG-AN3` **RELEASED +
PRODUCTION-ACCEPTED** `b7e1c09` (per-post measurement evolution; the second media observation
arrived unattended at `2026-09-11T14:00:21.998Z`) · `SOC-PROVIDERS` · `SOC-HEBY`.

Measured, not carried forward. `YT-SOC2` keeps its released name under §17; the YouTube
recent-content consumer it was once expected to be is now tracked separately as `YT-SOC3`.

LinkedIn, TikTok, Facebook and X have no provider module, catalog entry, capability, transport or
credential kind. They appear on no surface, in no state, until they exist.

```
RECORDED DIRECTION    != SELECTED PROGRAM
LOCKED IA             != IMMOVABLE IA (it moves by decision, not by addition)
OBSERVED              != UNDERSTOOD
PROVIDER COUNT        != ANALYTICS
CONNECTION SURFACE    != ANALYSIS SURFACE
MORE HISTORY          != MORE INTERESTING HISTORY (YouTube's four points are all zero)
```

**This section takes no program decision and authorizes no implementation.** It records a direction,
a measured baseline, and one navigation recommendation, since approved as `SOC-0` (`6c4e1ef`).

---

### GOVERNED INTERNAL ACTION is a PROGRAM now, and the roadmap had not noticed

**This section repairs a continuity gap, and says so plainly.** Three capabilities were released and
production-verified while this document's last edit stood at `8ba77b1` (IG-AN3). None of them appears
anywhere above. A roadmap that records only the work it happened to be present for is not a
navigation authority, so they are recorded here as measured facts rather than folded silently into a
future plan.

| | commit | state |
|---|---|---|
| **GIA-1** `record-work` | release `93c6384` · closure `a596ab2` | **RELEASED · PRODUCTION-ACCEPTED** |
| **GIA-2** `place-human-in-department` | `2de878c1` | **RELEASED · PRODUCTION-AVAILABLE · NOT PRODUCTION-EXECUTED** |
| **Command Landing** | `ef5f8f9e` | **RELEASED · PRODUCTION-VERIFIED · NO PRODUCTION MUTATION** |

**GIA-2's production state is deliberately incomplete and must not be read as a gap.** The capability
is deployed and wired; it has never run in production because no legitimate placement occasion
exists, and no department, member or permit was manufactured to produce one. **AVAILABLE != EXECUTED**
remains the honest line, and the acceptance stays deferred until the organization actually needs a
human placed.

What GIA-2 proved that GIA-1 could not is that the governed internal-act seam is a **reusable
pattern** rather than a `record-work` special case. GIA-1's own contract had called `record-work`
"the second, AND LAST, executable kind"; that sentence was accurate when written and is now false,
and it was changed because a second domain earned it.

### HEBY CONTROLLED AUTONOMY — DISCOVERED · NOT SELECTED · NOT IMPLEMENTED

**No program is selected here and no implementation is authorized.** This records the outcome of a
read-only architecture discovery, in the state §9's vocabulary allows for work that has been designed
and not begun. Stated without room to misread: **NOT IMPLEMENTED · NOT DEPLOYED · NOT
PRODUCTION-EXECUTED**, and no schema, migration, principal, switch or runtime line was written for
it. Selecting it remains a separate Director decision under §18 rule 12's spirit, taken
from measured reality — and this record is part of that reality without being that decision.

**It has no existing phase identity.** The backlog's *Autonomous Enterprise Evolution* initiative is
a Future Investigation into **composition** — how humans, agents and twins compose without one of
them quietly becoming an authority — and it deliberately owns none of the parts. This work is a
different question and must not be filed under it. No phase number is assigned here.

**The objective, stated as narrowly as the architecture permits.** Not "let Heby act". The measured
gap is **machine-triggered use of existing authorized execution** — and the distinction is the whole
design, because the repository already has execution authority and does not need a second one.

Measured from code, the chain is whole and only one link is human by construction:

| link | owner | machine-reachable today |
|---|---|---|
| **A · proposal** | `heby-action-inlet` + `AgentProposer` (`agent-proposer.server.ts`) | **YES** — `proposed_by_actor_type` carries no `human` CHECK, on purpose, and TRH Heby has filed a real proposal |
| **B · authorization** | Governance · `decide-action-request.server.ts` | **NO, AND NEVER** — enforced in the DATABASE by `heby_action_requests_human_approver_chk` and `action_permits_human_authorizer_chk` |
| **C · execution trigger** | server actions under `/approvals` | **NO** — this is the gap |
| **D · internal mutation** | `governed-internal-action/*` → the owning domain authority | **NO** — entry points take the branded human `TenantContext` |
| **E · provider effect** | `action-execution` → `action-execution-live` (Resend) | **NO** — same, plus an armed kill switch |
| **F · result** | `audit_log`; `action_execution_attempts` for external only | reads exist |

**"Heby cannot execute" is the wrong sentence.** What blocks it is a TYPE, and that type is a
deliberate released control: PRINCIPAL-FW-1 made `TenantContext` nominally human so a future machine
principal would be structurally unable to reach the 87 call sites that stamp `actor_type = 'human'`.
`consumeActionPermit`, `executeRecordWork`, `executePlaceHuman` and `executeAuthorizedAction` all take
that branded type, and there is exactly ONE mint site for it: the human session runtime.

**The machine principal already exists and is the right shape.** TRH-22/23/24's ephemeral
`observation-principal.server.ts` is not a `TenantContext` and not a subtype of one, carries no
credential, is minted per invocation from an ACTIVE authorization row, and — the load-bearing
property — **takes no tenant parameter**. Its own design note already answers the question this work
asks: *"how does a future trigger obtain trusted tenant identity"* — it does not supply one; it names
an authorization, and the tenant is a property of that row. Today it may participate in exactly one
released path, a provider READ. Nothing about mutation is in scope for it yet.

**The autonomy ladder, and which rung is next.** These are RUNGS, deliberately not "L" numbers:
**`L1`–`L4` already name the Era I milestones in §10** — Truth Foundation, Heby Core, Organization
Authority, Live Map — and reusing those labels for autonomy levels inside the same document would
make "L1" ambiguous in a navigation authority. The rungs are described here, not adopted as
vocabulary, and nothing below is a committed name:

- **RUNG 0 — Heby proposes · human authorizes · human triggers.** The released state. Verified.
- **RUNG 1 — Heby proposes · human/Governance authorizes · a machine may trigger THAT EXACT PERMIT.**
  The recommended next rung. Governance keeps authorization; single-spend keeps scope; nothing
  standing is granted.
- **RUNG 1.5 — automatic delivery of THAT EXACT PERMIT.** Same authorization semantics as RUNG 1;
  the only addition is that a scheduled trigger, rather than a human click, decides *when* the
  already-authorized permit is handed over. Nothing standing is granted. **RELEASED · DEPLOYED ·
  PRODUCTION-ACCEPTED** (TRH, 2026-09-14) — see the LABEL RECONCILIATION note directly below.

  *This entry is a disambiguating label introduced by the Delivery Legibility phase to separate two
  capabilities that had been sharing the name "RUNG 2". It was not established by an earlier
  authority, and it renames no released phase.*
- **RUNG 2 — narrow standing authorization; a machine may act inside the envelope.**
  **IMPLEMENTED · MIGRATION APPLIED TO PRODUCTION — code NOT YET RELEASED.** Migration 55
  (`20260915100638_rung2_standing_mutation_authorization`) was applied to production on
  2026-09-15; the production ledger is 55 and the table exists and is EMPTY. No standing
  authorization has been created, the root `machine-internal-execution` control remains DISARMED,
  and no act has ever been issued under an envelope.

  A human authorizes a bounded *envelope* — one named agent, `record-work` only, a window, a
  maximum number of acts, a minimum interval — and that agent's own EVIDENCED proposals may then be
  turned into ordinary single-use permits without a human deciding each one. What it is NOT: a
  reusable permit, agent self-authorization, Governance delegation, or a widening of the frozen
  action set. Scope beyond `record-work` costs a reviewed migration; the kind is a database CHECK.

  > **THE TWO INVARIANTS THAT MOVED, AND EXACTLY HOW FAR.**
  >
  > `action_permits_decision_uq` and `heby_action_requests_approval_decision_uq` each said "one
  > Governance decision backs at most one permit / approval". Both are now **PARTIAL**, excluding
  > only rows carrying a `standing_authorization_id`. **Every permit and request a human actually
  > decided — which is every one that has ever existed — keeps the original invariant unchanged.**
  > A standing envelope is precisely the decision that one decision may back several acts, and this
  > is where the repository says so.
  >
  > The alternatives were considered and refused by name: minting a per-act Governance decision with
  > `actor_type = 'agent'` hands Governance to a machine; minting one with `actor_type = 'human'`
  > records a deliberation that never happened. **The issuing seam therefore writes NO decision.**
  > The bound did not disappear — it moved to the envelope's window, quota, cadence, agent and kind,
  > enforced under a row lock, and proved against a real PostgreSQL.
  >
  > `action_permits_human_authorizer_chk` is UNTOUCHED. Every permit still names an accountable
  > human: the person who signed the envelope, which is the truth about who authorized the act.
- **RUNG 3 — policy-bounded operational autonomy.** Not designed.

> **LABEL RECONCILIATION — THE RUNG 2 COLLISION, NAMED RATHER THAN REWRITTEN.**
>
> The phase headings below that read *"RUNG 2 — AUTOMATIC DELIVERY OF PRE-AUTHORIZED WORK"* and its
> successors describe **automatic delivery**, which is the RUNG 1.5 entry above — not the standing
> authorization this ladder has called RUNG 2 since the ladder was written. One label named two
> different capabilities: RUNG 1 semantics plus automatic triggering, and a standing envelope inside
> which a machine chooses its own acts. Those are not the same grant, and the second remains
> unbuilt.
>
> **The historical headings are left exactly as they were written.** They are the record of what was
> released under the name it was released under, and rewriting them would make the commits, the
> closures and this document disagree about history. This note is the reconciliation; the ladder
> above is the vocabulary. Where the two conflict, **the ladder is canonical**:
>
> | Capability | Ladder name | State |
> |---|---|---|
> | Exact human-authorized machine execution, human-invoked | RUNG 1 | **PRODUCTION-ACCEPTED** |
> | Automatic delivery of exact already-authorized permits | RUNG 1.5 | **PRODUCTION-ACCEPTED** 2026-09-14 (headed "RUNG 2" below) |
> | Standing mutation authorization | RUNG 2 | **PRODUCTION-ACCEPTED** 2026-09-16 · 1 act executed · envelope authority **CLOSED** (revision 4 WITHDRAWN, 0 active) · root **DISARMED v8** · see `hebun-rung2-standing-mutation-authorization-closure.md` |
>
> No commit, closure or acceptance record is amended by this note, and no phase is re-dated.

> **THE RETRACTION IN `29171444` WAS ITSELF WRONG, AND IS WITHDRAWN.**
>
> `29171444` withdrew `f431a940`'s "AUTOMATIC MACHINE DELIVERY: PRODUCTION-ACCEPTED" on the claim
> that nothing had been spent. **That claim was false.** It came from reading fragments of the
> acceptance section — the DISARMED REHEARSAL, in which a candidate was correctly refused
> `machine-execution-disarmed`, and a later zero-candidate scan — and mistaking the rehearsal for
> the whole run. A second error compounded it: "no permit consumed since the trigger was released"
> compared a local-time commit stamp (`23:37 +0300`) against UTC database rows, when the trigger
> was committed at **20:37 UTC** and the delivery happened at **23:00 UTC**, plainly after it.
>
> **Re-measured directly against production** (`neondb`, sysid `7675444875863894887`):
>
> | Fact | Row |
> |---|---|
> | Agent-proposed request | `a56b1e02` — TRH, `record-work`, `proposed_by_actor_type = agent` |
> | Human Governance approval | `governance.action.approved` @ `2026-09-14 22:41:07.971Z` |
> | Exact permit issued | `a735df37`, TTL 3600, expiry `23:41:07Z` |
> | **Automatic** consumption | `governance.action.permit.consumed` @ `23:00:47.494Z` — **47s past the hour**, the `0 * * * *` cron tick |
> | Handoff | `2f9b81c7` — exactly one |
> | **Exactly one** work mutation | `5bee4e4e` @ `23:00:47.496Z`, TRH, `created_by = NULL`, `created_by_type = system` |
> | No external-send attempt | `action_execution_attempts` unchanged, max `2026-08-31` |
> | Root disarmed after | version **4** @ `23:06:29Z` |
>
> Nineteen minutes and forty seconds separate the human authorization from the machine's spend, and
> nothing human touched it in between. The permit row carries no consuming actor and the consumption
> audit row names the AUTHORIZING human for both doors — so the proof that no one clicked Execute is
> the work row's own provenance (`created_by_type = system`, NULL human actor) together with the
> tick-aligned timestamp, not an actor column.
>
> **AUTOMATIC MACHINE DELIVERY IS PRODUCTION-ACCEPTED.** `f431a940`'s heading stands. `29171444` is
> superseded by this note and no commit is rewritten.

> **DEFERRED BY DELIVERY LEGIBILITY — `/approvals` DOES NOT READ THE ARMING STATE.**
>
> The permit surface now says whether an authorization is awaiting automatic delivery, was
> delivered, or expired undelivered. It does **not** say whether automatic delivery is currently
> armed for the organization, and the sentence names that condition rather than asserting it.
>
> This is a scope decision. The three questions the milestone owes an answer to are answerable from
> the permit row and its proposal alone; composing the machine-execution reachability authority onto
> a product surface would add a cross-feature import edge and a sixth per-page read in order to
> qualify one sentence. Deferred, not refused.
>
> **UNRELATED, PRE-EXISTING: `next build` IS NONDETERMINISTICALLY BROKEN AT HEAD.**
>
> Measured during this milestone and **reproduced on clean HEAD with none of its changes applied**:
> `next build` intermittently fails with `ReferenceError: Cannot access 'o' before initialization`
> at `Module.tenantColumns`, while collecting page data for `/api/machine-delivery/scan`. The cause
> is a mutual recursion in the schema layer — `_base` imports `companies` for a lazy `.references()`
> thunk while `company` spreads `rootColumns` eagerly — which is safe in exactly one module
> evaluation order and which the bundler does not always choose. It is load-dependent, so a green
> build is not evidence of its absence.
>
> **This is not Delivery Legibility's defect and is not repaired by it.** It predates the milestone,
> it affects every build including deployments, and repairing it means breaking the `_base`/`company`
> module cycle in the schema source layer — out of scope here. Recorded as an open repository-level
> blocker, owned by no phase yet.

> **SCHEMA MODULE CYCLE RELIABILITY — PRODUCTION-ACCEPTED 2026-09-16.** The blocker above is closed.
> Nothing above is rewritten; two of its claims are corrected here.
>
> **Correction 1: the cycle was larger than `_base`/`company`.** It was a six-module strongly connected
> component, `{_base, company, organization, department, agent, registry}`. `_base` imported
> `company` for the `tenantColumns.tenantId → companies.id` reference; `company` imported `_base`
> (`rootColumns`) and four tenant tables (for `companiesRelations`), each of which spreads
> `tenantColumns` from a `_base` that has not finished evaluating yet. Cutting only the `rootColumns`
> edge was measured and still failed (55 of 64 schema modules threw on a cold load). Both edges had
> to go: `rootColumns` → `_root-columns.ts` (re-exported by `_base`), and `companiesRelations` →
> `company-relations.ts` (re-exported by the barrel; relations emit no SQL).
>
> **Correction 2: the seven `import "@/db/schema"` lines were mitigations, not the repair.** Four came
> from `cf403393` (delivery and issuance scan paths) and three from `c416d654`
> (standing-mutation-authority). They forced the barrel to load before a table was read, which
> changed the evaluation order without removing the cycle. `0d7d7d89` removes the cycle itself and
> removes all seven lines as no longer needed.
>
> | State | Answer | Evidence |
> |---|---|---|
> | IMPLEMENTED | YES | 13 files. Schema modules that fail on a cold load: 55/64 → 0/66. Runtime modules with a TDZ error: 36/105 → 0. Controlled `next build` (both arms without the mitigations, differing only in the cycle): control 6 TDZ failures in 15 builds, repair 0 in 15. Suite 777/0, `tsc` 0, DDL byte-identical, drizzle-kit "No schema changes". |
> | COMMITTED | YES | `0d7d7d89ea8585701f7c953322bf67b98d2aa475` on `fix/schema-module-cycle`, parent `e96dd365`. |
> | RELEASED | YES | `origin/main` fast-forwarded `e96dd365..0d7d7d89` by the Director. No merge commit. |
> | DEPLOYED | YES | `dpl_DQGoZ77wCiFWKQ8D4EDs9Gk6jfrx`, automatic, READY `2026-09-16T12:22Z`, bound to `0d7d7d89` (build log and `githubCommitSha` filter), aliased to `www.hebuntech.com`. No migration: none created or applied. |
> | NATURALLY EXECUTED | YES | Natural ticks, HTTP 200, on this deployment. `13:00Z`: observation `13:00:18.431`, standing-issuance `13:00:43.419`, machine-delivery `13:00:47.188`. `14:00Z`: `14:00:18.080`, `14:00:43.287`, `14:00:47.241`. No manual invocation. |
> | PRODUCTION-VERIFIED | YES | Runtime logs since deploy: 0 matches for `before initialization`, 0 for `tenantColumns`, 0 responses 5xx. The same query over the 48h before the deploy found 16 historical TDZ 500s on the scan routes (positive control). Read-only production read (`read_only = on`): the `14:00Z` tick persisted a real observation, `instagram.account.public.read`, `observed_at 14:00:19.789Z`, `recorded_at 14:00:19.792Z`. `machine-internal-execution` stayed `director_enabled = false`, version **8**, `production-operator-ceremony`. |

**The first action should be `record-work`, not `place-human-in-department` and not the email.**
Ranked on consequence rather than on which executor already exists: `record-work` writes one row in
one transaction with the permit spend, touches no second human, has no provider, no adapter, no
attempt ledger and no ambiguous phase, and its production occasions are genuine and frequent.
`place-human-in-department` changes where a SECOND human sits and is the better second step.
`send-external-communication` is last: it leaves the process, and **accepted is not delivered**.

**The failure model that matters is small, because the first act is internal and transactional.**
The external executor inserts a `pending` attempt inside the spend transaction and completes it with
a later `update`; a crash between the two leaves a pending row and **no reconciler exists** — real,
verified, and NOT this work's problem, because an internal governed act writes no attempt row at all
and its mutation commits with the permit or not at all. What the first rung must still answer is
narrower: who is recorded as having spent the permit.

**That is the one place a schema question is real, and it is left open here.** `action_permits`
records `authorized_by_actor_*` and, for the spend, only `consumed_at` and `handoff_id` — there is no
column for WHO consumed it, because until now the consumer was always the human whose session called.
A machine trigger makes "who spent this" a new fact with no home. Whether that becomes a column, an
audit-only fact, or a property of the authorization being named is the first decision of the
implementation phase and is not taken here.

**Minimum safe control: one new key in the released switch, not a new subsystem.**
`resolveDirectorEnabled(<key>)` already backs external-send, provider-observation-read and Claude,
is written by a deployment-possession ceremony rather than by a UI, and fails closed with no durable
authority. Machine-triggered internal execution needs its own key so it can be disarmed without
disarming sending or observation. Nothing else is recommended yet — an action allowlist and a
tenant policy are plausible and unproven, and adding them now would be inventing controls before the
capability they control exists.

**Explicit non-goals.** No standing mutation authorization. No machine ability to mint, broaden or
alter an authorization. No autonomous external send. No second execution engine. No MCP, browser,
shell or device execution — `Device Runtime & Computer Use` is a backlog initiative and has **no
established authority**, so it is not a foundation anything may be built on. And the invariant that
outranks the rest:

> **Heby must never be AUTHORIZER and EXECUTOR for the same consequential act.**

**Do not activate anything merely because its name matches.** `src/features/execution/` is a full
simulated pipeline — dispatcher, retry engine, timeout engine, monitor, metrics — reachable only from
`providers/codex/simulation.ts` and itself. `execution-bridge`, `execution-queue`,
`execution-readiness`, `execution-shadow-read`, `offline-execution` and `operations-execution` have
**zero importers** in `src`, `scripts` and `tests`. The live seams are `action-authorization`,
`governed-internal-action`, `action-execution` and `action-execution-live`, and nothing else.

```
EXECUTION AUTHORITY EXISTS   != HEBY MAY TRIGGER IT
MACHINE PRINCIPAL EXISTS     != MACHINE MUTATION PRINCIPAL EXISTS
PROPOSAL IS MACHINE-REACHABLE != AUTHORIZATION IS
AVAILABLE                    != EXECUTED
NAMED "execution"            != WIRED
```

**This section takes no program decision and authorizes no implementation.** It records a measured
architecture, one recommended rung (**RUNG 1**), one recommended first action (**`record-work`**),
and one open schema question awaiting Director decision.

---

### CONTROLLED AUTONOMY **RUNG 1** — RELEASED · DEPLOYED · PRODUCTION-AVAILABLE · **NOT ARMED**

**Measured, and deliberately short of the words it would be easy to reach for.** The capability
exists in the repository and has never run anywhere but a disposable test database. It is not
deployed, not production-available, not production-authorized and not production-executed, and no
production permit was created or consumed to write this line.

> **SUPERSEDED AS CURRENT STATE — the paragraph above stands as written.** It was true when written
> and is preserved unrewritten under §3 principle 8: at that moment the capability was committed and
> had never left a test database. It has since been pushed and deployed, so only its *deployment*
> clauses are out of date. Everything it says about arming, authorization and execution is still
> exactly true.

**RUNG 1 IS RELEASED.** Commit `29d47d30`, deployment `dpl_4SxrDgnsnnX69cSfUU8JYLC2uqzP` — READY,
target production, `githubCommitSha` bound to that exact commit, and `www.hebuntech.com` resolves to
it. The deployed build's route manifest still carries `/command`, `/foundation` and `/approvals`, and
the smoke checks returned no 5xx.

**AND IT IS DORMANT, WHICH IS THE POINT.** The line the header now draws is the one this program has
to keep drawing, so it is spelled out rather than implied:

| | |
|---|---|
| IMPLEMENTED · TESTED · COMMITTED · PUSHED · DEPLOYED | **yes** — suite 763/763 |
| PRODUCTION-AVAILABLE | **yes** — the capability exists in the deployed build |
| PRODUCTION-ARMED | **no** |
| PRODUCTION-AUTHORIZED | **no** — no permit was created for an acceptance |
| PRODUCTION-EXECUTED | **no** |
| SUCCESSFUL | **not proven** |
| PRODUCTION MUTATION during the release | **none** |

**"NOT ARMED" IS AN ABSENCE, NOT A DECISION, and the difference is worth the sentence.** Production's
`provider_connectivity_controls` holds three rows — `claude`, `external-send` and
`provider-observation-read`, all enabled — and **no row at all** for
`machine-internal-execution`. Nobody disabled it; nobody has ever armed it. `resolveDirectorEnabled`
answers `false` for a missing row, so the released default holds because a decision was never taken.

**NO MACHINE EXECUTION HAS OCCURRED IN PRODUCTION, and that was measured rather than assumed.** A
machine-triggered `record-work` writes `created_by = NULL`; production holds **zero** such
`work_items` rows, against 3 work items and 2 permits. The read was read-only and wrote nothing.

**NOTHING TRIGGERS IT.** No scheduler, no timer, no queue, no route, no server action — a firewall
asserts no product surface reaches the entry point. A deployed capability that nothing calls and no
Director has armed is available and dormant, which is the state this rung was designed to reach.

**NO SCHEMA. NO MIGRATION.** The ledger stays at **53**, and the Phase 0 question — where
permit-consumption actor provenance belongs — was answered by measurement rather than by adding
columns:

- **"Who executed" was already durable.** GIA-1's `WorkStateAuthor` is a closed `human | system`
  union and its released prose already states the rule this work needed: *HUMAN AUTHORIZED !=
  SYSTEM EXECUTED*. A governed internal act authors the row `system`, and a machine-triggered one
  authors it `system` too, because Hebun performs both.
- **"Who triggered it" had a canonical home.** `audit_log` owns "who did what under which
  authority": its actor pair is polymorphic, `action` is free text, and `session_context_id` and
  `request_id` are NULLABLE — which is exactly the shape an actor with no session needs.
- **A durable actor existed here, unlike TRH-24.** That work had to nullify its actor pair and
  invent a second provenance mode because an unattended provider read had no durable actor at all.
  A RUNG 1 permit descends from a request an AGENT filed, and `proposed_by_actor_id` is NOT NULL.

Adding `consumed_by_actor_*` to `action_permits` would therefore have given one fact a second home —
the same duplication TRH-24 refused when it declined to invent an invocation table.

**A released firewall corrected the design mid-implementation, and was not weakened.** The first
attempt widened the work audit's executor vocabulary to admit `agent`, and
`gia1-governed-internal-action/internal-act-firewall` bit it with one sentence: *an agent proposes,
it never performs*. The rule was right. The machine act now records `system` as the performer and
names the agent in `actor_id`, which is what that column has always been — the correlation, never a
claim of performance. The two-value union is untouched.

**What was built, as three doors onto authorities that already existed:**

| | |
|---|---|
| `mintMachineExecutionPrincipal` | ephemeral, runtime-branded, **takes no tenant** — the tenant is read off the permit row |
| `consumeActionPermitAsMachine` | a second typed door onto the **one** single-spend statement, which was extracted, not duplicated |
| `recordWorkWithinAsMachine` | the Work Authority's own writer, re-asking every rule it owns |

**A machine may trigger `record-work` and nothing else.** `MACHINE_EXECUTABLE_ACTION_KINDS` is a
frozen one-member set, checked before the spend and again inside the transaction; no environment
variable, config value or database row can widen it. Placement is unreachable twice over — it has no
agent-proposal seam, so every placement permit is human-proposed and refused at the mint.

**Human/Governance authorization is unchanged and remains mandatory** — enforced in the DATABASE by
`action_permits_human_authorizer_chk` and `heby_action_requests_human_approver_chk`, not by
convention. There is no standing mutation authorization, and a machine can neither mint a permit nor
alter one.

**Fail-closed by absence.** `machine-internal-execution` is a new key on the released
`resolveDirectorEnabled` seam — a ROW, not a table. No deployment has that row, so the released
default is DISARMED, and it is disarmed because nobody has decided otherwise rather than because
somebody decided to disarm it.

**Atomicity is the permit's own transaction.** The spend, the work row and the audit event commit
together or not at all. A test retires the department after authorization so the Work Authority
refuses inside the callback, then re-reads the permit: still `active`, no work row, nothing burned.

**Nothing triggers it.** No scheduler, no timer, no route and no server action — a firewall asserts
no product surface reaches it. RUNG 1 makes an authorized act machine-TRIGGERABLE; deciding when to
trigger one is a later decision that has not been taken.

**Suite: 763/763 on the implementation tree**, measured in an isolated worktree from the released
baseline `953c05c2` because the primary tree carried concurrent foreign work. Two new suites: a
PostgreSQL behaviour suite and an architectural firewall whose four load-bearing pins were each
proved to bite by throwaway mutation.

```
MACHINE-TRIGGERABLE  != TRIGGERED        ARMED IN CODE   != ARMED IN A DEPLOYMENT
IMPLEMENTED          != DEPLOYED         AGENT PROPOSES  != AGENT PERFORMS
```

---

### RUNG 1 — **PRODUCTION ARMING HARDENING** · RELEASED · **STILL NOT ARMED**

**A Controlled Production Acceptance was attempted and correctly stopped before any mutation.** The
attempt is what found this, and finding it is the only thing that happened: no production control
row was written, no permit was created or consumed, no machine execution occurred, and the table
above still reads exactly as it did.

**THE GAP, STATED AS IT WAS ACTUALLY MEASURED — and narrower than it first looked.**

The released generic ceremony narrowed production with ONE EQUALITY:

```
if (environment.posture.mode === "production" && providerKey === EXTERNAL_SEND_PROVIDER_KEY)
```

That is an **allow-by-default rule wearing a refusal's clothes**. It names the single key that must
not pass and admits every other one.

What it did NOT mean is that `machine-internal-execution` was production-armable on the released
build. It was not armable **anywhere**, by any command: the key was absent from `PROVIDER_KEYS`, and
`setProviderConnectivity` refuses every key outside that vocabulary. The released deployment was
safe — but it was safe **by omission**, and the omission also meant the switch had no OFF.

So the real defect was the shape of the rule, and it would have become a live one at the exact
moment somebody made the key expressible in order to arm it: **a key added to the vocabulary became
production-reachable merely by being a new string.** That is not a property anybody decided; it is
one that would have been inherited.

**THE HARDENING — one inverted rule and one dedicated ceremony. No new subsystem.**

`resolveGenericProductionReach` now enumerates the keys the generic ceremony MAY mutate in a
production posture and refuses everything else, so **silence refuses**:

| key | generic production reach | why |
|---|---|---|
| `claude` | **reachable** | R2H decided it — unchanged |
| `provider-observation-read` | **reachable** | TRH-25 decided it; and a kill switch nobody can pull in production is not a kill switch — unchanged |
| `external-send` | **refused** → `platform:external-send` | ESA's gate owns it — unchanged |
| `machine-internal-execution` | **refused** → `platform:machine-execution` | RUNG 1's own gate, new |
| anything a later phase adds | **refused**, with nothing to fall back to | no decision has been taken, so none is inferred |

`machine-internal-execution` joined `PROVIDER_KEYS` — which is what gives the switch an OFF — while
`GENERIC_PRODUCTION_REACHABLE_KEYS` kept it out of the generic production path. **Expressible is not
reachable**, and the two questions now have two answers instead of one accident.

`npm run platform:machine-execution -- arm | disarm` is the dedicated gate: production-only in both
directions, a confirmation phrase far longer than a provider key, and a blast-radius statement
printed **before** it asks. It says what arming does — *permits Hebun to TRIGGER an already
human/Governance-authorized exact permit with no human Execute click* — and reads the scope it shows
from the released frozen set rather than restating it. Arming still authorizes nothing: no permit is
minted, approved or consumed, no standing mutation authority is granted, and nothing schedules an
execution. Disarming satisfies no precondition beyond being armed.

**NO SECOND AUTHORITY, NO SECOND STATE.** `provider_connectivity_controls` remains the one
authoritative row, `resolveDirectorEnabled` the one reader and `setProviderConnectivity` the one
writer — the dedicated gates call it too. **ZERO SCHEMA. The ledger stays at 53.**

**FOUR RELEASED FIREWALLS REJECTED THE DESIGN, AND WERE RIGHT TO — then were restated, not
weakened.** ESA, R2H, R3B and G4 each pinned the literal `providerKey === EXTERNAL_SEND_PROVIDER_KEY`
spelling. Every one of them was anchored to a *conditional's shape* as a proxy for a *property*. The
property is now asserted **twice** in each: behaviourally, from the resolver itself — which a regex
could never do — and structurally, that a live `if (` anchored to the posture test consults that
resolver before any read or write. Five throwaway mutations were run to confirm the new pins bite,
including smuggling the machine key into the reachable list and reverting the resolver to
allow-by-default.

**Suite: 765/765**, measured in an isolated worktree from the released baseline `2adbf858` because
the primary tree carried concurrent foreign work.

**AND THE FIRST RUN WAS NOT GREEN, WHICH IS RECORDED RATHER THAN ROUNDED OFF.** It ended 763/2/765,
failing `tb1-trust-boundary/bite-proofs` and `trh19-agent-proposal-rationale/bite-proofs`. Their
diagnostics were lost because the capture kept stdout only — the exact trap `run-tests.mjs`'s own
header warns about. Both suites pass individually, both passed in a clean full re-run of the SAME
tree, and neither reads, imports or mutates any file this change touches: they mutate
`src/features/heby-*`, `src/features/action-authorization/*` and `src/components/*`, while this
change is confined to `scripts/`, four test files and this document. **No cause was proven, so none
is claimed** — the honest statement is that the failure did not reproduce and has no path to this
work, not that it was explained.

**AND THE CEILING IS UNCHANGED, WHICH IS THE POINT OF RECORDING THIS AT ALL:**

| | |
|---|---|
| PRODUCTION-AVAILABLE | **yes** |
| PRODUCTION-ARMED | **no** — production still holds no row for this key |
| PRODUCTION-AUTHORIZED | **no** |
| PRODUCTION-EXECUTED | **no** |
| SUCCESSFUL | **not proven** |
| PRODUCTION MUTATION during this phase | **none** |

```
ALLOW-BY-DEFAULT  != FAIL-CLOSED      EXPRESSIBLE   != REACHABLE
ARMED             != AUTHORIZED       A GATE BUILT  != A GATE USED
```

**Next: HEBY CONTROLLED AUTONOMY — RUNG 1 · CONTROLLED PRODUCTION ACCEPTANCE.** Not started.

> **SUPERSEDED AS CURRENT STATE — the line above stands as written.** It was true when written and
> is preserved unrewritten under §3 principle 8. That acceptance has since been performed and is
> recorded below.

---

### CONTROLLED AUTONOMY **RUNG 1** — **CLOSED · PRODUCTION-ACCEPTED**

**Heby machine-triggered one exact internal organizational mutation in production, under a
human/Governance authorization that already existed, with no human Execute click at the moment of
the act.** Every line below was measured by authoritative production read, not inferred.

| | |
|---|---|
| DESIGNED · IMPLEMENTED · TESTED · COMMITTED · PUSHED · DEPLOYED | **yes** — suite 765/765, baseline `d035ae57` |
| PRODUCTION-AVAILABLE | **yes** |
| PRODUCTION-AUTHORIZED | **yes** — a human/Governance authorization existed for the exact accepted act |
| PRODUCTION-EXECUTED | **yes** — the machine path consumed that exact permit and invoked the authoritative internal writer |
| SUCCESSFUL | **yes** — authoritative read-back proved the intended internal mutation committed |
| PRODUCTION-ARMED | **no** — final state; the capability was explicitly DISARMED after acceptance |
| PRODUCTION MUTATION | **yes** — exactly one intentional acceptance `record-work` |

**THE ACCEPTED CHAIN, END TO END.**

| | |
|---|---|
| tenant | `9947c78e-2080-4331-81c6-456cb4be7a96` — Turkish Rug House |
| proposer | **agent** `67f4460c-0d44-4ae7-a3ed-729c705e2609` — TRH Heby, durable |
| request | `40f5da14-a1a0-494b-9202-03bed95aed50` · `record-work` · organization-level |
| origination evidence | invocation `de26e0a6-eb4c-46c3-878e-e58cc79db9b9`, with a recorded `proposal_rationale` |
| authorizer | **human** `d5b496df…`, Governance decision `35ee391a-6f53-4a30-9523-68cfe6f6d588` |
| permit | `b3452e70-26c4-4d26-98ca-852d922c088d` — consumed `09:30:59.511Z`, handoff `91879aa0-1c24-4e58-9326-f14b0b4492ea` |
| machine invocation | `8368da2c-0183-43c4-a7d2-7577dd281e4e` |
| work item | `4e9612b8-045c-440a-93e5-cb5ad7ce778d` — *Turkish Rug House — ilk Instagram içerik taslağı hazırlandı* |

The payload digest `e9bb61c5…` is **byte-identical across all three**: the request, the recomputed
canonical digest, and the permit's `bound_payload_digest`. Nothing was rebound between proposal and
execution.

**THE AUDIT TRAIL SEPARATES AUTHORITY FROM PERFORMANCE, WHICH IS THE WHOLE POINT.** Four rows, and
the last two carry the same `request_id` — the machine invocation:

| action | actor_type | actor_id | session |
|---|---|---|---|
| `governance.action.approved` | human | `d5b496df…` | `716ada45…` |
| `governance.action.permit.issued` | human | `d5b496df…` | `716ada45…` |
| `governance.action.permit.consumed` | human | `d5b496df…` | **NULL** |
| `work.recorded` | **system** | `67f4460c…` (the agent) | **NULL** |

The performer is `system`; the agent is named in `actor_id` as the **correlation**, never as a claim
of performance, and never as the authorizer. The null sessions on the last two rows are the
measured shape of "no human was present at the moment of the act" — while the authority those rows
spend still belongs to the human who granted it 13 minutes earlier.

**THE WORK ROW MATCHES THE RELEASED GOVERNED-INTERNAL CONTRACT EXACTLY.** `created_by = NULL`,
`created_by_type = system`, `declared_state = planned`, `department_id = NULL` (organization-level),
`lifecycle_status = active`, `version = 1`, committed `09:30:59.560Z` — 49 ms after the permit spend,
inside the permit's own transaction.

**MEASURED BEFORE AND AFTER, BOTH BY THIS SESSION'S OWN READS.** At `09:21:57Z`, before execution:
TRH held **1** work item and the deployment held **0** machine-authored ones. After: **2** and **1**.
A title search returns exactly one row — there is no duplicate.

**THE FIRST PERMIT EXPIRED UNUSED, AND THAT IS KEPT AS LIFECYCLE EVIDENCE.** The acceptance was
first authorized against request `57f488cb…`, minting permit `012f9795…` at `06:49:42Z` with a
3600-second TTL. The execution path was blocked by an operator-environment permission boundary long
enough for it to lapse at `07:49:42Z`. It was never consumed: `consumed_at` and `handoff_id` are
still NULL, and its `status` column still reads `active` because expiry here is the passage of time
against `expires_at`, not a status transition. **Nothing executed from it.** A fresh Heby proposal
and a fresh human authorization produced the permit that succeeded. Two permits were issued across
the acceptance; exactly one was spent.

**REPLAY IS REFUSED BY THE RELEASED AUTHORITY, BEFORE ANY SPEND.** A second invocation of the same
permit was refused `permit-not-active` — raised at the principal mint, where
`permit.status !== "active"` is checked before a transaction is opened. Current authoritative state
corroborates it: one `consumed_at`, one `handoff_id`, one `work.recorded` audit row, one machine
work item. *(The refusal string was reported by the Director from the run; this session verified the
resulting state rather than observing the refusal itself, and did not re-run the replay, because
re-running it would invoke the execution seam for documentation.)*

**DISARMED, AND VERIFIED BY READ RATHER THAN BY THE CEREMONY'S OWN SUCCESS.**
`machine-internal-execution` now reads `director_enabled = false`, `version = 2`, source
`production-operator-ceremony`, updated `09:32:40Z` — about 100 seconds after the acceptance
committed. Armed at version 1, disarmed at version 2: one row, two transitions, no second switch.

**NOTHING ELSE MOVED.** No external send, no departmental placement, no provider mutation, no
scheduler. `department_placements` holds one row from 2026-09-01 and
`action_execution_attempts` one from 2026-08-31 — both predate this day. Every row created on
2026-09-14 is accounted for by the acceptance itself: 1 work item, 2 permits, 1 action request, 2
Governance decisions.

**A MEASURED LIMITATION, RECORDED RATHER THAN REDESIGNED.** `provider_connectivity_controls` spreads
`rootColumns` and has **no `tenant_id`**. So `machine-internal-execution` is ROOT/GLOBAL scoped: while
ARMED, machine triggering is reachable deployment-wide for every tenant that otherwise satisfies the
exact permit and execution requirements. **Per-tenant containment does not exist.**

This is not, by itself, an unsafe design: an exact human/Governance permit remains mandatory for
every act, enforced in the DATABASE by `action_permits_human_authorizer_chk` and
`heby_action_requests_human_approver_chk`, and the machine-executable vocabulary is a frozen
one-member set. The switch widens WHO MAY TRIGGER an already-authorized act; it grants no authority
to create one. But the containment question is now a real one rather than a hypothetical, and
**any future autonomy expansion must evaluate narrower tenant and capability containment before
broader or standing execution is considered.** Not redesigned here, and no second switch authority
was created.

**WHAT THIS PROVED — and the list of what it did not is the longer one.**

Heby can machine-trigger an exact internal action that a human/Governance authority had already
authorized, without a human Execute click at the moment of execution.

It did **NOT** prove, and nothing below may be read into it:

- autonomous authorization
- autonomous action selection
- standing mutation authority
- scheduler / event-loop autonomy
- external-send autonomy
- GIA-2 machine execution
- RUNG 2

```
TRIGGERED BY A MACHINE  != AUTHORIZED BY A MACHINE
ONE PERMIT, ONE SPEND   != STANDING AUTHORITY
ARMED FOR 12 MINUTES    != ARMED
```

**RUNG 1 IS CLOSED.**

---

### NEXT — CONTROLLED AUTONOMY: THE TRIGGER QUESTION · **INVESTIGATION NOT STARTED**

**The next problem is not "make Heby execute."** That is now proven, in production, with a row to
point at. The open question is the one RUNG 1 deliberately left alone:

> **How does an authorized machine execution become legitimately TRIGGERED, without a human manually
> invoking the execution entry point?**

RUNG 1's acceptance was machine-EXECUTED but human-INVOKED: an operator ran the released entry point
by hand. Closing that gap is a different architecture, and it has to answer at least these before
anything is built:

- **trigger / event source** — what legitimately says "now", and what authority does that signal carry
- **cadence** — and why a timer decides WHEN, never WHETHER
- **scheduler / event-loop authority** — who owns it, and whether it is a principal at all
- **exact action selection boundary** — the hardest one: selection is not authorization, and a
  trigger that chooses WHICH permit to spend is closer to autonomy than one that spends a named one
- **tenant containment** and **control-plane scope** — the root-scoped limitation recorded above
- **Governance interaction** — what a standing trigger owes a Governance authority, and when
- **replay / idempotency** beyond the single-spend permit
- **quotas and rate limits**
- **observability** — how a human sees what ran while they were not watching
- **failure and reconciliation** — what a half-run leaves behind, and who repairs it
- **kill-switch behaviour** under an active trigger, including whether disarming mid-flight is
  a stop or a corruption

**No RUNG or phase number is assigned here.** The canonical roadmap has not authorized one, and
inventing one would be a commitment nobody made. **Implementation not started.**

> **SUPERSEDED AS CURRENT STATE — the two paragraphs above stand as written.** They were true when
> written and are preserved unrewritten under §3 principle 8. A rung has since been named, and the
> containment question the investigation raised has been built and released. The trigger itself is
> still not started, exactly as that section says.

---

### **RUNG 2 — AUTOMATIC DELIVERY OF PRE-AUTHORIZED WORK** · PREREQUISITE RELEASED · TRIGGER NOT STARTED

**The name, and the narrow thing it means.**

> Human/Governance decides **WHAT** exact act may happen.
> Tenant Governance decides **whether that organization may participate** in machine delivery.
> The deployment operator controls **global reachability**.
> Hebun may later decide **WHEN** to deliver already-authorized work through its machine runtime.

It does **NOT** mean autonomous goal selection, autonomous Governance, standing mutation authority,
arbitrary action choice, external provider autonomy, browser autonomy, Computer Use, or shell and
device autonomy. None of those is implied by any line below.

---

#### THE PREREQUISITE — TENANT-CONTAINED MACHINE EXECUTION AUTHORIZATION

**Why it had to come first, stated as the measurement that forced it.** Under RUNG 1 the root
switch was permissive: a human chose one permit id and invoked it, so the blast radius was bounded
by human selection rather than by the switch. `provider_connectivity_controls` spreads `rootColumns`
and has no `tenant_id` — its reach was always deployment-wide, and manual invocation merely hid
that. **An automatic trigger deletes the selecting human**, and global ARM plus an automatic scan
would have made every eligible permit in every tenant reachable in one tick. The Director's decision
was therefore to build containment before any trigger, and repository evidence agreed rather than
merely permitted it.

**The architecture: a sibling authority, and the root control untouched.**

| Layer | Owner | Question | Authority |
|---|---|---|---|
| `provider_connectivity_controls` | possession ceremony | *may this deployment do it at all* | operator emergency stop, **unchanged** |
| `tenant_machine_execution_authorizations` | **tenant Governance** | *may this organization participate* | a named human, revisioned, audited |

```
effective reachability = supported capability
                         AND tenant authorization active
                         AND root control enabled
```

**The root control was not tenant-scoped, and that was the point.** One deployment holds one
provider account, one credential and one runtime, so for `claude`, `external-send` and
`provider-observation-read` there is exactly one thing to turn off; a tenant dimension there would
model a boundary that does not physically exist, and its unique index is on `provider_key` ALONE. A
test asserts the root schema still spreads `rootColumns`, gained no `tenant_id`, and kept that
index. **No second switch authority was created.**

**Governance, not possession — and that is an audit decision, not a taste one.** The root ceremony
writes `updated_by = NULL` because possession is a SOURCE and not an ACTOR: Hebun cannot identify
the human at that terminal. Acceptable for an emergency stop, whose failure direction is safe. **Not
acceptable for enrolling an organization into unattended mutation**, where somebody must own the
decision by name, forever. So enrolment goes through `resolveGovernanceAuthority` — the one released
resolver, reading `decision_records.bootstrap` or an unrevoked delegation — and writes a Governance
decision, its session, the revision and an audit event in one transaction.
`tenant_machine_execution_authorizations_human_authorizer_chk` makes *an agent cannot enrol its own
organization* a fact about PostgreSQL. **A tenant OWNER without Governance authority is refused
exactly like a stranger, and a test proves it.**

**Specificity wins, and a withdrawal is never disguised.** TRH-25's rule is applied and pinned: the
tenant's own state is resolved BEFORE the root switch, so with the operator's stop on, a withdrawn
organization is still told `tenant-authorization-withdrawn` and one that never enrolled is told
`tenant-not-authorized`. `absent`, `withdrawn` and `unavailable` are three facts and are never
collapsed — an outage must not be recordable as a decision.

**The executor boundary was hardened, and nothing was removed.** The early arming read still runs so
a disarmed deployment never spends a permit to discover it. After the principal is minted — the
first moment a legitimate tenant exists, read off the permit and never from an argument — the
executor re-resolves BOTH authorities before the spend. **That is what makes a future scanner a
courtesy filter rather than a permission:** a discovery made minutes ago cannot carry a grant that
has since been withdrawn, and an operator disarming between the two reads stops the act. Every RUNG
1 prerequisite still applies in full: exact permit, human authorizer, agent proposer, frozen action
set, atomic single spend.

**No cadence and no subject, deliberately.** The observation sibling carries `interval_minutes`,
`subject_ref`, `subject_kind` and `integration_id`; this table carries none of them, and a test
asserts their ABSENCE rather than their nullity. Machine execution has no subject to read and no
schedule of its own — **WHEN is decided by a permit existing, never by a row here.**

**Schema: one additive table, and the migration touches nothing else.** Ledger **53 → 54**. Drizzle
also emitted an unrelated `companies_provisioning_source_chk` DROP-and-identical-re-ADD — pre-existing
snapshot drift this phase does not own — and those two statements were removed, so the migration's
only table is the new one. Twenty-six-plus pinned test files were mechanically updated from 53.

**An import cycle was found and fixed rather than tolerated.** The executor imports the composition,
which needed the frozen action set back from the executor. TypeScript compiles such a cycle and ESM
resolves it to `undefined` at runtime — and `undefined.has(...)` throws, which on an arming path is
worse than any refusal. `MACHINE_EXECUTABLE_ACTION_KINDS` moved to a dependency-free
`governed-machine-execution/contracts`, re-exported from its old home so every released import path
still works and exactly one definition exists.

**Enrolment authorizes no act, and that is asserted against a real database.** Across enrol,
re-enrol, withdraw, withdraw-again and re-enrol, the counts of `action_permits`,
`heby_action_requests` and `work_items` are unchanged.

```
ENROLLED != AUTHORIZED != REACHABLE != EXECUTED
ENROLLING IS NOT ARMING       TENANT GOVERNANCE != DEPLOYMENT POSSESSION
```

**Truth classification for the prerequisite:**

| | |
|---|---|
| DESIGNED · IMPLEMENTED | **yes** |
| TESTED | **yes** — a pure/structural firewall and a PostgreSQL authority suite |
| RELEASED | recorded at commit time below |
| PRODUCTION-ACCEPTED | **no** at the time of writing |

**ROOT MACHINE EXECUTION CONTROL: authority UNCHANGED, final production state DISARMED.**

**AUTOMATIC DELIVERY / TRIGGER: NOT IMPLEMENTED · NOT CONFIGURED · NOT PRODUCTION-AVAILABLE · NOT
EXECUTED.** No cron was added — the deployment still configures exactly one, TRH-25's observation
scan — no `/api/execution` ingress exists, the machine-ingress allowlist is unchanged, and a test
asserts each of those.

**Remaining RUNG 2 work:** one authoritative deployment-wide eligible-permit read seam, one bounded
scan runner, one machine ingress route reusing TRH-25's constant-time bearer pattern, one middleware
entry and one cron line. No schema.

---

### RUNG 2 PREREQUISITE — **PRE-MIGRATION NARROWING** · RELEASED · MIGRATION 54 STILL UNAPPLIED

An architecture review of `d3c4e8ad` returned **KEEP BUT NARROW BEFORE MIGRATION**. It found the
tenant machine-execution authority correct — it duplicates no existing fact, and the gap it fills
(*who decides that an organization's authorized work may be delivered unattended*) is owned by
nothing else — but it found three things that had to be settled before production persistence
admitted it. All three are now settled. **Migration 54 is unchanged and still not applied.**

#### 1 · A HUMAN WAS BEING TOLD SOMETHING THAT STOPPED BEING TRUE

Every consequential act's disclosed consequences carried, from `action-preparer.ts`:

> *"Always requires human review; Heby never authorizes or executes it."*

The first clause is a permanent invariant. **The second stopped being true when RUNG 1 executed
`4e9612b8` in production** — and it was already false at the moment RUNG 1's own acceptance was
obtained. This is the one disclosure a human cannot verify for themselves afterwards, and it is
stored on the request they approve.

The sentence is now action-aware, because machine execution is frozen to one kind:

| kind | what the human is told |
|---|---|
| `record-work` | *"Always requires your authorization — Heby never authorizes it. Once you authorize it, Hebun may perform it for you; nothing is performed before that."* |
| every other consequential act | *"…and a person must perform it."* |

**One false blanket was not replaced with another.** It promises no automation — nothing schedules,
queues or triggers an execution — because *who may perform it* and *when it happens* are different
facts. Four more surfaces carrying the same blanket were corrected the same way; every statement
that only said **Heby never authorizes** was left exactly as it was, because that one is still true.

**The preparer states the machine-performable kind in Heby's own vocabulary rather than importing
the execution authority**, since Heby's preparation path must not reach execution. A firewall
imports both and asserts they agree, so the drift risk is paid for in a test instead of in coupling.

#### 2 · GOVERNANCE SUCCESSION — the organization's decision, not the signer's

**DECIDED: a tenant machine-execution authorization is a durable organizational Governance decision
and does not belong to the human who signed it.** If that human later loses Governance authority,
the standing authorization **remains valid**; only the subsystem that owns its lifecycle may
supersede or withdraw it, and doing so requires Governance authority *at the time of the change*.

This was already the behaviour; it was **accidental rather than stated**, which is what the review
objected to. It is now asserted as a contract: nothing on the read or composition path consults the
authorizer's *current* authority, and a test pins that absence — which is precisely what makes the
row the organization's position rather than a personal capability. The human authorizer stays on
the row as **provenance**, and no phase rewrites it.

**No persistence was added to encode this.** A column recording that a signer later lost authority
would be a second, derivable fact.

#### 3 · AGENT LIVENESS — provenance is not eligibility

The review found that the machine principal mint read `proposed_by_actor_type === 'agent'` and
**never read the `agents` table at all**. A retired, replaced or out-of-service agent's already
authorized permit stayed machine-executable indefinitely — a permission outliving the principal it
belonged to. Pre-existing, and not fixed by `d3c4e8ad`.

**DECIDED: proposal provenance is immutable history; execution eligibility is a question about NOW.**
The executor resolves agent liveness from the agent authority's own seam, using the released
`inService` predicate rather than a second definition, and refuses `agent-not-in-service` carrying
that authority's own word. **No second agent registry, and the executor never mutates agent state.**

Both ids come off authoritative rows — tenant from the permit, agent from that permit's request — so
a mismatched pair resolves to `unknown-agent` and fails closed rather than reaching another
organization's row. A PostgreSQL test mints the permit while the agent is in service, retires it
through its own ceremony, and proves the permit is **refused with nothing spent and no work row** —
while the request still records that the agent proposed it.

**THE RESIDUAL WINDOW IS STATED RATHER THAN PAPERED OVER.** The check is the last read before the
spend, but the agent row is **not read inside the spend's transaction**, so an in-process window of
milliseconds remains between the liveness read and the conditional `UPDATE`. Closing it would mean
making permit consumption depend on agent lifecycle inside a released authority's transaction —
outside this mission's boundary. The single-spend guarantee is untouched.

```
PROVENANCE != ELIGIBILITY        THE SIGNER != THE ORGANIZATION
WHO MAY PERFORM IT != WHEN IT HAPPENS
```

**Truth after this phase:** DESIGNED · IMPLEMENTED · TESTED · COMMITTED · PUSHED · DEPLOYED — yes.
**MIGRATION-APPLIED: no. TENANT-AUTHORIZED: no. ROOT-ARMED: no. TRIGGER-IMPLEMENTED: no.
PRODUCTION-EXECUTED: no** (beyond RUNG 1's single accepted act). Production mutation this phase:
**none**.

---

### RUNG 2 — **MIGRATION 54 ADMITTED · TRH ENROLLED · AUTOMATIC DELIVERY TRIGGER RELEASED** · **ROOT STILL DISARMED**

Three Director gates were taken in sequence, each verified before the next opened. Nothing in this
section is an acceptance of automatic execution: **no permit has ever been delivered by the trigger,
and the root control has not moved.**

#### 1 · MIGRATION 54 — APPLIED

Applied by the Director at a TTY through the released `platform:migrate` ceremony. Production ledger
**53 → 54**, digest `3d42c2e5d1fdb93f0e9c1816906e63c6`, organizational counts byte-identical across
it. `tenant_machine_execution_authorizations` exists exactly once, its 22 columns, 4 foreign keys,
6 CHECK constraints and 5 indexes match the released migration exactly, and `governance_domain`
gained `machine-execution` as its 20th value. **Zero authorization rows existed immediately after.**

The released read seam stopped answering `persistence-unavailable` and began answering `absent` —
the distinction the authority exists to keep. **Persistence became AVAILABLE; nobody became enrolled.**

#### 2 · TURKISH RUG HOUSE — ENROLLED

Through `platform:tenant-machine-execution`, confirmed by the Director with the phrase
`enrol turkish-rug-house`. Authorization `accd5d3c`, **revision 1**, `state = active`, capability
`record-work`, `supersedes = NULL`, authorizer **human**, under Governance decision `2c669502` and
session `d47034fd` — the first row ever written in the `machine-execution` domain. Authority resolved
via **bootstrap** (`7303974e`, dated ten days earlier), never delegation, and the decision's own
evidence names that bootstrap id. Decision and session carry an identical commit timestamp: one
transaction. Four rows moved — authorization, decision, session, audit — and nothing else.

**Hebun AI and Mulify remain NOT ENROLLED**, and are refused with a *different word*
(`tenant-not-authorized`) than TRH's (`root-control-disabled`). That difference is the isolation
proof: TRH passes the tenant gate and is stopped by the deployment's master stop.

```
ENROLLED != ARMED != REACHABLE != EXECUTED
```

#### 3 · THE TRIGGER — MODEL B, AND IT IS A SECOND INSTANCE OF A PATTERN THAT ALREADY EXISTED

Discovery searched before assuming, and found that **Hebun already had a released, production-accepted
automatic trigger**: TRH-25's `/api/observation/scan`. RUNG 2 needed no new subsystem — it needed a
second instance of an accepted shape:

```
Vercel cron → authenticated scope-free ingress → bounded discovery → RELEASED EXECUTOR
```

**The executor had already written this boundary down**, before the trigger existed: *"RUNG 2 will
discover eligible permits asynchronously; a discovery made minutes ago must never be able to carry a
permission that has since been withdrawn. THE SCANNER IS A COURTESY FILTER. THIS IS THE BOUNDARY."*
The implementation was built to that sentence rather than choosing its own.

**THE TRIGGER DECIDES *WHEN*. IT NEVER DECIDES *WHETHER*.** Every consequential check — armed,
tenant-enrolled, agent-in-service, kind-admitted, payload-recordable, unexpired, unconsumed,
right-tenant — is re-decided by the executor against freshly re-read rows, inside the spend's own
transaction. The scan re-implements none of them and hands across **a permit id and nothing else**,
though it holds the tenant in scope at that exact line.

**NO SCHEMA. NO MIGRATION. NO CLAIM STATE. NO LOCK. NO SECOND LEDGER.** Concurrency was already
settled by the released single spend — one conditional `UPDATE` whose row count is the verdict — so
a claim column would have been persistence invented to duplicate an authority that already works. A
PostgreSQL test races two scans over one permit and proves **one spend, one work item**, with the
trigger holding nothing.

**EXPIRY IS DERIVED, NEVER SWEPT**, and that is not theoretical: production holds a permit whose
stored `status` is `active` and whose `expires_at` passed hours earlier. A predicate without the
clock would rediscover it every tick forever. Discovery applies `expires_at > now()` in **the
database's clock** — the same predicate, column and clock the spend itself uses.

**The final Hobby cron slot is now consumed.** Two schedules exist, both hourly, each aimed at its
own ingress and carrying its **own** bearer secret — one credential for two doors would be one door.
Measured cadence is best-effort: ticks land on hour boundaries but not every hour.

**FIREWALL #14 WAS NARROWED, NOT WEAKENED.** It asserted that *nothing* triggered the executor,
which was true then and is not now. It now asserts the property it always meant: no page, component
or server action reaches machine execution; **no file under `src/app` names the executor at all** —
the admitted ingress included; exactly one module calls the executor and exactly one ingress calls
that module, both pinned by path; the ingress reads the request for one thing only; and the
deployment's schedules are pinned by value, so a third cron fails a test.

**Truth after this phase:** DESIGNED · IMPLEMENTED · TESTED · COMMITTED · PUSHED · DEPLOYED — yes.
**MIGRATION-APPLIED: yes. TENANT-AUTHORIZED: yes (TRH only). CRON CONFIGURED: yes.
ROOT-ARMED: no. AUTOMATIC DELIVERY PRODUCTION-ACCEPTED: no. PRODUCTION MACHINE EXECUTION this
phase: none** (still only RUNG 1's single accepted act). The trigger is scheduled and will find
**zero candidates** while no permit is outstanding, and would be **refused at the root control** if
one were.

---

### RUNG 2 — **AUTOMATIC MACHINE DELIVERY: PRODUCTION-ACCEPTED** · ROOT RETURNED TO DISARMED

On 2026-09-14 at **23:00:47.494Z** an hourly Vercel cron tick delivered one already-authorized
`record-work` permit to the released machine executor. **Nobody clicked Execute.** The full chain was
proved in order, each step separately, and the deployment was returned to its safe baseline
immediately afterwards.

#### THE CHAIN, WITH ITS EXACT IDS

| step | fact |
|---|---|
| Heby proposal | request `a56b1e02-36ef-4081-98c2-d168a26c5293`, `proposed_by_actor_type = agent` (`67f4460c…`) |
| model provenance | invocation `d7bcbd4c…`, transport **live**, `claude-haiku-4-5-20251001`, provider request `msg_011Cf47dxnRLwJZGaJZRsb6D`, 853 in / 89 out |
| Governance | decision `2d5c2db7…` / session `8a3f777a…`, `approve` / `action-authorized`, **human** `d5b496df…`, 22:41:07.971Z |
| permit | `a735df37-f4eb-424c-82ab-f148ea827496`, ttl 3600s, digest `9e3c7bc6…2898d0` |
| DISARMED refusal | scan found 1 candidate, executor refused `machine-execution-disarmed`, **nothing spent** |
| ARM | Director ceremony, version 2 → **3**, `updated_by NULL` |
| delivery | **23:00:47.494Z**, handoff `2f9b81c7-284e-4f17-83c7-1adef39fbbd8` |
| work | `5bee4e4e-a942-4478-8171-3fce74760f75` — "Turkish Rug House — ilk tam gözlem döngüsü tamamlandı", organization-level |
| replay | two further scans: `considered 0`, zero delta |
| DISARM | Director ceremony, version 3 → **4** |

#### WHAT THE EVIDENCE ACTUALLY PROVES

**THE TICK WAS THE PLATFORM'S.** A read-only poller observed `active`/work 4 at 23:00:30 and
`consumed`/work 5 at 23:01:01, with the spend stamped 23:00:47 — seventeen seconds past the hour
boundary. No executor call, no ingress call and no human action occurred in that window.

**THE SPLIT IN THE AUDIT IS THE WHOLE POINT.** `governance.action.permit.consumed` names a **human**
(`d5b496df…`) because a human's authority was spent; `work.recorded` names **system** `67f4460c…`
because a machine performed the act. The work row carries `created_by NULL` /
`created_by_type system` — **no human is named at the moment of the act, because none was present.**
Both rows committed at the same instant, in one transaction.

**ONE SPEND, ONE WORK ITEM, AND REPLAY CANNOT DUPLICATE EITHER.** Exactly one permit moved in the
entire acceptance window. Two further passes over the released delivery path, **while root was still
armed**, found zero candidates and changed nothing — `handoff_id` and `consumed_at` byte-unchanged.
The consumed permit is simply no longer discoverable; the executor was never reached.

**`action_execution_attempts` DID NOT MOVE, AND THAT IS CORRECT.** Its only writer is
`action-execution/execute-authorized-action.server.ts` — the EXTERNAL send ledger. Internal
`record-work` is owned by Organizational Work and records itself through `work_items` + `audit_log`.
Measured, not assumed: the count stayed at 1, still the 2026-08-31 external send.

#### FINAL MUTATION ACCOUNTING

```
work_items  4 → 5      audit_log 106 → 111     permits 4 → 5 (minted 1, spent 1)
decisions  20 → 21     sessions  20 → 21       requests 8 → 9
action_execution_attempts 1 → 1     migration ledger 54 → 54     observations 18 → 18
```

No schema change, no migration, no provider mutation, no tenant-policy mutation, no new execution
authority. Exactly two crons remain. TRH-25's observation ingress is healthy.

#### THE STATE THIS LEAVES BEHIND

```
ROOT MACHINE EXECUTION      DISARMED — version 4
TRH                         ENROLLED, revision 1, record-work
HEBUN AI / MULIFY           NOT ENROLLED
EFFECTIVE TRH REACHABILITY  refused — root-control-disabled
MACHINE-EXECUTABLE SCOPE    record-work ONLY
```

Re-read through the released composition after disarming: TRH refuses with **`root-control-disabled`**
(it passes the tenant gate and is stopped by the deployment's master stop) while Hebun AI and Mulify
refuse earlier with **`tenant-not-authorized`**. Two different words for two different reasons — the
isolation proof, unchanged by acceptance.

**ARMED IS A MOMENT, NOT A POSTURE.** Root was enabled for roughly twenty-two minutes, spanning one
delivery, and returned to `false` under a second Director ceremony. The organization's enrollment
survived it, because disarming a deployment is not withdrawing an organization's decision.

---

### 20.3 Continuity — released phases this page had not recorded, reconciled at `dd20b62d`

**This subsection repairs a navigation gap and rewrites nothing.** The phases below were released
and closed while this document's last edits recorded other work. Each one's closure record under
`docs/product-vision/runtime/` remains the authority for what it measured; this table is a pointer,
deliberately not a summary. States are copied from those records, not upgraded.

| Phase | Release | State (as its closure record states it) | Ledger | Closure record |
|---|---|---|---|---|
| **CGO-8** Prepared Content Review Legibility | `0a4daf2e` | RELEASED / PRODUCTION-ACCEPTED | unchanged | `hebun-cgo8-prepared-content-review-legibility-closure.md` |
| **CGO-9** Human-Reachable Hebun Preparation | `6d17d055` | RELEASED / PRODUCTION-ACCEPTED · zero schema, zero new action | unchanged | `hebun-cgo9-human-reachable-hebun-preparation-closure.md` |
| **MEDIA-1** Media Asset Authority | `288e5583` | RELEASED + PRODUCTION-SCHEMA-ACCEPTED | migration **56** | `hebun-media1-media-asset-authority-closure.md` |
| VPS Media Storage *(storage port beneath MEDIA-1)* | `68a5ed3e` | PRODUCTION-ACCEPTED, storage port level | unchanged | `hebun-media-vps-storage-production-closure.md` |
| **MEDIA-2A** OpenAI Live Image Transport (inert) | `f0aad238` | RELEASED + PRODUCTION-SCHEMA-ACCEPTED | migration **57** | `hebun-media2a-openai-live-image-transport-closure.md` |
| **MEDIA-2B** Controlled Live Image Generation | `7fcd1a6a` | RELEASED + PRODUCTION-ACCEPTED | no migration | `hebun-media2b-live-image-generation-closure.md` |
| **MEDIA-3** Per-Revision Media Asset Review | `2a065f82` | CLOSED — RELEASED + PRODUCTION-ACCEPTED | no migration | `hebun-media3-media-asset-review-closure.md` |
| **MEDIA-4A** Revision Media History | `598bf572` | CLOSED — RELEASED + PRODUCTION-ACCEPTED | no migration | `hebun-media4a-revision-media-history-closure.md` |
| **MEDIA-5** Reference Image and Editing | `0fd1dc67` | CLOSED — RELEASED + PRODUCTION-ACCEPTED | migration **58** | `hebun-media5-reference-edit-closure.md` |
| **CONTENT-COMPOSE-1** The Content Package | `23dca8a8` | CLOSED — RELEASED + PRODUCTION-ACCEPTED | migration **59** | `hebun-content-compose1-content-package-closure.md` |
| **CONTENT-GROUND-1** The Organization's Own Voice | `8a0bd395` (UI correction `92c3f5d7`) | CLOSED — RELEASED + PRODUCTION-ACCEPTED, one limitation recorded | no migration | `hebun-content-ground1-own-voice-closure.md` |
| **TENANT-ARM-1** Per-Organization External-Send Arming | `8816dfba` | tenant containment PRODUCTION-VERIFIED · **real external-send execution NOT VERIFIED / DEFERRED** | migration **60** | `hebun-tenant-arm-1-closure.md` |
| **PUBLISH-0** One Approved Image to Instagram | `f2005e84` (deployed at `3db976a6`) | **PRODUCTION ACCEPTED / CLOSED** — 53/53, one real publish (media id `18091512017663172`), read-back matched, TRH disarmed after | migrations **61, 62** | `hebun-publish-0-closure.md` |
| **MEDIA-SUPPLIED** Human-Supplied Images (third Media origin) | `72d28682` + Picker/`drive.file` correction `3db976a6` | RELEASED + PRODUCTION-ACCEPTED / CLOSED — admission 34/34 | migration **63** | `hebun-media-supplied-closure.md` |
| **MV-7** Generated Video Admission | `e36e143a` + host pin `0dcc73d6` + acceptance `c2905715` (deployed at `c2905715`) | **PRODUCTION ACCEPTED / CLOSED** — one real Higgsfield PixVerse V6 generation admitted (asset `c3eb1139`), connectivity DISABLED after | no migration (ledger 67) | `hebun-mv7-generated-video-admission-closure.md` |
| **VIDEO CONTENT CHAIN** Video in the Content Workflow | `fb1ed329` + acceptance fix `9ffd024c` (deployed at `9ffd024c`) | **PRODUCTION ACCEPTED / CLOSED** — existing MV-7 video `c3eb1139` played, APPROVED, selected, shown as "0 images · 1 video" by the authoritative package read; 0 generation POST, connectivity DISABLED | no migration (ledger 67) | `hebun-video-content-chain-closure.md` |
| **IMAGE → VIDEO** Video generated from an admitted image | `df94e78a` + acceptance prep `5a130086` (deployed at `5a130086`) | **PRODUCTION ACCEPTED / CLOSED** — one real Higgsfield PixVerse V6 image-to-video generation (invocation `a0d5ba5d`) on a SYNTHETIC supplied source (`3f7b9e66`), admitted as `ad4978da` with MEDIA-5 lineage; connectivity DISABLED after; then Director-reviewed APPROVED and selected in rev 3 through the existing VIDEO CONTENT CHAIN (package 0 images · 2 videos, NOT READY on copy only); not published; price UNKNOWN | no migration (ledger 67) | `hebun-image-to-video-closure.md` |
| **HEBY MEDIA ORCHESTRATION** HEBY-MEDIA-1…4 (read → recommend → prepare → observe) | `3328a7f0` · `e36ac1d5` · `851d86b0` · `41f7087a` | **CLOSED** — read-only production acceptance: draft `57b57106` rev 3 → `use-existing` [`ad4978da`, `c3eb1139`] → prefill `satisfied` → next step `media-complete` (package not ready on `copy-unreviewed`, outside media); zero production mutation; Heby performs no mutation | no migration (ledger 67) | `hebun-heby-media-orchestration-closure.md` |
| **YOUTUBE-WRITE-1** Authenticated YouTube Channel Identity | `ba64d4a0` (deployed `dpl_9PMJgzcsg2mXrRsZHELCn3MuHg7S`) | **PRODUCTION ACCEPTED / CLOSED** — TRH `google-workspace` connection (`hebuntech@gmail.com`) granted `youtube.readonly`; `google.youtube.channel.identity.read` AVAILABLE; one real read → `one-channel` "Hebun Tech" `UCqTzRYJBwFsITzxFuqx6YQw`; nothing bound or persisted; upload/publish NOT AVAILABLE; TRH `drive.file` grant replaced by this consent (existing never-merged upgrade doctrine) · **AMENDED:** that read ran in the TRH tenant with Hebun's account — a real reader acceptance under the wrong organizational context, never bound; final acceptance per tenant recorded in §6 of the closure | no migration (ledger 67) | `hebun-youtube-write-1-channel-identity-closure.md` |
| **GOOGLE-CAPABILITY-SCOPE-REPAIR-1** One Google grant per capability family | `bda53bc9` (superseded in part) + `940a5370` (deployed `dpl_6ABcUS6A6Rrez9tEKjrcvUb4Jibw`) | **PRODUCTION ACCEPTED / CLOSED** — Google refused `drive.file` + `youtube.readonly` in one request (400 invalid_request, reason undocumented), so YouTube got its own `google-youtube` connection under the same authorities; both tenants now hold Drive (`google-workspace`) and YouTube (`google-youtube`) independently: Hebun AI → `hebuntech@gmail.com` → Hebun Tech `UCqTzRYJBwFsITzxFuqx6YQw`; TRH → `turkishrughouseist@gmail.com` → Turkish Rug House `UC5Yf5U_YOKR0K38tWF82kjA`; all four capabilities AVAILABLE; upload/publish NOT AVAILABLE | no migration (ledger 67) | `hebun-google-capability-scope-repair-1-closure.md` |
| **YOUTUBE-WRITE-2** One Governed Upload to the Organization's Own Channel | `e9a715cd` + harness pin `4779b92f` (deployed `dpl_H1CXB656UGrDzkhfdo1Wi6CNk1n1`) | **REAL-PROVIDER PRODUCTION ACCEPTED / CLOSED** — `publish-youtube-video` through proposal → Governance → digest-bound permit → `executeAuthorizedAction` under TENANT-ARM-1; TRH package `e6c38ea3@2` (video `3793184a`, 791137 B, SHA `05e3e384…0b02`) uploaded once PRIVATE to Turkish Rug House `UC5Yf5U_YOKR0K38tWF82kjA`: request `9232af76`, permit `85b8a5f7` consumed, attempt `3f53e7d5` accepted, video `Rlp-bPNHXkw`; read-back processed / private / authorized channel; TRH disarmed rev 6. Public/unlisted NOT proven (unverified Google project); no durable processing state | migration **68** (CHECK widen; ledger 68) | `hebun-youtube-write-2-governed-private-upload-closure.md` |
| **HEBY-CONTENT-OPS-1** Supplied Video → YouTube | `0308f020` | **REAL-PROVIDER PRODUCTION ACCEPTED / CLOSED** — supplied originals reviewable, selectable into their own draft and carried by the Content Package with `origin`; TRH Drive MP4 `0e32a72d` (2938150 B, SHA `84f54644…c8fe`) admitted → MEDIA-3 accepted `7d074995` → selected into `bd3ab228@2` (human-authored) → copy accepted `83619d9d` → package READY → request `ba731823` → approval `8d25ac0a` → permit `87febc3c` consumed once → attempt `dfeef4d4` accepted, video `DQr18fVuevM` PRIVATE on `UC5Yf5U_YOKR0K38tWF82kjA`; read-back processed / succeeded / private / authorized channel; TRH disarmed rev 8. No automatic intake, no public/unlisted, no Heby publishing, DATA-USE unresolved | no migration (ledger 68) | `hebun-heby-content-ops-1-supplied-video-youtube-closure.md` |

**Authored migration ledger at this baseline: 60**, last
`20260923071401_tenantarm1_tenant_external_send_authorization`. The production ledger is a separate
measurement owned by each closure record and is not re-asserted here.

**Continuity extended at `3db976a6` (2026-09-25).** The PUBLISH-0 and MEDIA-SUPPLIED rows were added
after the table above was reconciled. Authored and production migration ledger: **63**, last
`20260925055841_media_supplied_origin`, as measured by those two closure records. TENANT-ARM-1's
deferred item — a permitted send, under an armed tenant, reaching a real destination — is now met
for `publish-instagram-media` by PUBLISH-0; TENANT-ARM-1's own record stays as written. After
PUBLISH-0, Turkish Rug House external-send is **refused** (`tenant-arming-withdrawn`, rev 4); the
deployment root stays enabled and `machine-internal-execution` stays disabled. Supplied media enters
only through Google Picker + `drive.file` (§12B); `drive.readonly` is not part of the accepted path.

**Continuity extended at `c2905715` (2026-09-27).** The MV-7 row was added after the table above was
reconciled. The media video phases before it (MV-1 … MV-6, `eba4d378` … `a0b177b9`, migrations
**64 → 67**) have no closure record under `docs/product-vision/runtime/` and are not rowed here; this
note does not assign them a state. Production migration ledger: **67**, as measured by the MV-7
closure record. MV-7 proves one real Higgsfield generation and its admission into Media through an
operator harness; it claims no automatic Heby video orchestration, no route- or action-triggered
generation, no image-to-video, no YouTube publish, no always-on connectivity and no Vercel production
provider credential. `higgsfield-video-generation` is **DISABLED** (version 2) after acceptance.

**Continuity extended after `2be01616` (2026-09-27).** The Director SELECTED **VIDEO CONTENT CHAIN**
as MV-7's successor: a generated video enters the SAME review (MEDIA-3), selection
(CONTENT-COMPOSE-1) and Content Package the images use, and a human can request text-to-video through
the MV-4 lifecycle, observe it, and admit it through MV-7 — no second authority, no migration. Its row
above now reads PRODUCTION ACCEPTED / CLOSED (closure record `hebun-video-content-chain-closure.md`;
the implementation record stays as historical evidence). Supplied video remains outside review and
selection, exactly as supplied images are (MEDIA-SUPPLIED) — an open Director decision. **IMAGE → VIDEO** (an admitted image as the
source of a Higgsfield image-to-video generation) is recorded as the intended NEXT Media capability
after this program and the next Director selection candidate; it is **not selected, not authorized
and not implemented** by this note.

**Continuity extended after `243e9835` (2026-09-27).** The Director SELECTED **IMAGE → VIDEO**. Gate
decisions: source delivery through Higgsfield's documented upload (the Hebun store stays private,
no Hebun read grant to the provider); first acceptance on a SYNTHETIC image only — real company or
customer images are NOT authorized for this provider path (Higgsfield Terms §4.4, training use absent
an Enterprise Agreement); estimate calls not made because their non-billability is undocumented. Its
row above stayed IN PROGRESS until a Director-approved real-provider ceremony and its closure record.

**Continuity extended after `5a130086` (2026-09-27).** The Director performed the one authorized
IMAGE → VIDEO production acceptance through the operator harness: exactly one generation POST (plus one
upload preparation and one presigned PUT), admitted by MV-7 as `ad4978da` with
`source_media_asset_id` = the synthetic supplied image `3f7b9e66`. Its row above now reads PRODUCTION
ACCEPTED / CLOSED (closure record `hebun-image-to-video-closure.md`; the implementation record stays as
historical evidence). `higgsfield-image-to-video` and `higgsfield-video-generation` are both
**DISABLED** (version 2). Production ledger **67**, unchanged. Price UNKNOWN. **Real TRH, company or
customer images remain NOT AUTHORIZED** for this path until the Higgsfield §4.4 data-use / Enterprise
Agreement question is explicitly resolved. The Director then took `ad4978da` through the existing
VIDEO CONTENT CHAIN: MEDIA-3 review APPROVED, selected in revision 3; the authoritative package reads
0 images · 2 videos, both approved, NOT READY solely on `copy-unreviewed`. Nothing was published.

**Continuity extended after `2d9401c0` (2026-09-28).** The Director accepted discovery decision B for
**HEBY MEDIA ORCHESTRATION**: a narrow read-and-recommend layer, no new authority. Four phases
(HEBY-MEDIA-1…4) gave Heby a `content-media` source class, a pure deterministic media-choice
evaluator, an ephemeral human-gate prefill (selection only) and a pure next-step observation. Heby
reads, recommends, prepares and observes; every mutation stays with the existing human gates and
writers. Media orchestration stops at `media-complete`; copy review, Governance and publishing are
outside it. Its row above reads CLOSED (closure record `hebun-heby-media-orchestration-closure.md`).
Generation stays non-actionable (price unknown on every path; image-to-video data use unresolved).

**Continuity extended after `515e559e` (2026-09-28).** The Director chose YOUTUBE WRITE before
data-use/provenance. **YOUTUBE-WRITE-1** added one read capability to the existing Google OAuth
connection authority and was production-accepted: YouTube names one channel, "Hebun Tech"
(`UCqTzRYJBwFsITzxFuqx6YQw`), for TRH's grant. Its row above reads CLOSED (closure record
`hebun-youtube-write-1-channel-identity-closure.md`). A channel seen is not a channel bound; no
upload scope, upload path or publish exists. **YOUTUBE-WRITE-2 is NOT STARTED.**

**Continuity extended after `4059a176` (2026-09-28).** Granting YouTube on the single Google
connection had dropped TRH's `drive.file`, and Google then refused both families in one request.
**GOOGLE-CAPABILITY-SCOPE-REPAIR-1** gave YouTube its own `google-youtube` connection under the same
Integration and credential authorities (`940a5370`, no schema). An organizational audit also showed
that YOUTUBE-WRITE-1's accepted read had run in the TRH tenant with Hebun's account; its closure is
amended, not rewritten. Final state: each tenant holds Drive and YouTube on separate connections, TRH's
YouTube on TRH's own account and channel. Its row above reads CLOSED (closure record
`hebun-google-capability-scope-repair-1-closure.md`). **YOUTUBE-WRITE-2 is NOT STARTED.**

**Continuity extended after `bf27f446` (2026-09-28).** **YOUTUBE-WRITE-2** added the third external
kind, `publish-youtube-video`, to the existing PUBLISH-0 chain (`e9a715cd`, migration 68) and was
production-accepted with one real PRIVATE upload of TRH's ready Content Package video to TRH's own
channel (video `Rlp-bPNHXkw`), read back as processed and private; TRH was disarmed afterwards. The
acceptance also opened the `/operations` video application door in production (Vercel transport +
key configured permanently; `higgsfield-video-generation` stays the OFF-by-default gate). Its row
above reads REAL-PROVIDER PRODUCTION ACCEPTED / CLOSED (closure record
`hebun-youtube-write-2-governed-private-upload-closure.md`). Public/unlisted publishing, Google
project verification and a durable processing lifecycle are NOT built or proven.

**Continuity extended after `0308f020` (2026-09-28).** **HEBY-CONTENT-OPS-1** closed the open
decision recorded after `2be01616`: supplied media is no longer outside review and selection. A
supplied original goes through MEDIA-3 review, is selectable into its own draft, and the Content
Package carries its `origin`; derivatives stay outside. One human-supplied Drive MP4 was taken through
that chain and uploaded once PRIVATE to Turkish Rug House's channel (video `DQr18fVuevM`); TRH was
disarmed again (rev 8). Its row above reads REAL-PROVIDER PRODUCTION ACCEPTED / CLOSED (closure record
`hebun-heby-content-ops-1-supplied-video-youtube-closure.md`). Automatic Drive intake, folder
monitoring, public/unlisted publishing, Heby-initiated publishing and external-AI data use are NOT
built or authorized.

```
POINTER               != SUMMARY
PRODUCTION-ACCEPTED   != COMPLETE (no such phase state exists here)
PREPARED / GENERATED  != APPROVED != PUBLISHED != SENT
TENANT ARMED          != SENT
```

---

### 20.4 Agent Workforce — Recorded Direction

**RECORDED DIRECTION · NOT SELECTED · NOT IMPLEMENTED.** This records the outcome of a read-only
reconciliation of proposed agent and workforce capabilities against repository reality at
`dd20b62d`. It selects no program, opens no milestone, assigns no phase number, creates no
authority and authorizes no implementation. **APF is not selected and not opened by this section.**

```
RECORDED DIRECTION   != SELECTED PROGRAM
DEPARTMENT           != AGENT
CAPABILITY           != AGENT
DOMAIN               != AGENT
SEEDED CATALOG       != WORKFORCE
AGENT CAPABILITY     != AUTHORIZATION != EXECUTION != SUCCESS
```

#### The boundaries this direction preserves, unchanged

- **Hebun is the operating system; agents are workforce running on it.**
- **Heby remains the coordination interface, not a privileged supervisor.** Its released identity
  contract is read-only, it cannot select or delegate to an agent today, and **Heby must never be
  AUTHORIZER and EXECUTOR for the same consequential act** (see *Heby Controlled Autonomy* above).
  The durable agent row named "Heby" is a separate fact from the interface
  (`hebun-era3-agents-architecture-discovery.md` §3).
- **Governance remains the consequential authorization authority.** The human-only CHECKs on
  decision, approval and permit are untouched by anything recorded here.
- **Work, Knowledge, Integrations and the execution authorities** (`action-authorization`,
  `governed-internal-action`, `action-execution`, `action-execution-live`, the machine-delivery and
  standing-issuance triggers) **remain the owners they are.** Providers never become authorization
  authorities.
- No duplicate runtime, memory, knowledge, work, governance or execution system is implied.

#### The reconciled model

```
Hebun OS
  → OSA Departments                       (Organization Structure Authority — released)
    → a small number of durable, mandate-bounded agents
                                          (Agent Identity + Agent Mandate — released)
      → reusable capabilities             (owned by their existing authorities)
```

The test for whether something is an **agent** is the one the Era III agents discovery already
applies (§9 of that record): it needs its own human-owned name, its own Governance-decided proposal
ceiling, and its own retirement. **Something that needs only different data or a different prompt is
a capability, not an agent.** A domain is a **department** whose work may be carried by an agent; it
is not itself one.

#### Measured since the Era III agents discovery (at `dd20b62d`)

| Fact | Then | Now |
|---|---|---|
| `AGENT_ORIGINABLE_ACTION_KINDS` | `["send"]` — two mandates could not differ | `["send", "record-work"]` — mandates **can** differ |
| Departments | dead schema, zero writers | OSA-1…4 released |
| Internal governed act | none | GIA-1 `record-work`; RUNG 1 / 1.5 / 2 production-accepted |
| Second identity per tenant | refused `agent-identity-already-exists` | **still refused** |
| Proposer / authorship with >1 agent | refused `ambiguous-durable-agent-identity` | **still refused** (both seams) |
| Delegation authority | none | **still none** |
| Permission / policy authority | UNAVAILABLE | **still UNAVAILABLE** |

The blocker APF-0 found (identical ceilings) is measured removed; the **motive** — a real
same-tenant need for a second agent — is not yet measured. APF stays **RECOMMENDED / DEFERRED (C)**.

> **Superseded in part — reconciled at `f9ae3b4c` (2026-10-17).** The table above is the measurement
> at `dd20b62d` and is kept as such. Since then: `AGENT_ORIGINABLE_ACTION_KINDS` is `["send",
> "record-work", "set-work-declared-state"]` (WORK-UPDATE-V1); a second identity per tenant is **no
> longer refused** — each registration is a Governance decision (AP-1); proposer and authorship
> selection are **explicit** — more than one in-service agent refuses only when no agent is chosen
> (AP-1, AP-5A); APF-1, APF-3 and APF-5 were released and WF-1…WF-4 production-accepted; agent work is
> bounded by work-domain responsibility (AP-4A/B); retirement, suspension and reactivation are
> Governance decisions (L-1b, L-2b). Delegation and permission/policy authority are still absent. The
> current program state is §20.5.

#### Capability and domain directions — classified, not declared as agents

| Direction | Classification | Existing home | Shape |
|---|---|---|---|
| **Research** | PARTIALLY COVERED | backlog 01; Phase 17 (design) | capability — reads and answers, proposes nothing |
| **Content** | PARTIALLY COVERED — largely delivered | CGO-1…9, CONTENT-COMPOSE-1, CONTENT-GROUND-1 (§20.3) | capability of an existing agent; a separate agent is REDUNDANT |
| **Social** | PARTIALLY COVERED | Social Intelligence (§20.2) | intelligence surface; publishing is TOO EARLY |
| **Growth** | PARTIALLY COVERED | TRH-20; Growth & Commerce Engine (future investigation) | capability within a department; TOO EARLY as an agent |
| **SEO** | NEW EXTENSION (capability) · DEFER | no provider; seeded entry is fiction | provider read capability under the onboarding standard |
| **Creative** | PARTIALLY COVERED — largely delivered | MEDIA-1…5 (§20.3) | capability; a separate agent is REDUNDANT |
| **Analytics** | PARTIALLY COVERED | Social Intelligence, E2-7, agent evaluation | intelligence layer; a separate agent is REDUNDANT |
| **Performance Marketing** | TOO EARLY / DEFER · as a budget-holding agent **ARCHITECTURALLY CONFLICTING** | Growth & Commerce Engine *Spend Authority* | see below |
| **Email / CRM** | PARTIALLY COVERED (one governed send, TENANT-ARM-1) · CRM TOO EARLY / DEFER · bulk sending CONFLICTING until recipient-class authority and delivery truth exist | R3R, action-execution-live, GDR (deferred) | capability + future provider |
| **Digital Product Factory** | PARTIALLY COVERED across registers · TOO EARLY / DEFER as a whole | Personal Enterprise Mode, Innovation Intelligence, Creator Business Engine, Growth & Commerce Engine | see below |
| **Sales** | ALREADY PLANNED (architecture, Phase 18) · runtime TOO EARLY / DEFER | Sales Intelligence | department + capabilities |
| **Customer Success** | ALREADY PLANNED (architecture, Phase 18) · TOO EARLY / DEFER | Customer Success Intelligence | department + capabilities |
| **Finance / Revenue Intelligence** | ALREADY PLANNED as composition · as an authority REDUNDANT / CONFLICTING | Finance Intelligence; Revenue Intelligence ownership decision | see below |
| **Engineering / QA / DevOps / IT** | PARTIALLY COVERED (GitHub read seam) · execution TOO EARLY (behind permission authority) · a Security authority CONFLICTING | Phase 17; Platform & Technology Intelligence; Program V; Program VII | capability; see Security below |

**Performance Marketing.** **No agent receives autonomous budget authority.** Connecting an
advertising provider grants no ability to spend. Future paid-media execution requires a **separate,
bounded spend-permit authority and design**, taken through its own discovery and Director gate.

**Digital Product Factory.** A future **business-engine composition and admission candidate** under
*Admitting a New Business Engine* in `future-architecture-backlog.md`. It is **NOT a new authority**
and **NOT automatically a standalone agent**; Personal Enterprise Mode keeps product meaning.

**Finance.** Finance and Revenue Intelligence are **intelligence and composition**. They **must not
become ledger authority**, and the ledger does not adopt their estimates.

*Post-classification note (`3db976a6`, 2026-09-25):* the table above was classified at `dd20b62d`.
Since then PUBLISH-0 released and production-accepted one governed Instagram image publish (§20.3).
That changes the **Social** row's "publishing is TOO EARLY" only to this extent: one human-approved,
permit-bound publish action exists. It selects no Social program and no agent.

**Security.** **Do not create a Security Agent or Security Sentinel authority.** §7 stands: Security
is a cross-cutting constraint that owns no truth.
Secure Content Ingestion (§13.1.1, **PLANNED · NOT IMPLEMENTED**) is a cross-cutting dependency of
any future agent platform: an agent gains no trust in content because it can retrieve it.

> **SECURITY-AGENT-D1 (Director, 2026-10-27).** The prohibition above stands unchanged. A specialist
> agent for security **planning** is not a Security Agent authority: it is an identity, a mandate and a
> work domain on released authorities, like the Content Agent, and it prepares internal drafts only —
> from the person's instruction and ratified Knowledge, under human review and Governance. It holds no
> security truth, scans nothing, touches no system, reads no audit log and no unconnected security
> data. Nothing is created by this note. Record: `hebun-security-agent-d1-decision.md`.

> **SECURITY PRODUCT STRATEGY (Director, 2026-10-29).** Hebun Internal Security and Hebun Security Cloud are
> recorded as planned product areas in §13.4. They change nothing above: no Security Agent or Sentinel
> authority; a security specialist keeps the SECURITY-AGENT-D1 shape; nothing is created by this note.

**Autonomous evolution.** **Do not create another Observe → Learn runtime.** The chain already has
owners: provider observation, derived intelligence, origination, proposal, human Governance
decision, permit-bounded execution, outcome observation and the SIA pre-application loop. **Future
autonomy extends the existing Hebun authority and runtime seams** — the RUNG ladder above — and never
runs beside them. "Decide" stays human.

#### Proposed sequencing — **NOT SELECTED**

Recorded as navigation only. No step is selected, opened, numbered or authorized, and each requires
its own Director decision taken from measured reality:

```
APF-0 re-gate
→ explicit agent selection
→ second durable identity ceremony
→ same-tenant multi-agent acceptance
→ department-scoped workforce
→ additional intelligence capabilities
→ separately governed publishing / spend / provider authorities
→ Digital Product Factory admission
→ eventual RUNG 3 prerequisites
```

#### What must not be added

A seventh product line or eighth workspace · an Agent Registry or Agent Runtime Foundation as
previously rejected · promotion of `features/agents/mock.ts` or the placeholder `agent-runtime`,
`orchestration`, `agent-crud`, `task-planning` modules · an `agent_assignments` or recommendation
authority · ephemeral sub-agents · model-based agent selection as authority · activation of dead
schema (`tasks`, `workflows`, `goals`, `missions`, `permissions`, `agents.authority_ceiling`) merely
because it exists.

**This section takes no program decision and authorizes no implementation.**

### 20.5 Agent Platform — program state, reconciled at `f9ae3b4c`

Navigation only. Each row points to the record that owns the state; this table grants none. The
program record is `hebun-agent-platform-phase0-design-gate.md` (AP-0, Director 2026-10-07). States are
copied from each record's own status line or §16.1 contract; where no record measured production,
none is claimed. Reconciled by `hebun-ap5-entry-reconciliation-closure.md`.

| Phase | What it established | State (as its record holds it) | Record |
|---|---|---|---|
| APF-1 | Agent containment | released (status line: "RELEASE APPROVED … Released") | `hebun-apf1-agent-containment.md` |
| APF-3 | Narrow agent origination (`record-work` arm) | CLOSED / PRODUCTION-ACCEPTED | `hebun-apf3-narrow-agent-origination.md` |
| APF-5 | Egress continuity | CLOSED / PRODUCTION-ACCEPTED | `hebun-apf5-egress-continuity.md` |
| WF-1 … WF-4 | Origination recommendation, capability truth, Knowledge-grounded record-work, continuing authority at spend | CLOSED / PRODUCTION-ACCEPTED (each) | `hebun-wf1-…`, `hebun-wf2-…`, `hebun-wf3-…`, `hebun-wf4-…` |
| AP-0 | Program design gate; sequence AP-1 … AP-5 | DESIGN GATE RECORDED | `hebun-agent-platform-phase0-design-gate.md` |
| AP-1 | Multi-identity genesis as a Governance decision; explicit proposer/authorship selection; migration 74 | CLOSED / PRODUCTION-ACCEPTED for Agent #1 compatibility; plurality **not** production-exercised | `hebun-ap1-plurality-foundation.md` |
| AP-2 | Agent placement (Organization Authority) | CLOSED / PRODUCTION-VERIFIED | `hebun-ap2-agent-placement.md` |
| AP-3 | Per-tenant × class daily AI dispatch safety cap (model 50, media 5) | DEPLOYED; acceptance OPEN | `hebun-ap3-dispatch-safety-cap-closure.md` |
| AP-4A | Work domains and mandate responsibility (migration 75) | released and in production by ledger (see its reconciliation note); Release A acceptance not recorded | `hebun-ap4a-work-domain-foundation.md` |
| AP-4B | Strict agent work eligibility | CLOSED / PRODUCTION-ACCEPTED (scoped) | `hebun-ap4b-strict-work-eligibility.md` |
| AP-5A | Named-agent selection across preparation, media, `/approvals`, origination | DEPLOYED; acceptance OPEN | `hebun-ap5a-plurality-readiness-closure.md` |
| L-1a | One in-service rule; approval refuses a proposer out of service | DEPLOYED; acceptance OPEN | `hebun-l1a-agent-in-service-closure.md` |
| L-1b | Retirement as an `agent-lifecycle` Governance decision (migration 76) | DEPLOYED; acceptance OPEN | `hebun-l1b-agent-lifecycle-governance-closure.md` |
| L-2a | Service status truth (in-service / suspended / retired / indeterminate) | DEPLOYED; acceptance OPEN | `hebun-l2a-service-status-truth-closure.md` |
| L-2b | Suspend and reactivate; liveness re-checks at spend, issuance and egress | DEPLOYED; acceptance OPEN | `hebun-l2b-agent-suspension-closure.md` |
| CONTENT-AGENT-2 | Revise a prepared draft from its review change request | DEPLOYED; acceptance OPEN | `hebun-content-agent-2-closure.md` |
| **AP-5** | **Same-tenant two-agent production acceptance (distinct mandates)** | **NOT STARTED** — entry contract recorded; criteria A1–A15 PROPOSED, NOT APPROVED | `hebun-ap5-two-agent-acceptance-contract.md` |

**Sequence drift, recorded.** AP-0 planned AP-4 as "Agent #2 action kind design gate"; the delivered
AP-4A/B is the work-domain responsibility dimension instead. No Agent #2 action kind was designed, so a
second agent today can hold only existing kinds.

**Remaining production acceptance gaps before AP-5 can close** (owners in §22): no second agent has
ever been registered in production; no production surface has rendered an agent chooser; the
work-state affordance chooser is deployed (`WORK-UPDATE-AGENT-SELECTION-1`, CLOSED 2026-10-17,
`dpl_9XejFBF38W1utxNs7bmdmWASXvYh`) but has never rendered in production; agent out-of-responsibility
refusal and agent proposal approve → permit → spend are test-only (AP-4B); retirement, suspension and
reactivation have never run in production; the full suite baseline is red
(`EHO-1-RED-SUITE-BASELINE-1`).

**First implementation target — DESIGN PROPOSAL, NOT APPROVED:** tenant Hebun AI, Agent #1 the
existing Heby identity, Agent #2 an Engineering-focused candidate holding `record-work` only. Agent #2
is not created, no mandate is changed and no ceremony is selected
(`hebun-ap5-two-agent-acceptance-contract.md` §6).

> **Superseded in part — AP-5 (2026-10-18).** The table and the three paragraphs above are the
> reconciliation at `f9ae3b4c` and are kept as such. Since then AP-5 reached **PRODUCTION-ACCEPTED**
> (Director Decision 3, 2026-10-18): Engineering Agent `670a6889…` was registered beside Heby in tenant
> Hebun AI with mandate `{record-work}`, Engineering only; the two-agent chooser rendered in production;
> one Engineering Agent proposal was approved, permitted and executed by the Director. Evidence classes,
> the A7 composite interpretation and the open risks are as that record holds them:
> `hebun-ap5-two-agent-production-acceptance-closure.md`, §21, §22. No other row above changes state.
>
> **AP-6a (2026-10-18).** The next §20.4 step, department-scoped workforce, was opened by the Director
> as an architecture review (AP-6). Only **AP-6a** is closed: the Engineering Agent was placed in
> Engineering through the existing AP-2 writer and `/agents`, **PRODUCTION-ACCEPTED** with 8/8
> before/after invariants. Placement still grants nothing; no agent was executed; **AP-6b**
> (department-scoped authority) is **NOT IMPLEMENTED** — design only, behind its own Director
> decision. Record: `hebun-ap6a-engineering-agent-placement-closure.md`. The `/approvals` rationale
> label (AP5-APPROVALS-RATIONALE-LABEL-1) was fixed and deployed with that record in `87274f2c`
> (`dpl_EJgAdNHV…`); a non-Heby name in the live heading is test-verified only.
>
> **AP-6b (2026-10-18): DEFERRED — implementation not justified.** No placement-aware authorization
> is authorized; mandates and responsibilities stay authoritative; current controls do not guarantee
> department isolation in a multi-department tenant, and no approved policy asks for it. Reopen only on
> a concrete department-scoped policy or demonstrated requirement; neither a mandate-based nor a
> placement-based restriction is pre-approved. Record: `hebun-ap6b-placement-aware-authorization-decision.md`.

> **Priority — Director, 2026-12-27: agent coordination (Agent Execution & Orchestration) comes first.** Voice, interface
> work and the rest of Experience 2.0 are deferred, not dropped. AGENT-TASK-GRANT-1 is the first step: a person permits
> one agent, on one work item, to have named records sent to the model. It is verified locally and not released. TEST-1,
> the first real multi-agent work test, is paused, not ended; it waits for the release and for ATG1-TEST1-COUNT-1. The
> step after that, preparing an accepted result for the next agent, is **not approved**. Record:
> `hebun-agent-task-grant-1-closure.md`, §21, §22.
>
> **Director, 2026-12-28.** Both later steps were approved and built: AGENT-WORK-PACKAGE-1, then HEBY-COORDINATOR-1, where
> one goal becomes a chain of agent tasks a person approves. Next is TEST-2: Heby runs the agent team without Claude
> coordinating it. It waits for the approval and release of HEBY-COORDINATOR-1. Record: `hebun-heby-coordinator-1-closure.md`.
>
> **Director, 2026-12-28, during TEST-2.** HEBY-COORDINATOR-1 is released and accepted, and TEST-2 started. It is **paused**:
> the proposed plan was taller than the screen and could not be scrolled, so its last task and its buttons were out of reach.
> That fault alone is corrected now. **After agent coordination is complete, the Heby interface is redesigned with the way
> ChatGPT is used as the reference.** Until then there is no wide design change to Heby. The redesign has no scope, date or
> design yet; it is a later part of Experience 2.0, not a new program.
>
> **Director, 2026-12-29 — autonomous coordination stage.** TEST-2 also showed that Heby plans without knowing which agents
> exist: it names a kind of work, and Hebun looks for an agent afterwards. In TEST-2 one task therefore got no agent. The
> repair is small: Heby names three kinds, best first, and Hebun uses the first one the organization has. **The long-term
> goal is that Heby safely knows what the organization's agents can do and distributes tasks by it.** It belongs to a later
> stage, autonomous coordination, which is not selected, designed or approved. Today no agent, role or work domain is sent to
> the model for planning. Sending any of it is a data-use decision of its own, and a person still approves every plan.
>
> **Director, 2026-12-29 — TEST-2 closed.** Coordination partial, quality of the work failed; both are scored separately from
> now on. The next phase is one package with three aims: an agent delivers the concrete result its task asks for; the check of
> action claims judges meaning and context without weaker safety; and what is handed to the next agent is checked against its
> task. The plan waits for approval; nothing is built. The interface redesign stays deferred. Record:
> `hebun-heby-coordinator-1-closure.md`, §22.
>
> **Director, 2026-12-29 — TASK-OUTPUT-1 approved for local development.** Conditions: safety and quality are judged apart and
> no person can override a safety refusal; the check counts in the task budget and in the performance record; tests in Turkish
> and English; before TEST-3 the approved Knowledge about what agents can do is checked, without wider data access. It is built
> locally. The paid measurement, the release and TEST-3 each wait for their own approval. Record:
> `hebun-task-output-1-closure.md`, §22.
>
> **Director, 2026-12-30 — TASK-OUTPUT-1 goes on with a controlled exception.** Three measurements with the real model: every claim of
> the last one was caught, but 17 of 20 harmless long drafts passed where 18 were required. The criterion stays recorded as not met.
> No safety rule is loosened and no further synthetic measurement is made; real tasks in TEST-3 are the next evidence. Production
> waits for its own approval.

---

### 20.6 Review and publication rules — Director, 2026-12-22

- **Codex is an optional second opinion, not an acceptance gate.** The deciding review is a separate, fresh-context,
  read-only Claude reviewer; whoever implemented a change never accepts it. Acceptance = automated checks + no open
  P0/P1 in that review + the Director. Earlier Codex P0/P1 findings stay binding.
- **GitHub Team is not a step of any plan.** This repository stays public on the free plan; what is pushed here is
  published. Security detail, production identifiers and personal data belong in a private place.
- Lessons, evaluation sets and skill drafts of the Knowledge & Learning Engine live in a private repository and are
  never copied here.

---

## 21. Phase Closure Index — Closure Contract v1

Navigation only (§9: `ROADMAP NAVIGATION != RELEASE LEDGER`). One row per closure record that carries
the §16.1 contract. The state column copies the record and is changed only on a real state transition.
Phases closed before §16.1 are reached through §20.3 and their own records; they are not re-listed or
re-graded here.

| Phase | Reached state | Closure record |
|---|---|---|
| PHASE-A-DEVELOPMENT-CONTINUITY | DEPLOYED | `docs/product-vision/runtime/hebun-phase-a-development-continuity-closure.md` |
| PHASE-B1-KNOWLEDGE-PRESERVATION | VERIFIED | `docs/product-vision/runtime/hebun-phase-b1-knowledge-preservation-closure.md` |
| HEBY-NL-ACTION-PLANNING | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-nl-action-planning-closure.md` |
| HEBY-AI-PLANNING-PHASE-1 | DESIGN ONLY | `docs/product-vision/runtime/hebun-heby-ai-planning-phase1-closure.md` |
| EAI-OPERATIONAL-RECORD-1 | VERIFIED | `docs/product-vision/runtime/hebun-eai-operational-record-contract-closure.md` |
| HEBY-OPERATIONAL-PLANNING-PROJECTION-1 | VERIFIED | `docs/product-vision/runtime/hebun-heby-operational-planning-projection-closure.md` |
| HEBY-AI-PLAN-OUTPUT-CONTRACT-1 | VERIFIED | `docs/product-vision/runtime/hebun-heby-ai-plan-output-contract-closure.md` |
| HEBY-AI-PLAN-RUNTIME-1 | VERIFIED | `docs/product-vision/runtime/hebun-heby-ai-plan-runtime-closure.md` |
| EAI-WORK-PLANNING-AUTHORIZATION-1 | VERIFIED | `docs/product-vision/runtime/hebun-eai-work-planning-authorization-closure.md` |
| EAI-WORK-PLANNING-CEREMONY-1 | VERIFIED | `docs/product-vision/runtime/hebun-eai-work-planning-ceremony-closure.md` |
| HEBY-AI-PLAN-PRODUCTION-ACCEPTANCE-1 | DEPLOYED | `docs/product-vision/runtime/hebun-heby-ai-plan-production-acceptance-closure.md` |
| HEBY-PLAN-DELEGATION-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-plan-delegation-1-closure.md` |
| WORK-UPDATE-V1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-work-update-v1-closure.md` |
| HEBY-GROUNDED-CONVERSATION-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-grounded-conversation-1-closure.md` |
| HEBY-CONVERSATION-CONTINUITY-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-conversation-continuity-1-closure.md` |
| HEBY-OBSERVED-PERFORMANCE-READ-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-observed-performance-read-1-closure.md` |
| HEBY-PERFORMANCE-COMPARISON-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-performance-comparison-1-closure.md` |
| EAI-HISTORY-ORIGIN-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-eai-history-origin-1-closure.md` |
| PHASE-B2-PRIMARY-TREE-RECONCILIATION | VERIFIED | `docs/product-vision/runtime/hebun-phase-b2-primary-tree-reconciliation-closure.md` |
| AP-3 | DEPLOYED | `docs/product-vision/runtime/hebun-ap3-dispatch-safety-cap-closure.md` |
| AP-5A | DEPLOYED | `docs/product-vision/runtime/hebun-ap5a-plurality-readiness-closure.md` |
| L-1a | DEPLOYED | `docs/product-vision/runtime/hebun-l1a-agent-in-service-closure.md` |
| L-1b | DEPLOYED | `docs/product-vision/runtime/hebun-l1b-agent-lifecycle-governance-closure.md` |
| L-2a | DEPLOYED | `docs/product-vision/runtime/hebun-l2a-service-status-truth-closure.md` |
| L-2b | DEPLOYED | `docs/product-vision/runtime/hebun-l2b-agent-suspension-closure.md` |
| CONTENT-AGENT-2 | DEPLOYED | `docs/product-vision/runtime/hebun-content-agent-2-closure.md` |
| AP-5-ENTRY-RECONCILIATION | VERIFIED | `docs/product-vision/runtime/hebun-ap5-entry-reconciliation-closure.md` |
| WORK-UPDATE-AGENT-SELECTION-1 | DEPLOYED | `docs/product-vision/runtime/hebun-work-update-agent-selection-1-closure.md` |
| AP-5 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-ap5-two-agent-production-acceptance-closure.md` |
| AP-6a | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-ap6a-engineering-agent-placement-closure.md` |
| AP2-RULE6-RAW-SQL-1 | DEPLOYED | `docs/product-vision/runtime/hebun-ap2-rule6-raw-sql-hardening-closure.md` |
| SUITE-RECOVERY-1 | VERIFIED | `docs/product-vision/runtime/hebun-suite-recovery-1-closure.md` |
| KNOWLEDGE-SEARCH-V1 | VERIFIED | `docs/product-vision/runtime/hebun-knowledge-search-v1-closure.md` |
| KNOWLEDGE-EVIDENCE-STANDING-1 | VERIFIED | `docs/product-vision/runtime/hebun-knowledge-evidence-standing-1-closure.md` |
| EVIDENCE-DECISION-BRIEF-1 | VERIFIED | `docs/product-vision/runtime/hebun-evidence-decision-brief-1-closure.md` |
| HEBY-PROMPT-INJECTION-BOUNDARY-1 | VERIFIED | `docs/product-vision/runtime/hebun-heby-prompt-injection-boundary-1-closure.md` |
| KGSC-1 | VERIFIED | `docs/product-vision/runtime/hebun-kgsc-1-closure.md` |
| EXECUTION-RECONCILIATION-V1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-execution-reconciliation-v1-closure.md` |
| OPERATIONAL-OBSERVABILITY-V1 | DEPLOYED | `docs/product-vision/runtime/hebun-operational-observability-v1-closure.md` |
| PLAN-FOLLOW-UP-REFERENCE-V1 | DEPLOYED | `docs/product-vision/runtime/hebun-plan-follow-up-reference-v1-closure.md` |
| PLAN-FOLLOW-UP-LINEAGE-1 | DEPLOYED | `docs/product-vision/runtime/hebun-plan-follow-up-lineage-1-closure.md` |
| WORK-UPDATE-ORGANIZATION-SCOPE-1 | DEPLOYED | `docs/product-vision/runtime/hebun-work-update-organization-scope-1-closure.md` |
| SECURITY-HARDENING-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-security-hardening-1-closure.md` |
| SH1-PG-CEREMONY-TLS-1 | VERIFIED | `docs/product-vision/runtime/hebun-sh1-pg-ceremony-tls-1-closure.md` |
| EXECUTION-AUTHORITY-1 | VERIFIED | `docs/product-vision/runtime/hebun-execution-authority-1-closure.md` |
| PLAN-STEP-IDEMPOTENCY-1 | VERIFIED | `docs/product-vision/runtime/hebun-plan-step-idempotency-1-closure.md` |
| ORGANIZATION-READINESS-2 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-organization-readiness-2-closure.md` |
| HEBY-GENERAL-ADVISORY-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-general-advisory-1-closure.md` |
| TENANT-ACTIVATION-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-tenant-activation-1-closure.md` |
| PRODUCT-INTEGRATION-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-product-integration-1-closure.md` |
| ENTERPRISE-OPERATIONS-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-enterprise-operations-1-closure.md` |
| OPERATIONAL-RELIABILITY-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-operational-reliability-1-closure.md` |
| AGENT-EXECUTION-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-agent-execution-1-closure.md` |
| AGENT-EXECUTION-2 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-agent-execution-2-closure.md` |
| WORK-OUTCOME-CLOSURE-1 | DEPLOYED | `docs/product-vision/runtime/hebun-work-outcome-closure-1-closure.md` |
| AOR-1a | DEPLOYED | `docs/product-vision/runtime/hebun-aor-1a-output-diagnosis-closure.md` |
| HEBY-WORKFLOW-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-workflow-1-closure.md` |
| AOR-1b | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-aor-1b-internal-draft-action-claims-closure.md` |
| EAI-SYSTEM-COPY-INTO-CONVERSATION-1 | DEPLOYED | `docs/product-vision/runtime/hebun-eai-system-copy-into-conversation-1-closure.md` |
| CONTENT-WORK-OUTCOME-1 | DEPLOYED | `docs/product-vision/runtime/hebun-content-work-outcome-1-closure.md` |
| HEBY-EXECUTE-AUTHORIZED-1 | DEPLOYED | `docs/product-vision/runtime/hebun-heby-execute-authorized-1-closure.md` |
| CONTENT-AGENT-SPECIALIST-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-content-agent-specialist-1-closure.md` |
| AOR-1b-ATTRIBUTIVE-1 | DEPLOYED | `docs/product-vision/runtime/hebun-aor-1b-attributive-1-closure.md` |
| OUTPUT-INTEGRITY-1 | DEPLOYED | `docs/product-vision/runtime/hebun-output-integrity-1-closure.md` |
| GOVERNANCE-DECISION-EVIDENCE-READ-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-governance-decision-evidence-read-1-closure.md` |
| B2-REFUSAL-GUARD-1 | DEPLOYED | `docs/product-vision/runtime/hebun-b2-refusal-guard-1-closure.md` |
| B1-LIVE-BUDGET-1 | DEPLOYED | `docs/product-vision/runtime/hebun-b1-live-budget-1-closure.md` |
| RA-AUTH-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-ra-auth-1-closure.md` |
| RA-EAI-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-ra-eai-1-closure.md` |
| AUTH-EMAIL-OWNERSHIP-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-auth-email-ownership-1-closure.md` |
| SELF-SERVICE-GOVERNANCE-E2E-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-self-service-governance-e2e-1-closure.md` |
| RA-PREP-1 | DEPLOYED | `docs/product-vision/runtime/hebun-ra-prep-1-closure.md` |
| LIVE-MAP-AGENT-OFFICE-1 | DEPLOYED | `docs/product-vision/runtime/hebun-live-map-agent-office-1-closure.md` |
| APPROVED-OUTCOME-TRUTH-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-approved-outcome-truth-1-closure.md` |
| AI-FAILURE-TRUTH-1 | DEPLOYED | `docs/product-vision/runtime/hebun-ai-failure-truth-1-closure.md` |
| SCAN-FAILURE-LEGIBILITY-1 | VERIFIED | `docs/product-vision/runtime/hebun-scan-failure-legibility-1-closure.md` |
| CI-QUALITY-GATES-1 | DEPLOYED | `docs/product-vision/runtime/hebun-ci-quality-gates-1-closure.md` |
| V1-STAGE-2 | VERIFIED | `docs/product-vision/runtime/hebun-v1-stage-2-content-calendar-closure.md` |
| V1-STAGE-4 | VERIFIED | `docs/product-vision/runtime/hebun-v1-stage-4-profile-team-closure.md` |
| V1-STAGE-6 | VERIFIED | `docs/product-vision/runtime/hebun-v1-stage-6-plan-usage-closure.md` |
| V1-STAGE-5 | VERIFIED | `docs/product-vision/runtime/hebun-v1-stage-5-support-tickets-closure.md` |
| V1-STAGE-3 | VERIFIED | `docs/product-vision/runtime/hebun-v1-stage-3-notifications-closure.md` |
| BR-1 | VERIFIED | `docs/product-vision/runtime/hebun-br-1-restore-drill-closure.md` |
| BR-2 | VERIFIED | `docs/product-vision/runtime/hebun-br-2-backup-vault-closure.md` |
| P6-2-STANDING-RESEARCH-AUTHORIZATION | DEPLOYED | `docs/product-vision/runtime/hebun-p6-2-standing-research-authorization-closure.md` |
| P6-3-WEB-RESEARCH | DEPLOYED | `docs/product-vision/runtime/hebun-p6-3-web-research-closure.md` |
| P6-4-SCHEDULED-RESEARCH | DEPLOYED | `docs/product-vision/runtime/hebun-p6-4-scheduled-research-closure.md` |
| P6-PRODUCTION-ACCEPTANCE | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-p6-production-acceptance-closure.md` |
| P5-1-MOCK-REMOVAL | DEPLOYED | `docs/product-vision/runtime/hebun-p5-1-mock-removal-closure.md` |
| P5-2-ROLE-BRIEF | DEPLOYED | `docs/product-vision/runtime/hebun-p5-2-role-brief-closure.md` |
| P5-3-AGENT-TEMPLATES | DEPLOYED | `docs/product-vision/runtime/hebun-p5-3-agent-templates-closure.md` |
| P5-4-PLAN-ENTITLEMENTS | DEPLOYED | `docs/product-vision/runtime/hebun-p5-4-plan-entitlements-closure.md` |
| P5-5-SCHEDULED-AGENT-TASK | DEPLOYED | `docs/product-vision/runtime/hebun-p5-5-scheduled-agent-task-closure.md` |
| ENGINEERING-BRIDGE-INFRASTRUCTURE-1 | VERIFIED | `docs/product-vision/runtime/hebun-engineering-bridge-infrastructure-closure.md` |
| P0-IDENTITY-ADDRESS-GUARD | VERIFIED | `docs/product-vision/runtime/hebun-p0-identity-address-guard-closure.md` |
| PUBLIC-GUARD-BRIDGE-REVIEWER-1 | VERIFIED | `docs/product-vision/runtime/hebun-public-guard-bridge-reviewer-1-closure.md` |
| PLAN-ROUTING-USAGE-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-plan-routing-usage-1-closure.md` |
| GROUNDING-PROVENANCE-ONCE-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-grounding-provenance-once-1-closure.md` |
| HEBY-REPORT-CONTEXT-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-report-context-1-closure.md` |
| REVISION-SENSITIVE-TEXT-1 | DEPLOYED | `docs/product-vision/runtime/hebun-revision-sensitive-text-1-closure.md` |
| HEBY-DECISION-ADVICE-1 | DEPLOYED | `docs/product-vision/runtime/hebun-heby-decision-advice-1-closure.md` |
| EXPERIENCE-2-F1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-experience-2-f1-closure.md` |
| LIVE-CSS-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-live-css-1-closure.md` |
| EXPERIENCE-2-F2A | VERIFIED | `docs/product-vision/runtime/hebun-experience-2-f2a-closure.md` |
| AGENT-TASK-GRANT-1 | VERIFIED | `docs/product-vision/runtime/hebun-agent-task-grant-1-closure.md` |
| AGENT-WORK-PACKAGE-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-agent-work-package-1-closure.md` |
| HEBY-COORDINATOR-1 | PRODUCTION-ACCEPTED | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` |
| TASK-OUTPUT-1 | IMPLEMENTED | `docs/product-vision/runtime/hebun-task-output-1-closure.md` |
| AGENT-REVOCATION-1 | DEPLOYED | `docs/product-vision/runtime/hebun-agent-revocation-1-closure.md` |
| CONNECTION-AUTHORITY-1 | DEPLOYED | `docs/product-vision/runtime/hebun-connection-authority-1-closure.md` |
| NEXT-SECURITY-UPGRADE-1 | DEPLOYED | `docs/product-vision/runtime/hebun-next-security-upgrade-1-closure.md` |
| EXPERIENCE-2-T1A | DEPLOYED | `docs/product-vision/runtime/hebun-experience-2-t1a-closure.md` |
| EXPERIENCE-2-T2A | VERIFIED | `docs/product-vision/runtime/hebun-experience-2-t2a-closure.md` |

---

## 22. Deferred Risk Index

A discoverability index under §16.1, not a risk register. The detail record owns each risk and its
disposition; a row here copies that disposition and points to the record. Historical risks recorded
before §16.1 are not yet indexed (Phase B).

| Risk ID | Owning phase | Detail record | Category | Disposition | Acceptance dependency |
|---|---|---|---|---|---|
| CONTINUITY-STALE-PRIMARY-TREE-1 | PHASE-A-DEVELOPMENT-CONTINUITY | `docs/product-vision/runtime/hebun-phase-b2-primary-tree-reconciliation-closure.md` | Session recovery | DEFERRED | Primary tree reconciled by PHASE-B2; older worktrees and running sessions remain — sessions restarted or opened fresh, and a Director decision on worktree cleanup |
| CONTINUITY-NO-CI-1 | PHASE-A-DEVELOPMENT-CONTINUITY | `docs/product-vision/runtime/hebun-ci-quality-gates-1-closure.md` | Verification enforcement | CLOSED | — |
| CONTINUITY-CODE-DEFERRED-SCAN-1 | PHASE-A-DEVELOPMENT-CONTINUITY | `docs/product-vision/runtime/hebun-phase-a-development-continuity-closure.md` | Risk discoverability | DEFERRED | Phase B historical deferred-risk reconciliation |
| CONTINUITY-PICKER-STRANDED-ACCEPTANCE-1 | PHASE-B1-KNOWLEDGE-PRESERVATION | `docs/product-vision/runtime/hebun-phase-b1-knowledge-preservation-closure.md` | Historical record integrity | DEFERRED | Director decision on the proposed GOOGLE-PICKER-1 addendum |
| CONTINUITY-BRAIN-LAG-1 | PHASE-B1-KNOWLEDGE-PRESERVATION | `docs/product-vision/runtime/hebun-phase-b1-knowledge-preservation-closure.md` | Knowledge continuity | DEFERRED | Director-selected Hebun Brain catch-up |
| HEBUN-BRAIN-VALIDATION-1 | PHASE-B1-KNOWLEDGE-PRESERVATION | `docs/product-vision/runtime/hebun-phase-b1-knowledge-preservation-closure.md` | Knowledge continuity | DEFERRED | Vault-only repair; no repository dependency |
| AI-PLAN-TITLE-PII-1 | HEBY-AI-PLANNING-PHASE-1 | `docs/product-vision/runtime/hebun-heby-ai-planning-phase1-closure.md` | External AI disclosure | DEFERRED | Director decisions D3 and D4 before any AI planning release |
| AI-PLAN-INDIRECT-PROFILING-1 | HEBY-AI-PLANNING-PHASE-1 | `docs/product-vision/runtime/hebun-heby-ai-planning-phase1-closure.md` | External AI disclosure | DEFERRED | Director decision D4 before any AI planning release |
| PROJECTION-POSTGRES-PROOF-1 | HEBY-AI-PLAN-OUTPUT-CONTRACT-1 | `docs/product-vision/runtime/hebun-heby-ai-plan-output-contract-closure.md` | Verification gap | CLOSED | — |
| AI-PLAN-RUNTIME-BROWSER-1 | HEBY-AI-PLAN-PRODUCTION-ACCEPTANCE-1 | `docs/product-vision/runtime/hebun-heby-ai-plan-production-acceptance-closure.md` | Verification gap | CLOSED | — |
| TEST-HARNESS-PG18-TEARDOWN-1 | HEBY-AI-PLAN-RUNTIME-1 | `docs/product-vision/runtime/hebun-heby-ai-plan-runtime-closure.md` | Verification reliability | DEFERRED | A Director-approved harness fix (skip autovacuum backends, or grant pg_signal_autovacuum_worker locally) |
| EAI-WORK-PLANNING-CEREMONY-1 | EAI-WORK-PLANNING-AUTHORIZATION-1 | `docs/product-vision/runtime/hebun-eai-work-planning-ceremony-closure.md` | Release prerequisite | CLOSED | — |
| RELEASE-ROLLBACK-FLOOR-1 | EAI-WORK-PLANNING-CEREMONY-1 | `docs/product-vision/runtime/hebun-eai-work-planning-ceremony-closure.md` | Release safety | DEFERRED | Once any tenant holds work-planning, no deployment older than a27e5ad4 may serve production until `--work-planning --revoke` has run; Director decision on a tolerant scope reader |
| GATE-D-PROVIDER-RECONCILIATION-1 | HEBY-AI-PLAN-PRODUCTION-ACCEPTANCE-1 | `docs/product-vision/runtime/hebun-heby-ai-plan-production-acceptance-closure.md` | Provider evidence | BLOCKED | Blocks PRODUCTION-ACCEPTED of HEBY-AI-PLAN-PRODUCTION-ACCEPTANCE-1 until provider-side evidence binds production's Anthropic credential to the Console organization, workspace and API key. A provider message id alone establishes none of these (HEBY-PLAN-DELEGATION-1 recorded origination message `msg_011Cg18B2G6b4fEfSktYeqB7`; AI Plan calls record none and may not persist content). Console hourly usage on 2026-10-13 corroborates but does not attribute; historical Gate D attribution stays unresolved. Disclosure evidence is pre-dispatch authorization, not provider outcome. New provider calls need separate approval; response-header capture needs its own design gate (2026-10-22 correction, record section 5). Later evidence is assessed separately in `docs/product-vision/runtime/hebun-gate-d-provider-reconciliation-assessment-2026-11-01.md`; status unchanged |
| AI-PLAN-UI-THROW-1 | HEBY-AI-PLAN-PRODUCTION-ACCEPTANCE-1 | `docs/product-vision/runtime/hebun-enterprise-operations-1-closure.md` | UX failure legibility | CLOSED | — |
| PLAN-FOLLOW-UP-REFERENCE-1 | HEBY-PLAN-DELEGATION-1 | `docs/product-vision/runtime/hebun-plan-follow-up-reference-v1-closure.md` | Product usefulness | CLOSED | — |
| PFR-RUNTIME-ACCEPTANCE-1 | PLAN-FOLLOW-UP-REFERENCE-V1 | `docs/product-vision/runtime/hebun-plan-follow-up-reference-v1-closure.md` | Verification gap | DEFERRED | A real AI plan over existing work showing a linked follow-up, its source line on `/approvals`, a legitimate authorization and execution, and both relationship lines in the work register; nothing created for the purpose |
| PFR-ROLLBACK-FLOOR-1 | PLAN-FOLLOW-UP-REFERENCE-V1 | `docs/product-vision/runtime/hebun-plan-follow-up-reference-v1-closure.md` | Release safety | DEFERRED | No code at or after 1dbb80b9 on a schema below 79; any rollback below 1dbb80b9 is a Director decision preceded by removing the secret and checking pending linked requests |
| LINEAGE-BROWSER-UNVERIFIED-1 | PLAN-FOLLOW-UP-LINEAGE-1 | `docs/product-vision/runtime/hebun-plan-follow-up-lineage-1-closure.md` | Verification gap | DEFERRED | A signed-in render after release; a positive advisory needs an organically recorded open follow-up |
| LINEAGE-LINK-BOUND-1 | PLAN-FOLLOW-UP-LINEAGE-1 | `docs/product-vision/runtime/hebun-plan-follow-up-lineage-1-closure.md` | Read completeness | DEFERRED | A tenant near 500 recorded follow-up relationships, then a Director decision on a source-filtered read |
| WUOS-PROD-ACCEPTANCE-1 | WORK-UPDATE-ORGANIZATION-SCOPE-1 | `docs/product-vision/runtime/hebun-work-update-organization-scope-1-closure.md` | Verification gap | DEFERRED | Deployed (dpl_3csQPtqz… at b20ee171); Heby rev 5 measured with organization + set-work-declared-state (an existing mandate's effective capability expanded); an organically recorded organization-level item, then one real proposal approved and executed by a human |
| WUOS-ROLLBACK-FLOOR-1 | WORK-UPDATE-ORGANIZATION-SCOPE-1 | `docs/product-vision/runtime/hebun-work-update-organization-scope-1-closure.md` | Release safety | DEFERRED | Any rollback below e93f904b while organization-scope requests are pending is a Director decision (they refuse fail-closed, permits stay active) |
| EA1-PROD-ACCEPTANCE-1 | EXECUTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-execution-authority-1-closure.md` | Verification gap | DEFERRED | Push and deploy, then one real Director execution of an organically approved permit; a member refusal only if an organic second member exists |
| EA1-KIND-ARMING-1 | EXECUTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-execution-authority-1-closure.md` | Release safety | DEFERRED | A Director design decision on kind-specific external arming (arming email also arms Instagram and YouTube) |
| PSI1-PROD-MIGRATION-1 | PLAN-STEP-IDEMPOTENCY-1 | `docs/product-vision/runtime/hebun-plan-step-idempotency-1-closure.md` | Release safety | DEFERRED | Migration 80 through the production migration ceremony with ledger and digest 771a7118 verified, then push and deploy; code at or after e6c00be6 on ledger 79 refuses every proposal |
| PSI1-ROLLBACK-FLOOR-1 | PLAN-STEP-IDEMPOTENCY-1 | `docs/product-vision/runtime/hebun-plan-step-idempotency-1-closure.md` | Release safety | DEFERRED | A schema rollback below 80 under code at or after e6c00be6 stops all proposals; a Director decision |
| PSI1-PROD-ACCEPTANCE-1 | PLAN-STEP-IDEMPOTENCY-1 | `docs/product-vision/runtime/hebun-plan-step-idempotency-1-closure.md` | Verification gap | DEFERRED | After migration and deploy, an organic repeated plan follow-up refused with no model call, the first carrying plan_step_ref; also gated by GATE-D |
| PSI1-NO-WITHDRAW-WRITER-1 | PLAN-STEP-IDEMPOTENCY-1 | `docs/product-vision/runtime/hebun-plan-step-idempotency-1-closure.md` | Product reach | DEFERRED | A Director decision on a request withdrawal writer; until then a pending follow-up holds its step until rejected |
| PLAN-DELEGATION-BROWSER-1 | HEBY-PLAN-DELEGATION-1 | `docs/product-vision/runtime/hebun-heby-plan-delegation-1-closure.md` | Verification gap | CLOSED | — |
| WORK-UPDATE-DISCLOSURE-DESIGN-TEXT-1 | WORK-UPDATE-V1 | `docs/product-vision/runtime/hebun-work-update-v1-closure.md` | Documentation accuracy | CLOSED | — |
| WORK-UPDATE-UNSCOPED-ITEMS-1 | WORK-UPDATE-V1 | `docs/product-vision/runtime/hebun-work-update-v1-closure.md` | Product reach | DEFERRED | Human scoping of unscoped work items through the Work path; no automatic scoping |
| WORK-UPDATE-AGENT-SELECTION-1 | WORK-UPDATE-AGENT-SELECTION-1 | `docs/product-vision/runtime/hebun-work-update-agent-selection-1-closure.md` | Agent identity | CLOSED | — |
| WORK-UPDATE-LOGIN-QUERY-LOSS-1 | WORK-UPDATE-V1 | `docs/product-vision/runtime/hebun-enterprise-operations-1-closure.md` | UX continuity | BLOCKED | Blocks its own resolution until a Director exception to the D1 login-form pin (`tests/d1-flow/boundaries-and-firewall.ts`: form reads exactly `email`, `password`) admits one validated, non-authority `next` field |
| WORK-UPDATE-ROLLBACK-FLOOR-1 | WORK-UPDATE-V1 | `docs/product-vision/runtime/hebun-work-update-v1-closure.md` | Release safety | DEFERRED | Director decision on a formal rollback floor for migration 78 (reversal is a mandate revision without the kind plus a code disable) |
| PERMIT-EXPIRED-STATUS-1 | WORK-UPDATE-V1 | `docs/product-vision/runtime/hebun-enterprise-operations-1-closure.md` | Authority legibility | CLOSED | — |
| HGC-1-CONVERSATION-ONLY-PROD-1 | HEBY-GROUNDED-CONVERSATION-1 | `docs/product-vision/runtime/hebun-heby-grounded-conversation-1-closure.md` | Verification gap | DEFERRED | A production tenant authorized for conversation but not Knowledge |
| HGC-1-SECOND-MEMBER-PROD-1 | HEBY-GROUNDED-CONVERSATION-1 | `docs/product-vision/runtime/hebun-heby-grounded-conversation-1-closure.md` | Verification gap | DEFERRED | A second member account in one production tenant for a negative ownership test |
| HGC-1-RATIFIED-POOL-ORDER-1 | HEBY-GROUNDED-CONVERSATION-1 | `docs/product-vision/runtime/hebun-heby-grounded-conversation-1-closure.md` | Retrieval quality | DEFERRED | Filtering ratification inside the ranked pool when a corpus shows crowding |
| HGC-1-RATIFIED-DRAFT-LIFECYCLE-1 | HEBY-GROUNDED-CONVERSATION-1 | `docs/product-vision/runtime/hebun-heby-grounded-conversation-1-closure.md` | Knowledge legibility | DEFERRED | A Knowledge-owner decision on lifecycle after Governance ratification |
| HGC-1-ROLLBACK-NOT-EQUIVALENT-1 | HEBY-GROUNDED-CONVERSATION-1 | `docs/product-vision/runtime/hebun-heby-grounded-conversation-1-closure.md` | Release safety | DEFERRED | Any rollback below 63847a56 is a Director decision accepting tenant-only conversation access |
| TEST-HARNESS-ADMIN-ROLE-1 | HEBY-GROUNDED-CONVERSATION-1 | `docs/product-vision/runtime/hebun-heby-grounded-conversation-1-closure.md` | Test infrastructure | DEFERRED | A harness default on PostgreSQL 17+ with a superuser admin role |
| HCC-1-LIST-INDEX-1 | HEBY-CONVERSATION-CONTINUITY-1 | `docs/product-vision/runtime/hebun-heby-conversation-continuity-1-closure.md` | Query performance | DEFERRED | A schema decision on conversation/message indexes when a tenant's volume makes the list scan material |
| HCC-1-SAME-INSTANT-TURNS-1 | HEBY-CONVERSATION-CONTINUITY-1 | `docs/product-vision/runtime/hebun-heby-conversation-continuity-1-closure.md` | Message ordering | DEFERRED | A schema decision on a per-conversation sequence column |
| HCC-1-SOFT-NAV-DEEP-LINK-1 | HEBY-CONVERSATION-CONTINUITY-1 | `docs/product-vision/runtime/hebun-heby-conversation-continuity-1-closure.md` | UX continuity | DEFERRED | A Director-approved hook fix if an in-app link to `?conversation=` is ever added |
| HCC-1-PROD-NEGATIVE-PATHS-1 | HEBY-CONVERSATION-CONTINUITY-1 | `docs/product-vision/runtime/hebun-heby-conversation-continuity-1-closure.md` | Verification gap | DEFERRED | A second production account, or an owner with more than 20 conversations |
| HOPR-1-ORG-LEGIBILITY-1 | HEBY-OBSERVED-PERFORMANCE-READ-1 | `docs/product-vision/runtime/hebun-heby-performance-comparison-1-closure.md` | Result legibility | CLOSED | — |
| HOPR-1-NOT-REPORTED-PATH-1 | HEBY-OBSERVED-PERFORMANCE-READ-1 | `docs/product-vision/runtime/hebun-heby-observed-performance-read-1-closure.md` | Verification gap | DEFERRED | A production publication whose stored observation lacks a count or falls outside the observation window |
| HOPR-1-REVISION-BOUND-1 | HEBY-OBSERVED-PERFORMANCE-READ-1 | `docs/product-vision/runtime/hebun-heby-observed-performance-read-1-closure.md` | Read completeness | DEFERRED | A Director decision when an organization's content revisions approach 50 |
| HPC-1-PROD-EDGE-PATHS-1 | HEBY-PERFORMANCE-COMPARISON-1 | `docs/product-vision/runtime/hebun-heby-performance-comparison-1-closure.md` | Verification gap | DEFERRED | A production read in which an unreadable organization name, a suppressed elapsed time, mixed observation instants, an IG-AN3 gap note or a missing evolution occurs |
| EHO-1-HISTORICAL-MODEL-ORIGIN-1 | EAI-HISTORY-ORIGIN-1 | `docs/product-vision/runtime/hebun-eai-history-origin-1-closure.md` | External AI disclosure | DEFERRED | A Director-authorized read-only production count of model-origin rows by creation time, and a decision on them |
| EHO-1-PROD-PAYLOAD-UNOBSERVED-1 | EAI-HISTORY-ORIGIN-1 | `docs/product-vision/runtime/hebun-eai-history-origin-1-closure.md` | Verification gap | DEFERRED | A Director decision on a bounded production observation or a design decision on an observation seam |
| EHO-1-REAL-PROVIDER-ACCEPTANCE-1 | EAI-HISTORY-ORIGIN-1 | `docs/product-vision/runtime/hebun-eai-history-origin-1-closure.md` | Provider evidence | DEFERRED | A separately authorized, bounded real-provider test |
| EHO-1-CLAUDE-SWITCH-STATE-1 | EAI-HISTORY-ORIGIN-1 | `docs/product-vision/runtime/hebun-eai-history-origin-1-closure.md` | Provider evidence | DEFERRED | The Director's signed-in read of `/director/provider-matrix` |
| AEO-1-PROD-DELIVERY-1 | AUTH-EMAIL-OWNERSHIP-1 | `docs/product-vision/runtime/hebun-auth-email-ownership-1-closure.md` | Provider evidence | CLOSED | — |
| AEO-1-NOTICE-UX-1 | AUTH-EMAIL-OWNERSHIP-1 | `docs/product-vision/runtime/hebun-auth-email-ownership-1-closure.md` | UX improvement | DEFERRED | A Director-selected UX change to where the ownership notice renders; not a delivery defect |
| AEO-1-GOVERNANCE-NOMINATION-1 | AUTH-EMAIL-OWNERSHIP-1 | `docs/product-vision/runtime/hebun-self-service-governance-e2e-1-closure.md` | Verification gap | CLOSED | — |
| AEO-1-OWNERSHIP-ROW-READ-1 | AUTH-EMAIL-OWNERSHIP-1 | `docs/product-vision/runtime/hebun-auth-email-ownership-1-closure.md` | Verification gap | DEFERRED | One Director-authorized read-only production read of the proof columns and the consumed challenge |
| E2E-TEST-TENANT-RETENTION-1 | SELF-SERVICE-GOVERNANCE-E2E-1 | `docs/product-vision/runtime/hebun-self-service-governance-e2e-1-closure.md` | Test data retention | DEFERRED | A Director decision to suspend `hebun-e2e-test-01` with `tenant:lifecycle` or keep it active; no deletion path exists |
| E2E-REGISTER-LEGAL-LINKS-1 | SELF-SERVICE-GOVERNANCE-E2E-1 | `docs/product-vision/runtime/hebun-self-service-governance-e2e-1-closure.md` | Sign-up consent | DEFERRED | A Director decision on sign-up consent and on links to `/terms` and `/privacy` from `/register` |
| EHO-1-ROLLBACK-RESTORES-1 | EAI-HISTORY-ORIGIN-1 | `docs/product-vision/runtime/hebun-eai-history-origin-1-closure.md` | Release safety | DEFERRED | Any rollback below 1f8f9a47 is a Director decision, preceded by disabling Claude connectivity under production possession |
| EHO-1-RED-SUITE-BASELINE-1 | EAI-HISTORY-ORIGIN-1 | `docs/product-vision/runtime/hebun-eai-history-origin-1-closure.md` | Verification reliability | DEFERRED | A Director-selected suite-recovery phase |
| SR1-INT5A-M11-SURVIVOR-1 | SUITE-RECOVERY-1 | `docs/product-vision/runtime/hebun-suite-recovery-1-closure.md` | Security-test coverage | CLOSED | — |
| SR1-IMPORT-GRAPH-BLINDSPOTS-1 | SUITE-RECOVERY-1 | `docs/product-vision/runtime/hebun-suite-recovery-1-closure.md` | Security-test coverage | DEFERRED | A Director-selected firewall hardening phase (dynamic import, require, single-quoted specifiers) |
| SR1-PRE-EXISTING-21-1 | SUITE-RECOVERY-1 | `docs/product-vision/runtime/hebun-suite-recovery-1-closure.md` | Verification reliability | CLOSED | — |
| B2-SECRET-BEARING-UNTRACKED-1 | PHASE-B2-PRIMARY-TREE-RECONCILIATION | `docs/product-vision/runtime/hebun-phase-b2-primary-tree-reconciliation-closure.md` | Secret handling | DEFERRED | This commit in the primary tree (ignore rule), and a Director decision on the settings backup and the unrotated key |
| B2-P3-UNCOMMITTED-EVIDENCE-1 | PHASE-B2-PRIMARY-TREE-RECONCILIATION | `docs/product-vision/runtime/hebun-phase-b2-primary-tree-reconciliation-closure.md` | Historical record integrity | DEFERRED | A B1-style preservation decision on the three uncommitted P3 records |
| B2-LEGACY-ACCEPTANCE-SCRIPTS-1 | PHASE-B2-PRIMARY-TREE-RECONCILIATION | `docs/product-vision/runtime/hebun-phase-b2-primary-tree-reconciliation-closure.md` | Operational tooling | DEFERRED | A Director decision to commit, archive or remove the untracked rung1 and k2 scripts |
| B2-UNTRACKED-ARTIFACTS-1 | PHASE-B2-PRIMARY-TREE-RECONCILIATION | `docs/product-vision/runtime/hebun-phase-b2-primary-tree-reconciliation-closure.md` | Repository hygiene | DEFERRED | A Director decision on screenshots, exports, benchmark, fixture and 0-byte files |
| B2-LOCAL-TSC-UNKNOWN-1 | PHASE-B2-PRIMARY-TREE-RECONCILIATION | `docs/product-vision/runtime/hebun-phase-b2-primary-tree-reconciliation-closure.md` | Verification reliability | DEFERRED | A primary-tree type-check run, or B2-LEGACY-ACCEPTANCE-SCRIPTS-1 resolved |
| AP3-PROD-ACCEPTANCE-1 | AP-3 | `docs/product-vision/runtime/hebun-ap3-dispatch-safety-cap-closure.md` | Verification gap | DEFERRED | A Director-approved read-only production measurement of the cap configuration and refusal audit |
| AP5A-PROD-ACCEPTANCE-1 | AP-5A | `docs/product-vision/runtime/hebun-ap5a-plurality-readiness-closure.md` | Verification gap | DEFERRED | A recorded production read of the single-agent surfaces, or the AP-5 acceptance |
| L1A-PROD-ACCEPTANCE-1 | L-1a | `docs/product-vision/runtime/hebun-l1a-agent-in-service-closure.md` | Verification gap | DEFERRED | A recorded production read of the in-service rule's effect, or AP-5 criterion A12 |
| L1B-PROD-ACCEPTANCE-1 | L-1b | `docs/product-vision/runtime/hebun-l1b-agent-lifecycle-governance-closure.md` | Verification gap | DEFERRED | A Director decision to retire a production agent (terminal) |
| L2A-PROD-ACCEPTANCE-1 | L-2a | `docs/product-vision/runtime/hebun-l2a-service-status-truth-closure.md` | Verification gap | DEFERRED | A recorded production read of a suspended agent's surfaces (AP-5 A12) |
| L2B-PROD-ACCEPTANCE-1 | L-2b | `docs/product-vision/runtime/hebun-l2b-agent-suspension-closure.md` | Verification gap | DEFERRED | A Director-approved production suspend/reactivate with decision, audit and refusal evidence |
| CA2-PROD-ACCEPTANCE-1 | CONTENT-AGENT-2 | `docs/product-vision/runtime/hebun-content-agent-2-closure.md` | Verification gap | DEFERRED | A recorded production revision prepared from a change request, with its ids |
| AP-RECON-POSTGRES-UNMEASURED-1 | AP-5-ENTRY-RECONCILIATION | `docs/product-vision/runtime/hebun-ap5-entry-reconciliation-closure.md` | Verification gap | DEFERRED | A Director-approved disposable PostgreSQL 18 run of the seven phases' suites against a recorded baseline |
| AP-RECON-DEPLOY-REMEASURE-1 | AP-5-ENTRY-RECONCILIATION | `docs/product-vision/runtime/hebun-ap5-entry-reconciliation-closure.md` | Provider evidence | DEFERRED | A read of the production deployment record by an account that can see the Vercel project |
| WUAS-1-BROWSER-UNVERIFIED-1 | WORK-UPDATE-AGENT-SELECTION-1 | `docs/product-vision/runtime/hebun-work-update-agent-selection-1-closure.md` | Verification gap | CLOSED | — |
| WUAS-1-PROPOSAL-TEXT-UNVERIFIED-1 | WORK-UPDATE-AGENT-SELECTION-1 | `docs/product-vision/runtime/hebun-work-update-agent-selection-1-closure.md` | Verification gap | DEFERRED | The first live origination per agent in AP-5 acceptance (A5), or a Director-approved local run with a model |
| AP5-HEBY-DIRECT-LINEAGE-1 | AP-5 | `docs/product-vision/runtime/hebun-ap5-two-agent-production-acceptance-closure.md` | Verification gap | DEFERRED | The first Director-authorized Heby execution in a two-agent tenant, read back with its handoff (non-blocking under AP-5 Director Decision 1) |
| AP5-WORKSTATE-REASON-COPY-1 | AP-5 | `docs/product-vision/runtime/hebun-enterprise-operations-1-closure.md` | Legibility | CLOSED | — |
| AP5-APPROVALS-RATIONALE-LABEL-1 | AP-5 | `docs/product-vision/runtime/hebun-ap5-two-agent-production-acceptance-closure.md` | Legibility | CLOSED | — |
| AP6A-WITHDRAW-UNEXERCISED-1 | AP-6a | `docs/product-vision/runtime/hebun-ap6a-engineering-agent-placement-closure.md` | Verification gap | DEFERRED | A Director-approved production withdrawal, or a genuine one |
| AP6A-APPROVALS-LABEL-LIVE-AGENT-1 | AP-6a | `docs/product-vision/runtime/hebun-ap6a-engineering-agent-placement-closure.md` | Verification gap | DEFERRED | A genuine non-Heby agent proposal observed on `/approvals`, read only; none created for the purpose |
| KS1-BROWSER-UNVERIFIED-1 | KNOWLEDGE-SEARCH-V1 | `docs/product-vision/runtime/hebun-knowledge-search-v1-closure.md` | Verification gap | DEFERRED | A signed-in local or production render of `/search`, read only |
| KES1-BROWSER-UNVERIFIED-1 | KNOWLEDGE-EVIDENCE-STANDING-1 | `docs/product-vision/runtime/hebun-knowledge-evidence-standing-1-closure.md` | Verification gap | DEFERRED | A signed-in render of a Knowledge-workspace answer's evidence card |
| KES1-STANDING-UNPERSISTED-1 | KNOWLEDGE-EVIDENCE-STANDING-1 | `docs/product-vision/runtime/hebun-knowledge-evidence-standing-1-closure.md` | Historical record integrity | DEFERRED | A Director decision to persist the Governance reading (schema) or accept the limit |
| KES1-CLAIM-LABEL-OTHER-PATHS-1 | KNOWLEDGE-EVIDENCE-STANDING-1 | `docs/product-vision/runtime/hebun-knowledge-evidence-standing-1-closure.md` | Authority legibility | DEFERRED | A Director-selected phase applying the Governance read to /knowledge, /source, work evidence and the public-content label |
| EDB1-BROWSER-UNVERIFIED-1 | EVIDENCE-DECISION-BRIEF-1 | `docs/product-vision/runtime/hebun-evidence-decision-brief-1-closure.md` | Verification gap | DEFERRED | A signed-in render of `/brief`, read only |
| EDB1-AI-INTERPRETATION-DECISION-1 | EVIDENCE-DECISION-BRIEF-1 | `docs/product-vision/runtime/hebun-evidence-decision-brief-1-closure.md` | Product decision | DEFERRED | A Director decision on how a brief instruction reaches the model apart from the retrieval query, and on /heby's ratified-only grounding for it |
| HPIB1-REAL-PROVIDER-UNVERIFIED-1 | HEBY-PROMPT-INJECTION-BOUNDARY-1 | `docs/product-vision/runtime/hebun-heby-prompt-injection-boundary-1-closure.md` | Verification gap | DEFERRED | A Director-authorized real-provider adversarial run over synthetic records, including a multi-line grounding entry |
| HPIB1-SINGLE-SYSTEM-STRING-1 | HEBY-PROMPT-INJECTION-BOUNDARY-1 | `docs/product-vision/runtime/hebun-heby-prompt-injection-boundary-1-closure.md` | Security limit | DEFERRED | A provider-enforced instruction/data channel, or a Director decision accepting the limit |
| HPIB1-RELEVANCE-JUDGE-UNFENCED-1 | HEBY-PROMPT-INJECTION-BOUNDARY-1 | `docs/product-vision/runtime/hebun-heby-prompt-injection-boundary-1-closure.md` | Security gap (unwired path) | DEFERRED | The relevance judge routed through the fenced client, or fenced, before any runtime caller |
| HPIB1-REFUSAL-AFTER-ADMISSION-1 | HEBY-PROMPT-INJECTION-BOUNDARY-1 | `docs/product-vision/runtime/hebun-heby-prompt-injection-boundary-1-closure.md` | Lifecycle ordering | DEFERRED | The boundary check moved before the EAI decision and dispatch admission |
| KGSC1-BROWSER-UNVERIFIED-1 | KGSC-1 | `docs/product-vision/runtime/hebun-kgsc-1-closure.md` | Verification gap | DEFERRED | A signed-in read-only render of a confirmed and an unconfirmed record on /knowledge |
| KGSC1-CLAIM-COUNTS-1 | KGSC-1 | `docs/product-vision/runtime/hebun-kgsc-1-closure.md` | Authority legibility | DEFERRED | An uncapped Governance-verified count, or a Director decision to drop the claim counts |
| KGSC1-FORGED-CLAIM-BLOCKS-ACTIONS-1 | KGSC-1 | `docs/product-vision/runtime/hebun-kgsc-1-closure.md` | Data integrity | DEFERRED | A Director-authorized repair of forged rows or a writer change |
| EXEC-RECON-V1-AUTH-UI-1 | EXECUTION-RECONCILIATION-V1 | `docs/product-vision/runtime/hebun-execution-reconciliation-v1-closure.md` | Verification gap | DEFERRED | A signed-in production read of `/approvals` while an `unknown` or `pending` attempt exists (ledger, section, empty state and accepted row already verified by the Director) |
| EXEC-RECON-V1-WINDOW-BOUND-1 | EXECUTION-RECONCILIATION-V1 | `docs/product-vision/runtime/hebun-execution-reconciliation-v1-closure.md` | Verification gap | DEFERRED | Director decision to measure the `/approvals` maxDuration bound or keep the 180 s mark advisory |
| OBS-V1-AUTH-UI-1 | OPERATIONAL-OBSERVABILITY-V1 | `docs/product-vision/runtime/hebun-operational-observability-v1-closure.md` | Verification gap | DEFERRED | A signed-in production read of a timing state on an active, unconsumed agent-proposed record-work permit (page and consumed-permit absence already observed by the Director); no permit created to force it |
| OBS-V1-CRON-LOG-PROD-1 | OPERATIONAL-OBSERVABILITY-V1 | `docs/product-vision/runtime/hebun-operational-observability-v1-closure.md` | Verification gap | DEFERRED | An organically unsuccessful tick read from the Vercel runtime log; no failure induced. Candidate evidence of 2026-11-01 20:00:18Z is held locally only (see the record); closing it is a Director decision |
| OBS-V1-ISSUANCE-SURFACE-1 | OPERATIONAL-OBSERVABILITY-V1 | `docs/product-vision/runtime/hebun-operational-observability-v1-closure.md` | Product reach | DEFERRED | Director decision on a tenant-scoped reader of standing-issuable requests |
| SH1-PROD-ACCEPTANCE-1 | SECURITY-HARDENING-1 | `docs/product-vision/runtime/hebun-security-hardening-1-closure.md` | Verification gap | CLOSED | Closed 2026-10-22: complete log window 08:38–11:09Z (310 records) with 0 5xx and 0 fatal, and Director-authenticated observations placed in the logs; Heby Server Action outcomes NOT VERIFIED (record section 6) |
| SH1-RUNTIME-LOGS-1 | SECURITY-HARDENING-1 | `docs/product-vision/runtime/hebun-security-hardening-1-closure.md` | Verification gap | CLOSED | Closed 2026-10-22: deployment record read directly (READY, sha a6ba1dae) and the runtime-log window paged complete (record section 6) |
| SH1-APP-SHARP-1 | SECURITY-HARDENING-1 | `docs/product-vision/runtime/hebun-security-hardening-1-closure.md` | Dependency security | DEFERRED | Upgrade the app's sharp 0.34.5 → 0.35.5 (semver-major) with proof that the JPEG publish derivative stays byte-deterministic |
| SH1-LEGACY-PROJECT-1 | SECURITY-HARDENING-1 | `docs/product-vision/runtime/hebun-security-hardening-1-closure.md` | Exposure | DEFERRED | PAUSED 2026-10-22T10:23:56Z (not deleted; aliases 503 DEPLOYMENT_PAUSED; production isolation verified). Open: legacy database identity and contents, provider-side webhooks, and a Director decision to keep paused or delete; resume only on Director authorization (record section 5) |
| SH1-BUILD-TOOL-ADVISORIES-1 | SECURITY-HARDENING-1 | `docs/product-vision/runtime/hebun-security-hardening-1-closure.md` | Dependency security | DEFERRED | Build-time nanoid, source-map-js, baseline-browser-mapping and the eslint/drizzle-kit dev chains in the next routine dependency update |
| SH1-TRH25-RACE-TEST-1 | SECURITY-HARDENING-1 | `docs/product-vision/runtime/hebun-security-hardening-1-closure.md` | Test reliability | DEFERRED | trh25 trigger-postgres race assertion accepts the legal `not-due` loser outcome; test-only, owned by TRH-25 |
| SH1-PG-SSLMODE-1 | SECURITY-HARDENING-1 | `docs/product-vision/runtime/hebun-security-hardening-1-closure.md` | Dependency security | DEFERRED | Normalize the production DATABASE_URL to sslmode=verify-full (a Director-gated production env change) before any pg v9 upgrade; check: the pg sslmode warning gone from production logs |
| SH1-PG-TLS-ACCEPTANCE-1 | SH1-PG-CEREMONY-TLS-1 | `docs/product-vision/runtime/hebun-sh1-pg-ceremony-tls-1-closure.md` | Verification gap | DEFERRED | Director-authorized real libpq check of the chosen pg_dump against the provider (verify-full + system roots succeeds; wrong root and host-name mismatch fail), then the first real ceremony backup; until then the backup path is not production-accepted |
| SH1-PG-TLS-CEREMONY-ENV-1 | SH1-PG-CEREMONY-TLS-1 | `docs/product-vision/runtime/hebun-sh1-pg-ceremony-tls-1-closure.md` | Configuration | DEFERRED | Value-free check that .env.ceremony.local names sslmode=verify-full or no mode (libpqEnvFor verdict OK) before the next ceremony; any change to the file is a Director-gated local secret change |
| OR2-NON-OWNER-UI-1 | ORGANIZATION-READINESS-2 | `docs/product-vision/runtime/hebun-organization-readiness-2-closure.md` | Verification gap | DEFERRED | A signed-in read-only render by an existing non-holder member |
| OR2-SERVER-PROVIDER-CALLS-1 | ORGANIZATION-READINESS-2 | `docs/product-vision/runtime/hebun-organization-readiness-2-closure.md` | Verification gap | DEFERRED | A Director decision on a server-side observation, or accepting the static proof |
| OR2-PROD-DB-IMMUTABILITY-1 | ORGANIZATION-READINESS-2 | `docs/product-vision/runtime/hebun-organization-readiness-2-closure.md` | Verification gap | DEFERRED | A Director-authorized read-only count of tenant_ai_data_use_authorizations revisions per tenant |
| OR2-PROD-DECISION-EXECUTION-1 | ORGANIZATION-READINESS-2 | `docs/product-vision/runtime/hebun-organization-readiness-2-closure.md` | Verification gap | DEFERRED | A real decision by an organization's own Governance holder, observed read-only |
| OR1-ARMING-COPY-1 | ORGANIZATION-READINESS-2 | `docs/product-vision/runtime/hebun-enterprise-operations-1-closure.md` | Legibility | CLOSED | — |
| OR2-R3W-AMBIENT-DB-BLOCKED-1 | ORGANIZATION-READINESS-2 | `docs/product-vision/runtime/hebun-organization-readiness-2-closure.md` | Verification environment | CLOSED | — |
| TA1-PROD-PENDING-UI-1 | TENANT-ACTIVATION-1 | `docs/product-vision/runtime/hebun-tenant-activation-1-closure.md` | Verification gap | DEFERRED | A signed-in read-only render by the owner of an existing legitimate self-service organization that has no nomination |
| TA1-PROD-PENDING-CLI-1 | TENANT-ACTIVATION-1 | `docs/product-vision/runtime/hebun-self-service-governance-e2e-1-closure.md` | Verification gap | CLOSED | — |
| SIGNUP-EMAIL-UNVERIFIED-1 | TENANT-ACTIVATION-1 | `docs/product-vision/runtime/hebun-tenant-activation-1-closure.md` | Identity assurance | DEFERRED | A Director decision on email-ownership proof (mail runtime integration gate) and on existing self-service identities (schema gate) |
| GENESIS-REVOKED-READ-1 | TENANT-ACTIVATION-1 | `docs/product-vision/runtime/hebun-tenant-activation-1-closure.md` | Governance integrity | DEFERRED | Resolved before any phase introduces a writer of `revoked` genesis nominations |
| PI1-PROD-ARMED-WORDING-1 | PRODUCT-INTEGRATION-1 | `docs/product-vision/runtime/hebun-product-integration-1-closure.md` | Verification gap | DEFERRED | A signed-in read-only render of `/governance/authority` by an already armed organization |
| PI1-PROD-CROSS-TENANT-1 | PRODUCT-INTEGRATION-1 | `docs/product-vision/runtime/hebun-product-integration-1-closure.md` | Verification gap | DEFERRED | A read-only render of the same pages by a second signed-in organization |
| PI1-PROD-REFUSAL-WORDING-1 | PRODUCT-INTEGRATION-1 | `docs/product-vision/runtime/hebun-product-integration-1-closure.md` | Verification gap | DEFERRED | A refusal observed read-only during a Director-authorized real execution attempt |
| EO1-PROD-SIGNED-IN-1 | ENTERPRISE-OPERATIONS-1 | `docs/product-vision/runtime/hebun-enterprise-operations-1-closure.md` | Verification gap | CLOSED | — |
| EO1-PROD-UNOBSERVED-STATES-1 | ENTERPRISE-OPERATIONS-1 | `docs/product-vision/runtime/hebun-enterprise-operations-1-closure.md` | Verification gap | DEFERRED | A read-only observation of a thrown Heby action, a worded refusal, and an active, expired or revoked permit when one occurs naturally |
| EO1-WORKSTATE-LIFECYCLE-WORDING-1 | OPERATIONAL-RELIABILITY-1 | `docs/product-vision/runtime/hebun-operational-reliability-1-closure.md` | Legibility | CLOSED | — |
| APPROVALS-EXPIRY-HYDRATION-1 | OPERATIONAL-RELIABILITY-1 | `docs/product-vision/runtime/hebun-operational-reliability-1-closure.md` | UX failure legibility | CLOSED | — |
| AE1-OPERATIONS-AUTHOR-MANDATE-1 | AGENT-EXECUTION-1 | `docs/product-vision/runtime/hebun-agent-execution-1-closure.md` | Agent authority | CLOSED | — |
| AE1-CONCURRENT-ASSIGNMENT-DUPLICATE-1 | AGENT-EXECUTION-1 | `docs/product-vision/runtime/hebun-agent-execution-1-closure.md` | Duplicate prevention | CLOSED | — |
| AE1-WITHHELD-DIAGNOSABILITY-1 | AGENT-EXECUTION-1 | `docs/product-vision/runtime/hebun-aor-1a-output-diagnosis-closure.md` | Verification reliability | DEFERRED | Implemented in AOR-1a (closed validator codes and the provider stop reason on a runtime log line, never the withheld text); CLOSED only when an organic production withheld preparation is diagnosed from that line |
| AE1-DRAFT-ACTION-CLAIM-RULE-1 | AGENT-EXECUTION-1 | `docs/product-vision/runtime/hebun-aor-1b-internal-draft-action-claims-closure.md` | Product reach | CLOSED | — |
| AE1-ASSIGN-UI-WORDING-1 | AGENT-EXECUTION-1 | `docs/product-vision/runtime/hebun-work-outcome-closure-1-closure.md` | Legibility | CLOSED | — |
| AE1-MEDIA-AUTHORSHIP-MANDATE-1 | AGENT-EXECUTION-1 | `docs/product-vision/runtime/hebun-agent-execution-1-closure.md` | Agent authority | DEFERRED | A Director decision on binding image and video generation authorship to the agent mandate |
| AE1-UNLINKED-SECOND-DRAFT-1 | AGENT-EXECUTION-1 | `docs/product-vision/runtime/hebun-agent-execution-1-closure.md` | Duplicate prevention | DEFERRED | A Director decision if a deliberate second assignment before linking is observed to leave unwanted drafts |
| AE1-NONMEMBER-TENANT-COMPAT-1 | AGENT-EXECUTION-1 | `docs/product-vision/runtime/hebun-agent-execution-1-closure.md` | Verification gap | DEFERRED | A read-only access path to tenants the Director is not a member of, if any exist |
| AE2-RECOMMENDATION-WORDING-1 | AGENT-EXECUTION-2 | `docs/product-vision/runtime/hebun-work-outcome-closure-1-closure.md` | Legibility | DEFERRED | Fixed in 14159026 and deployed; a read-only production render when Heby recommends a specialist organically |
| AE2-DECLINED-DRAFT-FILED-1 | AGENT-EXECUTION-2 | `docs/product-vision/runtime/hebun-agent-execution-2-closure.md` | Product reliability | DEFERRED | A Director decision; no phrase filter is added, and the provider `stop_reason: "refusal"` is not read on the answer path; the preparation path refuses it since B2-REFUSAL-GUARD-1 (DEPLOYED), prose declines are still filed |
| AE2-DECLINE-GROUNDING-1 | AGENT-EXECUTION-2 | `docs/product-vision/runtime/hebun-agent-execution-2-closure.md` | Grounding integrity | DEFERRED | A Director decision: retire the two production declines (a lifecycle act) or a grounding rule for earlier drafts |
| AE2-VERCEL-GIT-TRIGGER-1 | AGENT-EXECUTION-2 | `docs/product-vision/runtime/hebun-work-outcome-closure-1-closure.md` | Release reliability | DEFERRED | The e7770d59 push deployed automatically (dpl_F3mn4UuzQRAt3jcVTii8TNFw5Qoo); why 74a13247 created none is UNVERIFIED — a read of the Vercel GitHub App deliveries, or a Director decision to accept the miss |
| AE2-DOMAIN-SPECIALTY-1 | AGENT-EXECUTION-2 | `docs/product-vision/runtime/hebun-agent-execution-2-closure.md` | Product reach | DEFERRED | A Director data-use decision (`assistance` × `organization`) before any agent or domain identity reaches the model |
| WOC1-BROWSER-UNVERIFIED-1 | WORK-OUTCOME-CLOSURE-1 | `docs/product-vision/runtime/hebun-work-outcome-closure-1-closure.md` | Verification gap | DEFERRED | Waiting-for-review path verified read only in production on all three surfaces; the positive path (a suggestion after an organic acceptance of every linked current revision) is open |
| WOC1-EVIDENCE-BOUND-1 | WORK-OUTCOME-CLOSURE-1 | `docs/product-vision/runtime/hebun-work-outcome-closure-1-closure.md` | Read completeness | DEFERRED | A Director decision on a work-item-scoped evidence read when a tenant approaches 200 current evidence declarations (every completion suggestion is withheld at the bound) |
| MEDIA3-ADMITTED-AT-HYDRATION-1 | WORK-OUTCOME-CLOSURE-1 | `docs/product-vision/runtime/hebun-work-outcome-closure-1-closure.md` | UX failure legibility | DEFERRED | /operations React #418 from revision-media-assets.tsx:292 (a time formatted in the viewer's zone during render, from MEDIA-3); fix and render-determinism test implemented on `fix/client-render-determinism`, not deployed; closes on deployment and a signed-in `/operations` load without #418 |
| AOR1A-PROD-UNVERIFIED-1 | AOR-1a | `docs/product-vision/runtime/hebun-aor-1a-output-diagnosis-closure.md` | Verification gap | DEFERRED | Deployed (dpl_6KnPWAyi2RsnNvWWqdh2xNxuYRBN); an organic production preparation read back: the withheld wording on Heby and one diagnosis line whose messageId resolves to that tenant's message row; nothing provoked |
| AOR1A-LOG-NOT-AUDIT-1 | AOR-1a | `docs/product-vision/runtime/hebun-aor-1a-output-diagnosis-closure.md` | Evidence durability | DEFERRED | A Director decision whether preparation diagnosis needs a durable home (a schema decision); until then it lives in the host runtime log with its retention |
| HW1-PROD-UNVERIFIED-1 | HEBY-WORKFLOW-1 | `docs/product-vision/runtime/hebun-heby-workflow-1-closure.md` | Verification gap | CLOSED | — |
| HW1-WRITER-AUTHORITY-RECHECK-1 | HEBY-WORKFLOW-1 | `docs/product-vision/runtime/hebun-heby-workflow-1-closure.md` | Regression watch | DEFERRED | The writer-lock Governance re-check also governs Operations content-draft revise-from-review; the next organic production content revision from a review, read back |
| HW1-REVISION-STALE-1 | HEBY-WORKFLOW-1 | `docs/product-vision/runtime/hebun-heby-workflow-1-closure.md` | Lifecycle legibility | DEFERRED | A Director decision if revisions filed as prepared-stale (work retired or re-scoped, link withdrawn, agent no longer responsible mid-call) are observed |
| HW1-OPERATIONS-INTERNAL-REVISION-1 | HEBY-WORKFLOW-1 | `docs/product-vision/runtime/hebun-heby-workflow-1-closure.md` | Product reach | DEFERRED | A Director decision on model revision of plans and messages in Operations (today only through Heby, at the work item's scope) |
| HW1-PSI-BITE-FLAKE-1 | HEBY-WORKFLOW-1 | `docs/product-vision/runtime/hebun-heby-workflow-1-closure.md` | Verification reliability | DEFERRED | plan-step-idempotency-1/bite-proofs red 1 of 6 on unchanged 59c00b99, root cause UNVERIFIED; a captured failing run on an unchanged tree |
| HW1-SUCCESS-FEEDBACK-1 | HEBY-WORKFLOW-1 | `docs/product-vision/runtime/hebun-heby-workflow-1-closure.md` | UX legibility | DEFERRED | Non-blocking: after a revision is filed the revise block and its success message disappear; a Director-selected UI change deriving feedback from the authoritative artifact state |
| AOR1B-PROD-UNVERIFIED-1 | AOR-1b | `docs/product-vision/runtime/hebun-aor-1b-internal-draft-action-claims-closure.md` | Verification gap | CLOSED | — |
| AOR1B-HEURISTIC-RESIDUAL-1 | AOR-1b | `docs/product-vision/runtime/hebun-aor-1b-internal-draft-action-claims-closure.md` | Output validation | DEFERRED | Lexical per-clause heuristic: claims without a listed verb pass, distant markers and status labels are withheld; a Director decision if diagnosis lines show either. Narrowed by AOR-1b-ATTRIBUTIVE-1 (attributive and coordinated participles pass in drafts; residuals pinned in D10) |
| AOR1BA-PROD-UNVERIFIED-1 | AOR-1b-ATTRIBUTIVE-1 | `docs/product-vision/runtime/hebun-aor-1b-attributive-1-closure.md` | Verification gap | DEFERRED | A Director-approved Security Planning Agent retry, or an organic internal draft that passes, read back |
| AOR1BA-ATTRIBUTIVE-PRESUPPOSITION-1 | AOR-1b-ATTRIBUTIVE-1 | `docs/product-vision/runtime/hebun-aor-1b-attributive-1-closure.md` | Output validation | DEFERRED | An attributive participle presupposes a past act ("the approved budget" passes); a Director decision if drafts are observed relying on it |
| AOR1BA-LABEL-TELEGRAPHIC-1 | AOR-1b-ATTRIBUTIVE-1 | `docs/product-vision/runtime/hebun-aor-1b-attributive-1-closure.md` | Output validation | DEFERRED | After a colon a participle and noun pass ("Note: approved deployment of 4.2"); a Director decision if diagnosis or review shows it |
| OI1-PROD-UNVERIFIED-1 | OUTPUT-INTEGRITY-1 | `docs/product-vision/runtime/hebun-output-integrity-1-closure.md` | Verification gap | DEFERRED | A Director-approved preparation read back: refused as `output-truncated` with its wording, or filed complete on `end_turn` |
| OI1-EXISTING-TRUNCATED-ARTIFACT-1 | OUTPUT-INTEGRITY-1 | `docs/product-vision/runtime/hebun-output-integrity-1-closure.md` | Artifact integrity | DEFERRED | Artifact 1196db5f revision 1 stays truncated and unmarked, not accepted or linked; a Director decision to request changes, retire or leave it |
| OI1-UNREPORTED-STOP-1 | OUTPUT-INTEGRITY-1 | `docs/product-vision/runtime/hebun-output-integrity-1-closure.md` | Output validation | DEFERRED | A transport reporting no stop reason is not treated as truncated; the production Anthropic transport reports it |
| OI1-CEILING-FIT-1 | OUTPUT-INTEGRITY-1 | `docs/product-vision/runtime/hebun-output-integrity-1-closure.md` | Product reach | DEFERRED | At 1024 output tokens large plans are refused instead of filed cut; a Director decision on request size or the ceiling |
| AOR1B-ATTRIBUTED-HISTORY-1 | AOR-1b | `docs/product-vision/runtime/hebun-aor-1b-internal-draft-action-claims-closure.md` | Product reach | DEFERRED | By D-AOR1b-1 a draft restating a real recorded approval is withheld; a Director decision if observed |
| AOR1B-NON-ENGLISH-CLAIMS-1 | AOR-1b | `docs/product-vision/runtime/hebun-aor-1b-internal-draft-action-claims-closure.md` | Output validation | DEFERRED | The action-claim verbs are English only; Turkish draft claims are judged in neither mode; a Director decision before Turkish drafts are relied on |
| EAI-SYSTEM-COPY-INTO-CONVERSATION-1 | EAI-SYSTEM-COPY-INTO-CONVERSATION-1 | `docs/product-vision/runtime/hebun-eai-system-copy-into-conversation-1-closure.md` | External AI disclosure | DEFERRED | Remediated in f7488863, deployed dpl_DpEGhWjvjU89TwhqHtf41DZHbDtf (3c6c1204); production UI acceptance UNVERIFIED on both surfaces, pending a read-only render of a naturally changes-requested record; observed scope CONTENT-AGENT-2 and HEBY-WORKFLOW-1 justification copying |
| ESC1-HISTORICAL-DISCLOSURE-1 | EAI-SYSTEM-COPY-INTO-CONVERSATION-1 | `docs/product-vision/runtime/hebun-eai-system-copy-into-conversation-1-closure.md` | External AI disclosure | DEFERRED | A Director-authorized read-only production measurement of preparations submitted with a copied justification, and a decision on it |
| ESC1-ROLLBACK-RESTORES-1 | EAI-SYSTEM-COPY-INTO-CONVERSATION-1 | `docs/product-vision/runtime/hebun-eai-system-copy-into-conversation-1-closure.md` | Release safety | DEFERRED | After release, any rollback below the release commit restores both copy controls; a Director decision |
| CWO1-TRH-READINESS-1 | CONTENT-WORK-OUTCOME-1 | `docs/product-vision/runtime/hebun-content-work-outcome-1-closure.md` | Verification gap | DEFERRED | A read-only signed-in pass in the TRH tenant: agent mandate and work scope, AI assistance Governance, publication capability and arming, existing work/artifact/publication links |
| CWO1-REAL-PUBLICATION-PATH-1 | CONTENT-WORK-OUTCOME-1 | `docs/product-vision/runtime/hebun-content-work-outcome-1-closure.md` | Verification gap | DEFERRED | A read-only production render of a work whose content draft has a provider-accepted publication attempt for its current revision |
| CWO1-UNPUBLISHED-CONTENT-WITHHOLDS-1 | CONTENT-WORK-OUTCOME-1 | `docs/product-vision/runtime/hebun-content-work-outcome-1-closure.md` | Product policy | DEFERRED | A Director decision only if content drafts not published through Hebun (elsewhere, or TikTok) prove to be a real workflow; the human declaration stays available |
| HEA1-BROWSER-UNVERIFIED-1 | HEBY-EXECUTE-AUTHORIZED-1 | `docs/product-vision/runtime/hebun-heby-execute-authorized-1-closure.md` | Verification gap | DEFERRED | Withholding observed in production on 10 requests; a signed-in read of a request with an active internal permit, and one performed act as a separate Director decision |
| HEA1-SEND-STAYS-IN-APPROVALS-1 | HEBY-EXECUTE-AUTHORIZED-1 | `docs/product-vision/runtime/hebun-heby-execute-authorized-1-closure.md` | Product scope | DEFERRED | A Director decision if an authorized external send should be performed from Heby (irreversible, deployment-armed) |
| CAS1-ACTIVATION-PENDING-1 | CONTENT-AGENT-SPECIALIST-1 | `docs/product-vision/runtime/hebun-content-agent-specialist-1-closure.md` | Activation | CLOSED | The Director-authorized activation steps in the record (domain ceremony, identity, mandate, content work, one approved preparation) in a target tenant |
| CAS1-DOMAIN-OPERATOR-ONLY-1 | CONTENT-AGENT-SPECIALIST-1 | `docs/product-vision/runtime/hebun-content-agent-specialist-1-closure.md` | Product reach | DEFERRED | A Director decision to keep work domains operator-only or to give the released Work Domain writer a product surface |
| CAS1-PUBLISH-COPY-STALE-1 | CONTENT-AGENT-SPECIALIST-1 | `docs/product-vision/runtime/hebun-content-agent-specialist-1-closure.md` | Truthful copy | CLOSED | Production verified: `e6e02a56`, `dpl_8JH97G5K9MzuoyZsZ5NL5vBw1vnN`, `/operations` shows the corrected copy |
| GDER1-NOT-RELEASED-1 | GOVERNANCE-DECISION-EVIDENCE-READ-1 | `docs/product-vision/runtime/hebun-governance-decision-evidence-read-1-closure.md` | Release | CLOSED | Director push de654fd1..1aadb59f, dpl_62c5GxNzJzSq4MDhM1Mtrska6L4h READY |
| GDER1-AUTH-ACTION-UNVERIFIED-1 | GOVERNANCE-DECISION-EVIDENCE-READ-1 | `docs/product-vision/runtime/hebun-governance-decision-evidence-read-1-closure.md` | Verification gap | CLOSED | Production read of decision 9e4291a3 by the Governance authority, 2026-10-28 |
| GDER1-ACTOR-LABEL-1 | GOVERNANCE-DECISION-EVIDENCE-READ-1 | `docs/product-vision/runtime/hebun-governance-decision-evidence-read-1-closure.md` | Product reach | DEFERRED | A Director decision to grow the HLR-1 label census or keep the decider as an id |
| GDER1-NONGOV-PROD-1 | GOVERNANCE-DECISION-EVIDENCE-READ-1 | `docs/product-vision/runtime/hebun-governance-decision-evidence-read-1-closure.md` | Verification gap | DEFERRED | A production read by an authenticated member without Governance authority, when one exists; proved on the reader against PostgreSQL |
| B2-NOT-RELEASED-1 | B2-REFUSAL-GUARD-1 | `docs/product-vision/runtime/hebun-b2-refusal-guard-1-closure.md` | Release | CLOSED | Fast-forward 0cb525f9..1cca5302, dpl_3TRWdcViPk2mJwn1eVpCSEFKDgHx READY |
| B2-SUITE-COVERAGE-1 | B2-REFUSAL-GUARD-1 | `docs/product-vision/runtime/hebun-b2-refusal-guard-1-closure.md` | Verification gap | DEFERRED | 11 targeted suites accepted for release by the Director; the 48-suite seam census stays unrun and uncounted until a change touches the seam |
| B2-PROD-UNVERIFIED-1 | B2-REFUSAL-GUARD-1 | `docs/product-vision/runtime/hebun-b2-refusal-guard-1-closure.md` | Verification gap | DEFERRED | An organic production refusal read back as `model-refused` after deployment; not provoked on purpose |
| B1-NOT-RELEASED-1 | B1-LIVE-BUDGET-1 | `docs/product-vision/runtime/hebun-b1-live-budget-1-closure.md` | Release | CLOSED | Fast-forward 1306c85b..2f9e240e, dpl_3TEhdDPcx9hnyxGGWYyUuLaZH1gX READY |
| B1-PROD-UNVERIFIED-1 | B1-LIVE-BUDGET-1 | `docs/product-vision/runtime/hebun-b1-live-budget-1-closure.md` | Verification gap | DEFERRED | An organic `budget-exhausted` or renewal read back after deployment, or a Director-approved read; not provoked |
| B1-BOUNDARY-BURST-1 | B1-LIVE-BUDGET-1 | `docs/product-vision/runtime/hebun-b1-live-budget-1-closure.md` | Cost control | DEFERRED | Fixed window admits up to 2N across one boundary, bounded daily by AP-3; accepted as non-blocking by the Director 2026-10-28 |
| B1-EXHAUSTION-NOT-AUDITED-1 | B1-LIVE-BUDGET-1 | `docs/product-vision/runtime/hebun-b1-live-budget-1-closure.md` | Observability | DEFERRED | A process-budget refusal writes no audit row; no audit action added by Director decision 2026-10-28 |
| B1-PREPAY-UNIT-LOSS-1 | B1-LIVE-BUDGET-1 | `docs/product-vision/runtime/hebun-b1-live-budget-1-closure.md` | Cost control | DEFERRED | A prepaid unit is not returned when the AP-3 evidence write throws; lost for one window; recorded, not fixed |
| B1-429-PREDISPATCH-1 | B1-LIVE-BUDGET-1 | `docs/product-vision/runtime/hebun-b1-live-budget-1-closure.md` | Provenance | DEFERRED | Origination records a provider 429 as `not-dispatched` because the instance cap shares `rate-limited`; deferred by the Director to a separate change |
| RA-AUTH-1-HUMAN-REVISE-1 | RA-AUTH-1 | `docs/product-vision/runtime/hebun-ra-prep-1-closure.md` | Authority boundary | CLOSED | Opened by RA-AUTH-1; closed in code by RA-PREP-1 a12f770f: every reviser refuses research-report from the type read under the artifact lock (postgres R2, bite B1); ships with the research writer |
| RA-AUTH-1-AUTH-RUNTIME-1 | RA-AUTH-1 | `docs/product-vision/runtime/hebun-ra-auth-1-closure.md` | Verification gap | CLOSED | Closed by the Director 2026-11-01 on the signed-in read at 94949084; the positive MAY PREPARE path remains unobserved in production |
| RA-EAI-1-WEB-SEARCH-1 | RA-EAI-1 | `docs/product-vision/runtime/hebun-ra-eai-1-closure.md` | Data-use scope | DEFERRED | Anthropic web-search transfers search queries and third-party results; not covered by the research × conversation cell; needs its own Director decision (P4) before any web-search transport |
| RA-PREP-1-NO-SURFACE-1 | RA-PREP-1 | `docs/product-vision/runtime/hebun-ra-prep-1-closure.md` | Product reach | DEFERRED | No route, action or component calls assignResearchReport; a research surface needs its own Director decision |
| RA-PREP-1-RESEARCH-REVISE-1 | RA-PREP-1 | `docs/product-vision/runtime/hebun-ra-prep-1-closure.md` | Lifecycle | DEFERRED | A research report takes no revision from anyone; a change request is answered only by a new report until a research reviser is decided |
| RA-PREP-1-MANDATE-PROVENANCE-1 | RA-PREP-1 | `docs/product-vision/runtime/hebun-ra-prep-1-closure.md` | Provenance | CLOSED | Filing transaction re-reads the effective mandate, files only under the dispatch's revision and appends work-artifact.research-report.filed with mandateId and mandateRevision; no migration |
| RA-PREP-1-CONCURRENT-DISPATCH-1 | RA-PREP-1 | `docs/product-vision/runtime/hebun-ra-prep-1-closure.md` | Cost control | DEFERRED | Low severity, no exposure (no surface): simultaneous requests each dispatch and file under their checked revision; persistent dispatch cap holds under the race; decide a lock or open-report rule with the surface |
| LMO-PROD-SIGNED-IN-1 | LIVE-MAP-AGENT-OFFICE-1 | `docs/product-vision/runtime/hebun-live-map-agent-office-1-closure.md` | Verification gap | CLOSED | Signed-in reads at 471e0dc8 and 94949084, 2026-11-01 |
| LMO-PROD-CROSS-TENANT-1 | LIVE-MAP-AGENT-OFFICE-1 | `docs/product-vision/runtime/hebun-live-map-agent-office-1-closure.md` | Verification gap | DEFERRED | A read of the office route by a second signed-in organization |
| LMO-PROD-LIFECYCLE-UNOBSERVED-1 | LIVE-MAP-AGENT-OFFICE-1 | `docs/product-vision/runtime/hebun-live-map-agent-office-1-closure.md` | Verification gap | DEFERRED | An organic suspended or retired agent, read only; a state is not forced to test it |
| AOT-NOT-RELEASED-1 | APPROVED-OUTCOME-TRUTH-1 | `docs/product-vision/runtime/hebun-approved-outcome-truth-1-closure.md` | Release | CLOSED | Released in 94949084 and read back signed in, 2026-11-01 |
| AOT-LEGACY-SPEND-UNKNOWN-1 | APPROVED-OUTCOME-TRUTH-1 | `docs/product-vision/runtime/hebun-approved-outcome-truth-1-closure.md` | Evidence durability | DEFERRED | Spends before the link stay unknown; filling them in would invent a record |
| AOT-CARD-GLANCE-1 | APPROVED-OUTCOME-TRUTH-1 | `docs/product-vision/runtime/hebun-approved-outcome-truth-1-closure.md` | Legibility | DEFERRED | A Director design decision on a fourth card count; unknown shows on the office page and in Details |
| AOT-NO-ATTEMPT-WORDING-1 | APPROVED-OUTCOME-TRUTH-1 | `docs/product-vision/runtime/hebun-approved-outcome-truth-1-closure.md` | Legibility | DEFERRED | Attention and SIA-2 count attempts only, truly worded; a Director decision if they should read outcomes |
| LMO-A11Y-HEADING-SKIP-1 | LIVE-MAP-AGENT-OFFICE-1 | `docs/product-vision/runtime/hebun-live-map-agent-office-1-closure.md` | Accessibility | CLOSED | Fixed in 2886f0d2. Signed-in production read at 2c1b43a1, 2026-11-01: H1 then H2 on the populated view, no skip |
| AFT1-CA2-PIN-REGRESSION-1 | AI-FAILURE-TRUTH-1 | `docs/product-vision/runtime/hebun-ai-failure-truth-1-closure.md` | Verification reliability | CLOSED | — |
| AFT1-FULL-SUITE-COMPOSITE-1 | AI-FAILURE-TRUTH-1 | `docs/product-vision/runtime/hebun-ai-failure-truth-1-closure.md` | Verification gap | DEFERRED | Evidence is 1131 from one full run plus 2 targeted files, never one run of 1133; a rerun is a Director decision |
| AFT1-PROD-OBSERVATION-1 | AI-FAILURE-TRUTH-1 | `docs/product-vision/runtime/hebun-ai-failure-truth-1-closure.md` | Verification gap | DEFERRED | Deployed (`dpl_HTcopGBfQoWRY4tiZm6xovUJsJJe`); still needs a signed-in read (BLOCKED) and a natural provider failure (NOT OBSERVED) or a Director-defined scoped acceptance |
| AFT1-CREDIT-400-UNSPECIFIC-1 | AI-FAILURE-TRUTH-1 | `docs/product-vision/runtime/hebun-ai-failure-truth-1-closure.md` | Provider evidence | DEFERRED | A measured provider response to an exhausted balance; free text stays out of classification |
| AFT1-DISPATCH-BITE-1 | AI-FAILURE-TRUTH-1 | `docs/product-vision/runtime/hebun-ai-failure-truth-1-closure.md` | Verification gap | DEFERRED | A Director decision on a permanent `dispatch` mutation in the CA2 bite-proofs |
| SFL1-CAUSE-PROD-1 | SCAN-FAILURE-LEGIBILITY-1 | `docs/product-vision/runtime/hebun-scan-failure-legibility-1-closure.md` | Verification gap | DEFERRED | A deployment of this change and an organically unsuccessful tick with a `cause`, read from the runtime log; no failure induced |
| SFL1-LOG-RETENTION-1 | SCAN-FAILURE-LEGIBILITY-1 | `docs/product-vision/runtime/hebun-scan-failure-legibility-1-closure.md` | Observability | DEFERRED | Retention is not known exactly (about 15 hours reachable on 2026-11-02); a Director decision on paid retention or a report cadence |
| SFL1-NOTIFY-CHANNEL-1 | SCAN-FAILURE-LEGIBILITY-1 | `docs/product-vision/runtime/hebun-scan-failure-legibility-1-closure.md` | Observability | DEFERRED | A Director decision on a notification channel (cost confirmed first) or on who runs the report and when |
| CIQG1-PROD-ACCEPTANCE-1 | CI-QUALITY-GATES-1 | `docs/product-vision/runtime/hebun-ci-quality-gates-1-closure.md` | Verification gap | DEFERRED | An organic production observation of a fixed runtime path; nothing induced |
| CIQG1-VPS-MEDIA-DRIFT-1 | CI-QUALITY-GATES-1 | `docs/product-vision/runtime/hebun-ci-quality-gates-1-closure.md` | Release drift | DEFERRED | A Director-approved VPS deployment of e8d63a4a with its own verification |
| CIQG1-HANG-ROOT-CAUSE-1 | CI-QUALITY-GATES-1 | `docs/product-vision/runtime/hebun-ci-quality-gates-1-closure.md` | Verification reliability | DEFERRED | Further full runs without a timeout; a timeout reopens it with the watchdog hang report |
| CIQG1-FULL-SUITE-PER-SHA-1 | CI-QUALITY-GATES-1 | `docs/product-vision/runtime/hebun-ci-quality-gates-1-closure.md` | Verification cost | DEFERRED | Director decision on the full-suite trigger or rule for documentation-only commits |
| V1S2-AUTO-PUBLISH-1 | V1-STAGE-2 | `docs/product-vision/runtime/hebun-v1-stage-2-content-calendar-closure.md` | Governance boundary | DEFERRED | Director decision on a governed machine path for scheduled external publication |
| V1S2-BROWSER-UNVERIFIED-1 | V1-STAGE-2 | `docs/product-vision/runtime/hebun-v1-stage-2-content-calendar-closure.md` | Verification gap | DEFERRED | A signed-in read-only render of /operations after release |
| V1S4-BROWSER-UNVERIFIED-1 | V1-STAGE-4 | `docs/product-vision/runtime/hebun-v1-stage-4-profile-team-closure.md` | Verification gap | DEFERRED | A signed-in read-only render of /account by a Governance authority and by a plain member |
| V1S6-BROWSER-UNVERIFIED-1 | V1-STAGE-6 | `docs/product-vision/runtime/hebun-v1-stage-6-plan-usage-closure.md` | Verification gap | DEFERRED | A signed-in read-only render of /account/plan |
| V1S5-BROWSER-UNVERIFIED-1 | V1-STAGE-5 | `docs/product-vision/runtime/hebun-v1-stage-5-support-tickets-closure.md` | Verification gap | DEFERRED | After release, a member files a ticket and the Governance authority changes its status, both signed in |
| V1S5-PROD-MIGRATION-85-1 | V1-STAGE-5 | `docs/product-vision/runtime/hebun-v1-stage-5-support-tickets-closure.md` | Release dependency | DEFERRED | Director-gated production migration of 20261109142723_v1_support_tickets, ledger 85 verified |
| V1S3-BROWSER-UNVERIFIED-1 | V1-STAGE-3 | `docs/product-vision/runtime/hebun-v1-stage-3-notifications-closure.md` | Verification gap | DEFERRED | A signed-in read-only render of /notifications by the Governance authority and by a plain member |
| BR1-PROD-DUMP-DRILL-1 | BR-1 | `docs/product-vision/runtime/hebun-br-1-restore-drill-closure.md` | Verification gap | DEFERRED | A Director decision naming the production dump the drill may read locally; first real RTO |
| BR1-COMPARE-DEPTH-1 | BR-1 | `docs/product-vision/runtime/hebun-br-1-restore-drill-closure.md` | Verification depth | DEFERRED | A Director decision on a row-content digest and a normalized CHECK comparison |
| BR2-SCHEDULE-1 | BR-2 | `docs/product-vision/runtime/hebun-br-2-backup-vault-closure.md` | Operational gap | DEFERRED | Director decision to install the launchd schedule; first production backup verified |
| BR2-OFFSITE-1 | BR-2 | `docs/product-vision/runtime/hebun-br-2-backup-vault-closure.md` | Data durability | DEFERRED | Transport proven against a simulated remote; Director decision on provider, location and cost, then a provider adapter and a first push/pull of .hbk files |
| BR2-MEDIA-VPS-1 | BR-2 | `docs/product-vision/runtime/hebun-br-2-backup-vault-closure.md` | Operational gap | DEFERRED | Director-approved VPS deployment of hebun_media_backup.py and a first verified snapshot |
| BR2-KEY-ESCROW-1 | BR-2 | `docs/product-vision/runtime/hebun-br-2-backup-vault-closure.md` | Data durability | DEFERRED | Director decision where the second vault-key copy lives, recorded by key id only |
| BR2-SEAL-READBACK-PIN-1 | BR-2 | `docs/product-vision/runtime/hebun-br-2-backup-vault-closure.md` | Verification gap | DEFERRED | A fault-injection seam for the post-seal read-back, if worth its cost |
| P6-2-LIVE-WRITE-UNEXERCISED-1 | P6-2-STANDING-RESEARCH-AUTHORIZATION | `docs/product-vision/runtime/hebun-p6-2-standing-research-authorization-closure.md` | Acceptance gap | DEFERRED | Director grants a research mandate and authorizes one brief; revision, decision and audit read back |
| P6-2-GRANTER-RECHECK-1 | P6-2-STANDING-RESEARCH-AUTHORIZATION | `docs/product-vision/runtime/hebun-p6-4-scheduled-research-closure.md` | Authority gap | CLOSED | Closed in code by P6-4 5e73b805: every scheduled run re-checks the granter is an active member holding Governance authority before the model; production run tracked by P6-4-LIVE-RUN-UNEXERCISED-1 |
| PRODMIG-PROMPT-IDLE-DISCONNECT-1 | P6-2-STANDING-RESEARCH-AUTHORIZATION | `docs/product-vision/runtime/hebun-p6-2-standing-research-authorization-closure.md` | Operational reliability | DEFERRED | Director-selected ceremony fix (error listener, reconnect before apply) proven by a bite-proof |
| P6-3-LIVE-SEARCH-UNEXERCISED-1 | P6-3-WEB-RESEARCH | `docs/product-vision/runtime/hebun-p6-production-acceptance-closure.md` | Acceptance gap | CLOSED | Closed by P6-PRODUCTION-ACCEPTANCE: 2026-11-20 scheduled run, 3 web searches, 6 cited sources, disclosure decision committed |
| P6-3-SEARCH-DURATION-1 | P6-3-WEB-RESEARCH | `docs/product-vision/runtime/hebun-p6-3-web-research-closure.md` | Operational reliability | DEFERRED | First authorized run within the function duration, or a recorded duration setting covering 90 s |
| P6-4-LIVE-RUN-UNEXERCISED-1 | P6-4-SCHEDULED-RESEARCH | `docs/product-vision/runtime/hebun-p6-production-acceptance-closure.md` | Acceptance gap | CLOSED | Closed by P6-PRODUCTION-ACCEPTANCE: 2026-11-20 08:00 run filed a sourced report; filing audit row and disclosure decision read back |
| P6-4-AUTHORIZER-ATTRIBUTION-1 | P6-4-SCHEDULED-RESEARCH | `docs/product-vision/runtime/hebun-p6-4-scheduled-research-closure.md` | Attribution | DEFERRED | Director decision on a machine actor for data-use evidence and dispatch-cap rows, with its own migration |
| P6-4-SCAN-LIMIT-1 | P6-4-SCHEDULED-RESEARCH | `docs/product-vision/runtime/hebun-p6-4-scheduled-research-closure.md` | Scale | DEFERRED | More than 25 tenants with an authorization; then a cursor or a second tick |
| P5-1-SIGNED-IN-RENDER-1 | P5-1-MOCK-REMOVAL | `docs/product-vision/runtime/hebun-p5-1-mock-removal-closure.md` | Acceptance gap | DEFERRED | One signed-in production read of /hr, /finance, /legal and /agents on TRH, by P5-9 |
| P5-1-L4-BITE-PROOF-TIMEOUT-1 | P5-1-MOCK-REMOVAL | `docs/product-vision/runtime/hebun-p5-1-mock-removal-closure.md` | CI reliability | DEFERRED | None for P5; a second timeout reopens it |
| P5-2-LIVE-ROLE-UNOBSERVED-1 | P5-2-ROLE-BRIEF | `docs/product-vision/runtime/hebun-p5-2-role-brief-closure.md` | Acceptance gap | DEFERRED | One production agent draft on TRH carrying its role, with agent-mandate authorized, by P5-9 |
| P5-2-ASSISTANCE-ADD-CLASS-UX-1 | P5-2-ROLE-BRIEF | `docs/product-vision/runtime/hebun-p5-2-role-brief-closure.md` | Product gap | DEFERRED | Director decision to offer renew on the assistance card when the policy holds a pair the decision lacks |
| P5-3-TEMPLATE-UNOBSERVED-1 | P5-3-AGENT-TEMPLATES | `docs/product-vision/runtime/hebun-p5-3-agent-templates-closure.md` | Acceptance gap | DEFERRED | P5-9 sets up the Content and Research agents on TRH from templates and reads back their mandates |
| P5-3-MANDATE-PARTIAL-UNDRIVEN-1 | P5-3-AGENT-TEMPLATES | `docs/product-vision/runtime/hebun-p5-3-agent-templates-closure.md` | Test coverage | DEFERRED | A mandate-writer test seam, if step 2 ever becomes refusable on its own |
| P5-4-LIMITS-UNOBSERVED-1 | P5-4-PLAN-ENTITLEMENTS | `docs/product-vision/runtime/hebun-p5-4-plan-entitlements-closure.md` | Acceptance gap | DEFERRED | P5-9: a Free tenant refused a second agent and a schedule, a Pro tenant admitted, an own-key call excluded from the plan count |
| P5-5-RUN-UNOBSERVED-1 | P5-5-SCHEDULED-AGENT-TASK | `docs/product-vision/runtime/hebun-p5-5-scheduled-agent-task-closure.md` | Acceptance gap | DEFERRED | P5-9: trigger secret set and switch on, a tenant with its own key and a granted template, one Monday run filing a draft with its ledger row filed |
| EB-SEC-1 | ENGINEERING-BRIDGE-INFRASTRUCTURE-1 | `docs/product-vision/runtime/hebun-engineering-bridge-infrastructure-closure.md` | Security | DEFERRED | Director approval for a change in Python Projects: door as login shell, `user@1005.service` masked |
| EB-REBOOT-1 | ENGINEERING-BRIDGE-INFRASTRUCTURE-1 | `docs/product-vision/runtime/hebun-engineering-bridge-infrastructure-closure.md` | Acceptance gap | DEFERRED | A planned reboot of ASUS, then the service reconnects by itself |
| EB-LINUX-MEMORY-1 | ENGINEERING-BRIDGE-INFRASTRUCTURE-1 | `docs/product-vision/runtime/hebun-engineering-bridge-infrastructure-closure.md` | Acceptance gap | DEFERRED | A task on ASUS that measures `tsc` and `eslint` under the 4 GB limit |
| EB-PUBLIC-REPO-1 | ENGINEERING-BRIDGE-INFRASTRUCTURE-1 | `docs/product-vision/runtime/hebun-public-guard-bridge-reviewer-1-closure.md` | Security | CLOSED | Director decision 2026-12-22: the repository stays public on the free plan, with the public-content guard |
| P0-ADDRESS-GUARD-UNDERSCORE-FP-1 | P0-IDENTITY-ADDRESS-GUARD | `docs/product-vision/runtime/hebun-p0-identity-address-guard-closure.md` | False positive (safe direction) | DEFERRED | Whole formatting-run scan with a 16+ run regression test |
| P0-ADDRESS-GUARD-WEB-SEARCH-1 | P0-IDENTITY-ADDRESS-GUARD | `docs/product-vision/runtime/hebun-p0-identity-address-guard-closure.md` | External AI disclosure | DEFERRED | Director product decision on native web search |
| P0-ADDRESS-GUARD-MEDIA-EGRESS-1 | P0-IDENTITY-ADDRESS-GUARD | `docs/product-vision/runtime/hebun-p0-identity-address-guard-closure.md` | External AI disclosure | DEFERRED | A phase applying the check at the media transports |
| P0-ADDRESS-GUARD-MALFORMED-IDENTITY-1 | P0-IDENTITY-ADDRESS-GUARD | `docs/product-vision/runtime/hebun-p0-identity-address-guard-closure.md` | Availability | DEFERRED | Read-only production census of member addresses before release |
| PUBLIC-GUARD-LIMITS-1 | PUBLIC-GUARD-BRIDGE-REVIEWER-1 | `docs/product-vision/runtime/hebun-public-guard-bridge-reviewer-1-closure.md` | Security | DEFERRED | Director decision on a private place for security detail and production records |
| EB-ASUS-REVIEWER-ROLE-1 | PUBLIC-GUARD-BRIDGE-REVIEWER-1 | `docs/product-vision/runtime/hebun-public-guard-bridge-reviewer-1-closure.md` | Operational dependency | DEFERRED | An approved ASUS update, then one task reviewed by `mac/claude-reviewer` |
| EB-REVIEWER-IDENTITY-1 | PUBLIC-GUARD-BRIDGE-REVIEWER-1 | `docs/product-vision/runtime/hebun-public-guard-bridge-reviewer-1-closure.md` | Review integrity | DEFERRED | Checkable evidence of a separate reviewer session, or explicit Director acceptance |
| USAGE-ADMIN-UNRECORDED-1 | PLAN-ROUTING-USAGE-1 | `docs/product-vision/runtime/hebun-plan-routing-usage-1-closure.md` | Measurement completeness | DEFERRED | Director decision to extend the admin usage page |
| USAGE-ACTIVITY-ROWS-1 | PLAN-ROUTING-USAGE-1 | `docs/product-vision/runtime/hebun-plan-routing-usage-1-closure.md` | Activity legibility | DEFERRED | Production numbers observed after release, then a decision |
| REPORT-CONTEXT-PRODUCTION-1 | HEBY-REPORT-CONTEXT-1 | `docs/product-vision/runtime/hebun-heby-report-context-1-closure.md` | Production evidence | CLOSED | Closed by the live test of 2026-12-24: three questions about one invented report |
| REVISION-SENSITIVE-TEXT-1 | HEBY-REPORT-CONTEXT-1 | `docs/product-vision/runtime/hebun-revision-sensitive-text-1-closure.md` | External AI disclosure | CLOSED | Closed in code by REVISION-SENSITIVE-TEXT-1: such a draft is refused before the model is asked |
| HEBY-ARITHMETIC-1 | HEBY-DECISION-ADVICE-1 | `docs/product-vision/runtime/hebun-heby-decision-advice-1-closure.md` | Answer quality | DEFERRED | The same set on a stronger model, then a Director decision |
| HEBY-TABLE-RENDER-1 | HEBY-DECISION-ADVICE-1 | `docs/product-vision/runtime/hebun-experience-2-f1-closure.md` | Answer legibility | CLOSED | Closed by EXPERIENCE-2-F1: a table in an answer is shown as a table |
| STALE-BUILD-CACHE-1 | LIVE-CSS-1 | `docs/product-vision/runtime/hebun-live-css-1-closure.md` | Release integrity | DEFERRED | A Next.js upgrade, or the fault seen again: then try the cache for production builds once more |
| ATG1-PROD-MIGRATION-1 | AGENT-TASK-GRANT-1 | `docs/product-vision/runtime/hebun-agent-task-grant-1-closure.md` | Release safety | DEFERRED | Migration 95 through the production migration ceremony, ledger and digest 47d4ee3a verified, BEFORE the code deploys; without the table every assignment and revision is refused. Order, failure cases and rollback: `hebun-agent-task-grant-1-release-plan.md` |
| ATG1-OTHER-DOORS-1 | AGENT-TASK-GRANT-1 | `docs/product-vision/runtime/hebun-agent-task-grant-1-closure.md` | Technical debt | DEFERRED | Operations, research, scheduled agents and work-state proposals are outside the grant: a Director decision for each on whether it must require one |
| ATG1-TEST1-COUNT-1 | AGENT-TASK-GRANT-1 | `docs/product-vision/runtime/hebun-agent-task-grant-1-closure.md` | Measurement completeness | DEFERRED | The row of the one unattributed call of 2026-12-27 read and matched to its feature, before TEST-1 restarts |
| ATG1-OWN-DRAFT-1 | AGENT-TASK-GRANT-1 | `docs/product-vision/runtime/hebun-agent-task-grant-1-closure.md` | External AI disclosure | CLOSED | Director decision 2026-12-27, closed in code before any push: a draft travels under a grant only when the record shows it was written by a person or under a grant |
| ATG1-DRAFT-SCAN-1 | AGENT-TASK-GRANT-1 | `docs/product-vision/runtime/hebun-agent-task-grant-1-closure.md` | External AI disclosure | CLOSED | Withdrawing a grant works without the draft comparison, a model call or a loaded panel; security tests and an independent review passed 2026-12-27. The comparison itself stays slow for large organizations and is a stated limit: a stored normalized digest before an organization holds tens of thousands of model messages |
| ATG1-HUMAN-COPY-1 | AGENT-TASK-GRANT-1 | `docs/product-vision/runtime/hebun-agent-task-grant-1-closure.md` | External AI disclosure | DEFERRED | A person who changes model text and files it as a new draft vouches for it, and Hebun cannot tell. A Director decision on whether the panel must warn at the moment such a draft is accepted or named |
| AWP1-TITLE-1 | AGENT-WORK-PACKAGE-1 | `docs/product-vision/runtime/hebun-agent-work-package-1-closure.md` | Product usefulness | DEFERRED | Solved for the tasks of a plan by HEBY-COORDINATOR-1. Still open: a Director data-policy decision on sending the title of a work item outside a plan |
| HC1-PROD-MIGRATION-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | Release safety | CLOSED | — |
| HC1-CONTENT-KNOWLEDGE-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | Product usefulness | DEFERRED | Technical debt: the card says why a content task made no call, and the plan warns before approval, when no Knowledge is approved for public use |
| HC1-PROPOSAL-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | Product usefulness | DEFERRED | Technical debt: a proposal that was not approved survives a reload |
| HC1-WORK-CLOSE-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | Product usefulness | DEFERRED | Technical debt: a finished plan offers to declare its work items complete |
| HC1-OWN-KEY-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | External AI disclosure | DEFERRED | Before an organization with its own Anthropic key uses plans: the planning calls go through that organization's connection |
| HC1-OUTPUT-KIND-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | Product usefulness | DEFERRED | Built in TASK-OUTPUT-1, not released; closes with its release |
| HC1-CLAIM-CHECK-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | Product usefulness | DEFERRED | Built in TASK-OUTPUT-1, not released; closes with its release |
| HC1-HANDOVER-CHECK-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | Product usefulness | DEFERRED | Built in TASK-OUTPUT-1, not released; closes with its release |
| HC1-WITHHELD-REASON-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | UX failure legibility | DEFERRED | Technical debt: the reason of a withheld answer survives a reload |
| HC1-SESSION-WORDING-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | UX failure legibility | DEFERRED | Technical debt: an ended session asks to sign in again |
| HC1-DOMAIN-SEARCH-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | Product usefulness | DEFERRED | Technical debt accepted by the Director: the next kind of work is tried when an area has no eligible agent |
| HC1-KIND-COUNT-1 | HEBY-COORDINATOR-1 | `docs/product-vision/runtime/hebun-heby-coordinator-1-closure.md` | Product usefulness | DEFERRED | Technical debt accepted by the Director: at most three kinds of work are used |
| TO1-MEASURE-1 | TASK-OUTPUT-1 | `docs/product-vision/runtime/hebun-task-output-1-closure.md` | Release safety | DEFERRED | Criterion NOT met (17 of 20 harmless long drafts, bar 18); accepted by the Director as a controlled exception. Next evidence: real tasks in TEST-3 |
| TO1-TR-LONG-1 | TASK-OUTPUT-1 | `docs/product-vision/runtime/hebun-task-output-1-closure.md` | Product usefulness | DEFERRED | Technical debt: harmless long Turkish drafts are withheld too often (3 of 10); measured on real tasks in TEST-3, no safety rule loosened |
| TO1-KNOWLEDGE-1 | TASK-OUTPUT-1 | `docs/product-vision/runtime/hebun-task-output-1-closure.md` | Product usefulness | BLOCKED | Before TEST-3: the Director adds approved Knowledge on what agents produce and whom the organization serves |
| TO1-UNPLANNED-1 | TASK-OUTPUT-1 | `docs/product-vision/runtime/hebun-task-output-1-closure.md` | Product usefulness | DEFERRED | Technical debt: the original request of a draft outside a plan is compared with its revision |
| TO1-CONTENT-1 | TASK-OUTPUT-1 | `docs/product-vision/runtime/hebun-task-output-1-closure.md` | Product usefulness | DEFERRED | Technical debt: public content drafts are checked for delivery too |
| AR1-STOP-WAIT-1 | AGENT-REVOCATION-1 | `docs/product-vision/runtime/hebun-agent-revocation-1-closure.md` | Agent authority | DEFERRED | Technical debt: model calls hold no database connection while they wait, or stopping has its own |
| AR1-LAST-MOMENT-1 | AGENT-REVOCATION-1 | `docs/product-vision/runtime/hebun-agent-revocation-1-closure.md` | Agent authority | DEFERRED | Technical debt: the schedule and data-use authorizations are read in the transaction that admits the call |
| AR1-UPLOAD-1 | AGENT-REVOCATION-1 | `docs/product-vision/runtime/hebun-agent-revocation-1-closure.md` | Agent authority | DEFERRED | Technical debt: an upload in progress is cancelled when its agent is stopped |
| AR1-CLOCK-1 | AGENT-REVOCATION-1 | `docs/product-vision/runtime/hebun-agent-revocation-1-closure.md` | Agent authority | DEFERRED | Technical debt: work and stops are ordered by a database counter instead of clocks |
| AR1-PLAN-STEP-1 | AGENT-REVOCATION-1 | `docs/product-vision/runtime/hebun-agent-revocation-1-closure.md` | Product usefulness | DEFERRED | Technical debt: a step whose permit can no longer be used may be proposed again |
| CA1-REACH-1 | CONNECTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-connection-authority-1-closure.md` | Provider security | DEFERRED | Director decision: who may use a connection through the Drive file picker, not only manage it |
| CA1-DEPARTURE-1 | CONNECTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-connection-authority-1-closure.md` | Provider security | DEFERRED | Schema decision: which connections are personal, and what stops when a member leaves |
| CA1-PROVIDER-REVOKE-1 | CONNECTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-connection-authority-1-closure.md` | Provider security | DEFERRED | Technical debt: ending a connection also revokes the grant at the provider |
| CA1-HISTORIC-ROWS-1 | CONNECTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-connection-authority-1-closure.md` | Provider security | CLOSED | — |
| CA1-REVOKED-SECRET-1 | CONNECTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-connection-authority-1-closure.md` | Provider security | DEFERRED | Technical debt: a revoked credential's encrypted material is destroyed, not only marked |
| CA1-DRAFT-1 | CONNECTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-connection-authority-1-closure.md` | Product usefulness | DEFERRED | Technical debt: an abandoned switch draft no longer blocks publishing |
| CA1-ERROR-PAGE-1 | CONNECTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-connection-authority-1-closure.md` | UX failure legibility | DEFERRED | Technical debt: a database failure in the last step of a return shows a sentence |
| CA1-NO-DELEGATE-1 | CONNECTION-AUTHORITY-1 | `docs/product-vision/runtime/hebun-connection-authority-1-closure.md` | Governance continuity | DEFERRED | Technical debt: a governed organization keeps someone who can manage its connections |
| T1A-DISCONNECT-1 | EXPERIENCE-2-T1A | `docs/product-vision/runtime/hebun-experience-2-t1a-closure.md` | Provider security | DEFERRED | Technical debt: Google, YouTube and GitHub connections can be ended inside Hebun |
| T1A-WIDE-DRIVE-1 | EXPERIENCE-2-T1A | `docs/product-vision/runtime/hebun-experience-2-t1a-closure.md` | Provider security | DEFERRED | Technical debt: the earlier wider read-only Drive permissions are no longer supported in code |
| CA1-LIVE-CHECK-1 | EXPERIENCE-2-T1A | `docs/product-vision/runtime/hebun-experience-2-t1a-closure.md` | Provider security | DEFERRED | Open control: a signed-in person checks the connection pages with and without authority |
| CI-CHILD-STALL-1 | NEXT-SECURITY-UPGRADE-1 | `docs/product-vision/runtime/hebun-next-security-upgrade-1-closure.md` | Operational gap | DEFERRED | Technical debt: the cause of a child test process that stalls in CI is found, or the runner reports a stall separately |
| T2A-SWITCH-1 | EXPERIENCE-2-T2A | `docs/product-vision/runtime/hebun-experience-2-t2a-closure.md` | Agent authority | DEFERRED | Technical debt: the Claude on/off control is read in the transaction that admits the call |
| T2A-RESUME-1 | EXPERIENCE-2-T2A | `docs/product-vision/runtime/hebun-experience-2-t2a-closure.md` | Product usefulness | DEFERRED | Built on `feat/experience-2-t2a`: the sealed draft table and its plan. Closes with the Director's approval of migration 97 and the release |
