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
- **A draft travels under a grant only when its origin is on record** (ATG1-OWN-DRAFT-1). For a revision: one model call
  wrote it, that call ran under a grant for the same work item and agent, and that grant named nothing the present one
  does not. For a named, accepted draft: a person wrote it, or such a call did. A person's
  revision counts only when every earlier revision, and every stored text it repeats, is verified as well. The link is read from the draft's message,
  the audit row of its call and the grant. A missing, doubled or different record blocks the draft; a failed read is
  reported as a failed read. Every agent draft older than grants is therefore blocked. No draft is changed or deleted, and
  the panel says how many accepted drafts are not offered.
- **Withdrawing does not depend on the draft list** (ATG1-DRAFT-SCAN-1). A control at the top of the work card ends every agent's
  permission for that work. It is there as soon as the card is, before the card reads anything, and stays when the agents, drafts, Knowledge or the
  panel cannot be read. The server reads only the grant table and the person's Governance authority. An unreadable authority is reported
  as unreadable, not as missing. Draft comparisons run one at a time in a process, so they never take every database
  connection. It needs no loaded revision: when two people write at once it asks again. If one agent's permission cannot
  be ended, the others still are, and the person is told. The request goes to `/api/agent-task-grant/withdraw`, not to a server action, because a browser
  sends the server actions of one tab one at a time, so a withdrawal would have waited for the running model call.
- **What a withdrawal does to calls:**
  - Not yet admitted: refused, whatever was read before. Admission and withdrawal take the same grant row, so once a
    withdrawal is recorded no call is admitted. A withdrawal can wait for one admission, a short database step without a
    model call.
  - Already admitted: it cannot be called back. The provider has, or is about to get, the request; there is no retry and
    no second request. Its charge stays counted, its answer is filed as a draft, and that draft waits for a person's review.
- The panel sits beside the existing assign and revise controls. Nothing is preselected.

What stays: the organization's own authorization, its withdrawal, the platform policy, the processor attestation and the
operator switch all still decide. Work without a grant sends the same request and records the same evidence as before.
A grant widens no action an agent may take.

## Existing tests that changed, and why

- Twelve censuses name the withdrawal route. Two of them also pin it: POST only, another site refused before the session
  is read, and the panel's only request goes to that address.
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
- A draft made under a grant can be revised only under a grant for the same work item and agent that names at least the
  same records and the same role revision. After a narrower grant, retire it and ask for a new draft: an open draft blocks a new one.
- **Data leak risk: model text a person changes and files again (ATG1-HUMAN-COPY-1).** An older agent draft can hold text
  from the organization's wider context. If a person copies it into a NEW draft with any change beyond spacing, even one
  character, and names no model message, Hebun records it as that person's text and cannot tell that it is not. Once a
  person accepts that draft and names it in a grant, the wider text can reach the external model. Nothing in the code
  stops this; the only protection is the person who writes, accepts and names the draft, so that person must read it for
  text that may not be shared. An unchanged copy, or any revision of the unverified draft itself, stays blocked.
- A person's draft stops being sendable if a model later returns exactly the same text outside a grant. It fails closed.
- Comparing texts reads every stored text of the organization at least once per accepted draft a person wrote, and
  again for each earlier or matching text. Comparisons wait for one another within a server process, for all
  organizations, so many open panels make a grant or a run that names a draft wait: measured in the review with 20,000
  long messages, about 7 seconds behind eight panels. One comparison is ended after 10 to 21 seconds and the
  draft counts as unread: the panel, the grant or the run is refused as unavailable. Withdrawing does not wait for any
  of this. A stored digest of each text would remove the cost.
- Withdrawing still needs a database connection and the person's browser. When every connection stays taken, it
  is refused after some seconds as unavailable, the permission stays in force, and the person must ask again. Browsers
  that do not send `Sec-Fetch-Site` (Safari before 16.4) cannot withdraw.
- The control is on the card of a selected, in-service work item. For a retired item, or when the page cannot read its
  work items, there is no control; the permission still ends by itself within 24 hours, and the organization's own
  authorization can be withdrawn at any time.
- A panel that was open in another tab or window shows the old state until it is read again. The server decides.
- An accepted draft written under one grant and named in another travels as it was accepted. The first grant's records are
  not checked again at that moment.
