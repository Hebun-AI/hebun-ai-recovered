# Heby asks before it guesses a plan, and every live Claude call leaves a usage record

One local delivery for two recorded debts, approved by the Director on 2026-12-23. A message that asked for a
plan and also carried other text could be routed to the wrong place, and the recorded token usage covered only
part of the live model calls and none of the failed ones.

## What changed

**Routing.** Heby no longer guesses whether a message asks for a plan. A typed message that mentions an action plan
gets one question with three buttons: "Answer in chat", "Prepare a plan" and "Prepare a plan with AI". Nothing is
read and no request is made until the person clicks, and the choice is followed as made: a plan never falls back to
the conversation, so it cannot turn into a model call. `/plan` is the way to plan without the question. Quoted text
and code do not raise it. A message that got no result returns to the composer, above anything typed since. The
length of a message is not a rule.

**Usage.** Every live Claude call goes through `heby-model/heby-model-generation.server.ts`. After the call it now
writes one audit row, `external-ai.model-call.usage-recorded`: model, purpose, outcome (`answered`, `rejected`,
`failed`, `not-sent`), input, output, cache-write and cache-read tokens, web searches and the size of what was sent. A
count the provider did not report is stored as null, never as zero. No prompt, answer or key is stored. The row is
not a condition of the answer: if it cannot be written within three seconds the answer is returned and the
call shows as not measured.

**Reading.** `governance-audit/model-call-usage-read.server.ts` is the one definition of a recorded call, used by the
organization's usage card, `/usage` and the platform admin page. It joins the new rows with the messages and
agent invocations recorded before this change, and counts a call that appears in both once. Allowed calls
without any usage record are shown as "Not measured".

**Cost.** `heby-provider-ops/model-cost.ts` holds the public list prices and the date they were checked. The amount is
labelled an estimate and not a bill, says how many calls it leaves out, and reads "Not known" when nothing has a price.

The first version of `plan-intent.ts`, and `model-cost.ts` with its test, were written on ASUS as Engineering Bridge
task EB-006. The independent review of that task said FAIL with six open P1 findings, all in the routing rule, so the
task is closed as `blocked`. The routing rule was then rewritten on the Mac. Two more reviews each found five new P1
sentences, which showed that no wording rule would settle it. The Director then decided that Heby always asks.

## Scope and limits

- No migration, no new dependency, no change to the data-use gate, the dispatch cap or the spend budget.
- Usage cannot be recovered for calls made before this change that recorded none.
- "Not measured" also counts a call that is still running, and older calls that were allowed and then refused before sending.
- Image and video generations are counted separately and are not in the estimate.
- A message that only talks about a plan is asked about too; that costs one click. The question is raised by any
  word that starts with "plan" and by common compounds typed as one word ("workplan"); a request that uses neither
  and sets no priorities goes to ordinary chat.
- After a plan was shown, "Answer in chat instead" sends the original message; text typed since stays in the composer.
- A plan request that fails after the person opened a new conversation returns its text and the refusal there.
- A plan about a "domain" is refused as before, even when the message also names a department. The text returns to the person.
- A plan with AI reads the first 2,000 characters of the message, as before; a department named later is asked for.
- The platform admin page does not show the calls without a usage record, and does not list cache tokens.
- Each live call adds one row to the general activity history under its own action name.

## Closure Contract (v1)

- Phase: PLAN-ROUTING-USAGE-1
- Owner: `apps/dashboard/src/features/heby-commands/plan-intent.ts`; `apps/dashboard/src/features/heby-model/heby-model-generation.server.ts` with `apps/dashboard/src/features/governance-audit/model-call-usage-read.server.ts`
- Reached state: PRODUCTION-ACCEPTED
- Implementation commit: 9026c7f8, 5927b2a4
- Verification level: V3 — the change sits on the one path every live model call takes and decides whether a message reaches a model, so the full suite ran
- Verification evidence: full suite at 5927b2a4: 1195 run, 1193 pass, 2 red. `r3w-flow/ambient-database-safety` BLOCKED (its canonical local database is off); `plan-step-idempotency-1/bite-proofs` PRE-EXISTING (alone, the same assertion fails in 5 of 8 runs at the base commit on main and 4 of 8 at 5927b2a4). tsc and eslint clean, `next build` exit 0 on the same source. Deliberate breaks: usage, cost, composer and routing changes each turn a named test red. Independent reviews: the last one left one P1 (a returned message edited by adding text), fixed in 5927b2a4 and covered by a test, not reviewed again. The three-button question was tested through the real hook, not viewed in a browser
- Test environment: local macOS, Node 24.16.0, throwaway PostgreSQL 18.6 cluster with locale C as in CI, disposable detached worktrees; no live model call and no production read
- Deployment evidence: pull request 39 merged as 645f2967 on 2026-12-24; GitHub Production deployment 8814637250 success
- Production acceptance evidence: 2026-12-24, signed in on the live site. "Plan the next quarter" raised the three buttons with no model call; without a department Heby asked for one, again with no call; with the department added one AI plan was prepared. The usage page went from 92 to 93 calls, 457,236 to 457,962 input and 26,330 to 26,520 output tokens, one record for one call. Not checked in production: the platform admin usage page and the provider error logs
- Deferred risks: USAGE-ADMIN-UNRECORDED-1 (DEFERRED); USAGE-ACTIVITY-ROWS-1 (DEFERRED)
- Director approvals: both debts in one local delivery with the estimated cost display, 2026-12-23; EB-006 signed, 2026-12-23; Heby always asks about plans, 2026-12-23. Push, merge and production deploy, 2026-12-23 and 2026-12-24.

### Deferred risk detail

- **USAGE-ADMIN-UNRECORDED-1 (DEFERRED).** The platform admin page can show less than an organization's own card: it has
  no count of calls without a usage record and no cache tokens. Prompt caching is not used today. Acceptance
  dependency: a Director decision to extend the admin page.
- **USAGE-ACTIVITY-ROWS-1 (DEFERRED).** General activity counts include the new usage rows, one per live call.
  Acceptance dependency: the numbers observed in production after a release, then a decision whether to filter them.

## Weekly three questions

1. **What did we learn?** Whether a sentence asks for a plan or only mentions one cannot be settled by a wording rule. Three
   review rounds each found new ordinary sentences. Asking ended it, with far less code.
2. **How does this improve Turkish Rug House?** A pasted report no longer becomes a plan by accident, and the organization
   sees what its model calls used, including the failed ones, with an honest estimate of the cost.
3. **How does this become part of Hebun AI?** One gateway records every live call and one definition reads it, so any new
   feature that calls the model is measured without extra work.
