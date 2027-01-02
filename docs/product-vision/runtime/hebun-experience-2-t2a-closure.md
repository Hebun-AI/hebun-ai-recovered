# EXPERIENCE-2-T2A (first part): a stuck plan step, and permissions read at the last moment

Base: `15a24640` (production). Branch: `feat/experience-2-t2a`, local, not released. Server work only: no screen, no
schema and no new permission.

## What changed

| Item | Before | Now |
|---|---|---|
| AR1-PLAN-STEP-1 | A plan step whose approval could no longer be used stayed taken for good | It may be proposed again once that approval is dead; the old approval stays dead and one step is never done twice |
| AR1-LAST-MOMENT-1 | The schedule's authorization and the organization's data-use authorization were read before the call queued for admission | Both are read again as the last question inside the transaction that admits the call. Withdrawn or replaced meanwhile: nothing is sent, nothing is charged |
| AR1-LAST-MOMENT-1 | An admission could wait for its lock without end | It waits at most five seconds for a lock, then refuses |

The data-use check sits in the one function every Claude call passes through, so questions, drafts, research and weekly
tasks all have it. A replaced authorization also stops the call, even when it allows the same: the record of the call
would name the old one.

## Found on the way

The research suite's test of two simultaneous requests passed for the wrong reason. Its doubles took a second connection
from a pool of four while the admission held one, and the second request was refused by a connection timeout, not by the
daily limit. The doubles now use the held connection, as production does, and the test names the limit as the reason.

## Limits

- T2A-SWITCH-1: the organization-independent Claude on/off control is still read once, before the admission.
- T2A-RESUME-1: an agent's draft is stored only after its check call ends. If the server stops in between, a paid draft is
  lost and continuing pays again. This is the next item of T2a.
- The single read of a task for the new Tasks screen is not started.
- AR1-PLAN-STEP-1 and AR1-LAST-MOMENT-1 stay DEFERRED in the risk index until this branch is released.

## Closure Contract (v1)

- Phase: EXPERIENCE-2-T2A
- Owner: `apps/dashboard/src/features/heby-model/heby-model-generation.server.ts`
- Reached state: IMPLEMENTED
- Implementation commit: a462cbd3, THIS COMMIT
- Verification level: V3 — permission and execution boundary; the full suite is PENDING and is required before release
- Verification evidence: AR1-PLAN-STEP-1: 67 affected suites and 9 mutation suites pass. AR1-LAST-MOMENT-1: the 123 suites that name a changed module or its callers pass, tsc 0, eslint 0 errors; each new guarantee was removed in an isolated copy and its test failed for the stated reason (R39 to R42), and the mutation suites that change the same files pass. Full suite not run
- Test environment: local macOS, Node 24, a throwaway PostgreSQL 18 cluster; no provider call and no production access
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not released
- Deferred risks: T2A-SWITCH-1 (DEFERRED); T2A-RESUME-1 (DEFERRED)
- Director approvals: 2027-01-02, development on a separate branch; no release approval

## Weekly three questions

1. **What did we learn?** A permission read before a queue is a permission of the past. And a green concurrency test must name why the loser lost.
2. **How does this improve Turkish Rug House?** A schedule or a data permission withdrawn by its people stops the very next call, not the one after.
3. **How does this become part of Hebun AI?** Every model call asks the same last question in one place, so a new kind of agent work gets it without extra code.