- Work that never had a grant is unchanged: its revision still follows the organization's own authorization, which covers
  that wider context.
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
- Verification evidence: the full suite on the final source, 1202 passed, 0 failed, 2 excluded by the released manifest, in five parallel copies. `tests/agent-task-grant-1/` runs the real gate, admission and transport over a real database with a captured network: 24 requests read as bytes, and concurrent requests stopped at the call and the cost limit. 55 guards were removed one at a time in a separate copy and each removal failed that test; the script is not in the repository. tsc, eslint and the production build are clean. The panel was rendered with invented data at 390 px. An independent review found one high, two medium and three low findings: the high one (another author's unaccepted draft could be revised under a grant) and the shared-budget one are fixed and tested, the wording is corrected, and the rest are listed under Limits. A second review confirmed the fixes. A new reviewer then read the whole final change: nothing blocked a commit; granted Knowledge missing from the draft's evidence, a failed read recorded as an absence, and a too wide test exception were fixed, and the suite, the removals and the build were run again on that source. The same reviewer confirmed those fixes. The draft-origin check was added after the first local commit, 816dcf29, on the Director's decision, and the counts above are from the source with that check: 1200 passed in the parallel run, and the two backup drills that need pg_dump 18 passed when run again with it on the path. An independent reviewer of that check showed that text blocked as an agent's draft passed when a person filed it again; copies, edits and copies of edits are now blocked, and the reviewer confirmed that nothing in the code blocks a push. Withdrawal was then separated from the draft comparison (ATG1-DRAFT-SCAN-1), and these counts replace the ones above. Full suite: 1184 passed and 18 failed, all 18 because lists of routes and network callers did not name the new route and its control. The lists were corrected without changing the product source, and the 18, every changed test and every test that reads the test folder passed on the corrected tree, 165 in all; one of them, `github4-repository-activity/bite-proofs`, timed out once and passed when run alone; the cause is NOT VERIFIED. The other tests were not repeated. 72 guards removed one at a time, each removal caught; 38 requests read as bytes. Tested for withdrawal: every other record unreadable, authority unreadable, one of two failing, three calls held at the provider, a call halfway through admission, twelve calls against four withdrawals, granting at the same moment, five panels comparing 2,000 long messages, a blocked and a silent database connection, another site, another organization, a member without authority. An independent reviewer found that a full connection pool told the real authority they had none, that several panels could take every connection, and that a stuck comparison would hold up all later ones; all three are fixed, and the reviewer confirmed that the risk may be closed and nothing blocks a push. After that confirmation one deadline check, which the reviewer had asked for, was added inside a loop. It was pushed before it had a test of its own; the test was added afterwards, both deadline checks were removed one at a time and each removal was caught, and an independent reviewer read the check. Not checked: withdrawing in a real browser with a signed-in session, which is an acceptance criterion of the pull request
- Test environment: local macOS, Node 24, throwaway PostgreSQL 18 clusters with locale C, a captured network instead of the provider; no model call and no production access
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not deployed
- Deferred risks: ATG1-PROD-MIGRATION-1 (DEFERRED); ATG1-OTHER-DOORS-1 (DEFERRED); ATG1-TEST1-COUNT-1 (DEFERRED); ATG1-OWN-DRAFT-1 (CLOSED); ATG1-DRAFT-SCAN-1 (CLOSED); ATG1-HUMAN-COPY-1 (DEFERRED)
- Director approvals: development in a separate worktree and free local tests, 2026-12-27. Local commit on `feat/agent-task-grant-1`, 2026-12-27. Push of 816dcf29 and 3837c61c together, 2026-12-27. Push of 79efd76a and c43adc8f, with a verification follow-up, 2026-12-27. Pull request, production migration, merge and release are separate gates.

## Weekly three questions

1. **What did we learn?** A permission for one task is only as narrow as the least obvious text the task carries: the draft being revised was the one record nobody had named.
2. **How does this improve Turkish Rug House?** One agent can be given one accepted text for one job, without opening every agent's role to the model.
3. **How does this become part of Hebun AI?** Handing an accepted result to the next agent needs exactly this record; the next stage prepares it for the person to approve.
