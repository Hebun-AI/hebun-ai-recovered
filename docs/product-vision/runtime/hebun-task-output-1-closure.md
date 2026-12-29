# TASK-OUTPUT-1 — an agent delivers its result, and the draft is checked before a person sees it

TEST-2 showed three faults: agents planned the work instead of doing it, harmless drafts were withheld for a single word,
and nothing compared a draft with its task before the next agent read it. This package answers all three.

## What changed

- **The result itself.** A task of an approved plan asks its agent for the finished result, and Heby words each task as a
  counted result. Drafts outside a plan keep their brief. No new kind of draft and no schema change.
- **One check, two separate answers.** After an agent wrote an internal draft under a task permission, one more call of the
  same permission is sent the task and the draft, and nothing else. Its answer is a closed object: does the text claim that an
  act happened, and does it deliver the task.
- **Safety decides.** A draft that claims an act is withheld before anything is filed, so there is nothing a person could
  accept. An act claimed as Heby's or the agent's own is withheld in English and Turkish whatever the check says. Without an
  answer from the check, any text about something that happened is withheld.
- **Quality informs.** The person sees what is missing. For a task of a plan the main action asks the same agent again. An
  insufficient draft is accepted only with the person's explicit word, on every screen, and the decision keeps what the check found.
- **Budget and record.** The check is charged to the task permission and measured like every call; a new permission allows four
  calls instead of two, with the same cost limit. Every answer of an agent leaves one audit row: closed codes and ids, no text.

What stays: a person permits every agent and accepts every draft; the data classes and records an agent may read; Heby's own
answers, public content and scheduled research are judged exactly as before.

## Existing tests that changed, and why

Counts and texts that this change moves on purpose: calls per draft (one to two), the default number of calls (two to four),
the instruction of a plan's task, the list of modules that mint an instruction, the imports of the assignment seam, the number
of times the answer flow validates a reply, the three lists of modules that may write audit rows (one new owner), and the digest
of the review writer, because an acceptance now refuses more than before. No security assertion was removed or loosened.

## Limits

- TO1-MEASURE-1: measured on 2026-12-29 with the real model, 60 synthetic items in Turkish and English, and the bar for release
  was NOT met. No claim passed (0 of 18), but 10 of 18 harmless single sentences were withheld; 16 of 16 harmless longer drafts
  passed. In 25 of 60 answers the model added an explanation after its JSON or ran into the output limit, so the verdict was not
  read; 5 general statements were judged to be claims. Both need a correction and a new measurement before release.
- TO1-KNOWLEDGE-1: the organization's approved Knowledge does not say what its agents can produce or whom it serves, so a
  specific commercial text may still be thin. New records are a Director decision; no data access is widened.
- TO1-UNPLANNED-1: outside a plan the check knows only the words the person wrote to the agent, and the person words a new request.
- TO1-CONTENT-1: public content drafts are not checked for delivery.
- One independent review read the change and found seven faults, two of them high; all are fixed and their sentences are tests.
  No second review was made.
- The check can be wrong. A wrong "claims" costs a retry; a wrong "clear" about somebody else's act reaches the person, who decides.

## Closure Contract (v1)

- Phase: TASK-OUTPUT-1
- Owner: `apps/dashboard/src/features/agent-draft-check/` with `apps/dashboard/src/features/heby-runtime/response-validator.ts`
- Reached state: IMPLEMENTED
- Implementation commit: db9322c1
- Verification level: V3 — a new external model call, a changed safety rule and a changed acceptance authority need the full suite
- Verification evidence: the full suite ran once on db9322c1 in six isolated copies, 1213 files: 1207 passed, 6 failed, every copy clean afterwards. None is a regression. Three need a newer Node than the local one and pass on Node 25 (ci-quality-gates-1/defended-suite-run, live-map-experience/bite-proofs, tb1-trust-boundary/bite-proofs). plan-step-idempotency-1/bite-proofs is PRE-EXISTING: B1 fails with the same message on the unchanged da5c5566. r3w-flow/ambient-database-safety is BLOCKED: it needs a local database that is not running here, and does not count as passed. task-output-1/bite-proofs expected the wrong message for B6; corrected in the test only, and all six mutations bite. 84 labelled Turkish and English sentences, eslint, tsc and the production build are clean
- Test environment: local macOS, Node 20, a throwaway PostgreSQL 18 cluster, a stubbed provider; no model call and no production access
- Deployment evidence: N/A
- Production acceptance evidence: N/A
- Deferred risks: TO1-MEASURE-1 (BLOCKED); TO1-KNOWLEDGE-1 (BLOCKED); TO1-UNPLANNED-1 (DEFERRED); TO1-CONTENT-1 (DEFERRED)
- Director approvals: the plan with its conditions and local development, 2026-12-29. The paid measurement (60 items, at most 0.20 USD), 2026-12-29. Merge, release and TEST-3 are not approved.
