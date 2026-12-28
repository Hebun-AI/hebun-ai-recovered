# HEBY-COORDINATOR-1 — one goal becomes a chain of agent tasks a person approves

Hebun could prepare the next agent task, but a person still had to open every work item and decide what the chain was.
Now a person writes one goal. Heby proposes the tasks, their order, the agent and the instruction for each; the person
edits and approves; Hebun prepares every following task and its permission as the drafts are accepted.

## What changed

- **A goal becomes a plan** (`/heby?plan=new`). One model call, which is sent the goal and nothing else from the
  organization. Its answer must have a closed shape; anything more or malformed is refused and nothing is written.
- **Hebun chooses the agents, not the model.** The model names a kind of work; the agent comes from the organization's own
  records of responsibility. The person sees it and may choose another responsible agent.
- **One approval, one transaction.** The plan, its work items, order and handovers are stored together or not at all, in
  two insert-only tables. The same approval repeated gives the same plan; the same request with other words is refused. It then starts the first task through the
  released work package and permits that agent only.
- **The agent is told its task (AWP1-TITLE-1, for plan tasks).** The title and instruction the person read and approved
  are sent with the fixed instruction. The title of a work item outside a plan is still not sent; a plan with one task is
  the way to have it sent.
- **It resumes.** Where a plan stands is read from the released records of permissions, drafts and acceptances, never from
  a stored status. A closed browser, a failed call or a reload shows the same next step; nothing is asked again by itself. A draft that a person corrected and accepted finishes its task,
  and the next agent reads the corrected text.
- **A plan's tasks stay in their plan.** They are not offered, and not accepted by id, as the next task of other work.

What stays: who may permit, the data classes, the calls, cost and time limits of each permission, the dispatch cap, the
person's review of every draft. No agent, schedule or model path approves or continues a plan.

## Existing tests that changed, and why

Pins that count what exists: migrations 95 to 96 with the new newest file and digest, one more human-only constraint, one
more server-action file, one more migration whose text names Instagram (as the destination of a content task), the callers
of the released generator, id minter and work reader. No security assertion was removed or loosened.

## Limits

- HC1-PROD-MIGRATION-1: migration 96 must be applied before the code deploys (`hebun-heby-coordinator-1-release-plan.md`).
- HC1-CONTENT-KNOWLEDGE-1: a content task needs at least one Knowledge record approved for public use. Without one Hebun
  makes no call, as released, but the card only says that no draft was written, not why. Approving such a record lets the
  same task continue.
- HC1-PROPOSAL-1: a proposal nobody approved is not stored. A reload loses it, and a new one is a new model call.
- HC1-WORK-CLOSE-1: a finished plan does not declare its work items complete. The person does that in Work.
- A kind of work without a matching area in the organization has no proposed agent; the person chooses.
- An approved plan cannot be changed. The person may stop it and approve a new one.
- HC1-OWN-KEY-1: the call that proposes a plan uses Hebun's platform connection, like the older planning calls, also when the
  organization has its own Anthropic key. The agents' drafts use the organization's key.
- Order is proposed, not forced: a person may open and start a later task first. The card names the drafts it then lacks.
- The progress list names the planned agent, also when the person started another one for that task.
- The model is asked for at most four tasks, because a longer answer can be cut off; a cut-off answer is refused as unusable.
- A member without Governance authority sees the goal form; using it is refused.

## Closure Contract (v1)

- Phase: HEBY-COORDINATOR-1
- Owner: `apps/dashboard/src/features/heby-coordination/` with `apps/dashboard/src/components/agents/coordination-plan.tsx`
- Reached state: VERIFIED
- Implementation commit: THIS COMMIT
- Verification level: V3 — new tables, a new external model call and a new caller of the task permission, so schema, authority and provider boundaries need the full suite
- Verification evidence: the full suite ran on the first commit of the branch (5e0faaf0) in four isolated copies: 1198 test files passed, 10 failed, 2 excluded by the released manifest. All 10 were counts of existing files that did not yet name the new server-action file or the new migration, or bite-proofs that build on those counts; no security assertion among them. They were corrected and passed. One independent review with clean context found no P0 or P1. Three of its findings were fixed after that run: other words under a recorded request, a draft corrected by a person, and an answer too long for the output limit; the rest are under Limits. Nobody else has read those fixes. On the final source these passed again: `tests/heby-coordinator-1/` over a real database with a captured provider and its 11 bite-proofs, `tests/agent-work-package-1/` and its 8, the bite-proofs of `cmdb2-canonical-command-l2` and `heby-nav-0`, and the five other suites that name the changed files; also tsc, eslint and the production build with a larger Node heap (the default heap ran out locally). The full suite on the final source is the pull request's own check. In a browser with a stubbed model, before those fixes, a plan of three agents was run to the end at 1280 px and 390 px with a page change in the middle and three fast clicks on every step: 1 call for the plan, 3 for the drafts, 3 permissions given and ended. A content task without public Knowledge made no call. A member saw no plan
- Test environment: local macOS, Node 24, a throwaway PostgreSQL 18 cluster, a stubbed provider and refused outbound requests; no model call and no production access
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not deployed
- Deferred risks: HC1-PROD-MIGRATION-1 (DEFERRED); HC1-CONTENT-KNOWLEDGE-1 (DEFERRED); HC1-PROPOSAL-1 (DEFERRED); HC1-WORK-CLOSE-1 (DEFERRED); HC1-OWN-KEY-1 (DEFERRED)
- Director approvals: the authority change, the schema change, development, tests, commit, push and pull request, 2026-12-28. Production migration, merge and release are not approved.
