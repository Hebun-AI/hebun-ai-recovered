# AGENT-TASK-GRANT-1 — a person's data permission for one agent on one work item

An agent could be asked for a draft only when the whole organization had permitted every agent's role to be sent to
the external model. This phase adds a narrower choice: a person permits ONE agent, on ONE work item, to have NAMED
records sent, for at most 24 hours, within a call and a cost limit.

## What changed

- A new insert-only table, `agent_task_data_grants` (migration 95, additive). A grant and its withdrawal are rows in
  one lineage, each tied to a Governance decision. The database refuses a non-human author, an update and a delete.
- A grant names exact records: accepted draft revisions, public-cleared Knowledge versions and, separately, one exact
  revision of the agent's role text. At most five records; a longer record is refused, never cut.
- Assigning or revising work under a grant sends the instruction, the named records, the agent's own draft when it is
  revised, and the role only if named. No workspace source, no conversation, no other author's draft.
- The model gate reads the grant again. It then counts the grant's calls and worst-case cost and records the new charge
  inside the lock and transaction the dispatch cap already used. A refused call takes nothing from the shared budget.
- Where a grant was ever recorded, assigning and revising never fall back to the wider ordinary context.
- The Knowledge an agent was given under a grant is recorded with its draft as a person's selection, so the reviewer of
  the draft sees it. A refused call names its grant and is charged nothing. An unreadable record is not called changed.
- The panel sits beside the existing assign and revise controls. Nothing is preselected.

What stays: the organization's own authorization, its withdrawal, the platform policy, the processor attestation and the
operator switch all still decide. Work without a grant sends the same request and records the same evidence as before.
A grant widens no action an agent may take.

## Existing tests that changed, and why

- 66 files pin the migration count, the newest migration or the release digest: 94 to 95, digest `47d4ee3a…`.
- Census files name the new table, its human-only check, the new seam and the new audit reader.
- Bite-proof anchors and source pins in `apf5-egress-continuity`, `ap3-dispatch-safety-cap`, `agent-execution-1`, `heby-workflow-1`,
  `ra-prep-1`, `external-ai-data-use-b2`, `p5-2-role-brief` and `l1b-agent-lifecycle-governance` follow the changed lines.
- `agent-execution-2/specialist-contract.ts` lets the client action carry a mandate id; role text stays forbidden.

## Limits

- **Technical debt (ATG1-OTHER-DOORS-1).** Operations, research, scheduled agents and work-state proposals are outside
  the grant. They never read one, gain nothing from one, and stay under the organization's own authorization, so the
  narrow choice this phase adds does not exist there. The panel says so. Extending it needs a Director decision per door.
- Records are resolved just before the model gate. A record that loses its acceptance or clearance in that short moment
  is still sent. The grant itself is read again at the gate and under the lock.
- The cost is an estimate from list prices, not an invoice. A model with no known price is refused under a grant.
- Contact details and credential-like text are caught. Other private content inside an accepted draft is not recognised;
  the person chooses the records.
- The person's instruction is sent as written.
- **The agent's own draft (ATG1-OWN-DRAFT-1).** A revision under a grant sends the agent's own current draft, accepted or
  not and not named in the grant. If the agent wrote it earlier without a grant, with the organization's wider context,
  the draft can carry text from that context. Between agents only accepted, named revisions travel.
- An accepted draft that is too long or holds contact details is offered in the panel and refused when chosen.
- Governance authority is checked just before the transaction that records a grant, as for other Governance decisions
  here; authority revoked in that instant can still yield one grant.
- Authorship is per revision: an agent that once revised another author's draft counts as the author of that revision.

## Open question — the TEST-1 call count (ATG1-TEST1-COUNT-1)

On the day of TEST-1 the product showed two call counts that differ by one. They count different things: one counts
calls on the platform's key, the other every recorded call. The extra call most likely belongs to another scheduled
feature. This is an inference: the call's own row was not read. The question is closed only by reading that row, and
TEST-1 does not restart before then. The numbers are kept in the private test log.

Release order, failure cases and rollback: `hebun-agent-task-grant-1-release-plan.md`.

## Closure Contract (v1)

- Phase: AGENT-TASK-GRANT-1
- Owner: `apps/dashboard/src/features/agent-task-grant/` with `apps/dashboard/src/db/schema/agent-task-data-grant.ts`
- Reached state: VERIFIED
- Implementation commit: THIS COMMIT
- Verification level: V3 — authority, schema, external model disclosure and tenant isolation change
- Verification evidence: the full suite on the final source, 1202 passed, 0 failed, 2 excluded by the released manifest, in five parallel copies. `tests/agent-task-grant-1/` runs the real gate, admission and transport over a real database with a captured network: 15 requests read as bytes, and concurrent requests stopped at the call and the cost limit. 35 guards were removed one at a time in a separate copy and each removal failed that test; the script is not in the repository. tsc, eslint and the production build are clean. The panel was rendered with invented data at 390 px. An independent review found one high, two medium and three low findings: the high one (another author's unaccepted draft could be revised under a grant) and the shared-budget one are fixed and tested, the wording is corrected, and the rest are listed under Limits. A second review confirmed the fixes. A new reviewer then read the whole final change: nothing blocked a commit; granted Knowledge missing from the draft's evidence, a failed read recorded as an absence, and a too wide test exception were fixed, and the suite, the removals and the build were run again on that source. The same reviewer confirmed those fixes
- Test environment: local macOS, Node 24, throwaway PostgreSQL 18 clusters with locale C, a captured network instead of the provider; no model call and no production access
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not deployed
- Deferred risks: ATG1-PROD-MIGRATION-1 (DEFERRED); ATG1-OTHER-DOORS-1 (DEFERRED); ATG1-TEST1-COUNT-1 (DEFERRED); ATG1-OWN-DRAFT-1 (DEFERRED)
- Director approvals: development in a separate worktree and free local tests, 2026-12-27. Local commit on `feat/agent-task-grant-1`, 2026-12-27. Push, pull request, production migration and release are separate gates.

## Weekly three questions

1. **What did we learn?** A permission for one task is only as narrow as the least obvious text the task carries: the draft being revised was the one record nobody had named.
2. **How does this improve Turkish Rug House?** One agent can be given one accepted text for one job, without opening every agent's role to the model.
3. **How does this become part of Hebun AI?** Handing an accepted result to the next agent needs exactly this record; the next stage prepares it for the person to approve.
