# Heby checks the options before it recommends one

Heby read an invented report correctly on the live site and then chose badly: it called an option the fastest
although its own list showed a faster one, and compared a monthly price with a one-off price. The same faults came
back in a test set, with one more: it called an option that broke the stated budget "within budget".

## What changed

- `heby-answer/model-answer.server.ts`: the general advisory instruction now says how to choose. Bring every cost to the
  same period, test each option against the stated limits, then recommend one option with its risk, then name the
  missing facts. The check comes first because the model reasons as it writes. Preparation and research are unchanged.
- `scripts/heby-decision-eval`: six invented reports, a checklist for each, and one command that asks and grades. The
  rule for adopting a new instruction was written before the first run.
- The chat history: an earlier answer is also judged before its addresses are removed. Detail is in the
  private record.

## Result

Three answers for each case and instruction, model `claude-haiku-4-5`. "Before" and "first wording" were graded together,
shuffled and unlabelled. The review then narrowed two sentences; "released wording" is that text, graded on its own.

| Holdout cases | Before | First wording | Released wording |
|---|---|---|---|
| Checks passed | 26 of 54 | 44 of 54 | 38 of 54 |
| Venue, licence, oven (18 each) | 7, 5, 14 | 12, 16, 16 | 13, 12, 13 |
| Answers with one clear recommendation | 3 of 9 | 8 of 9 | 7 of 9 |
| Answers with no wrong statement | 2 of 9 | 4 of 9 | 3 of 9 |

The development cases went from 30 to 38 and then 43 of 54. Both wordings meet the rule. The gap between them is within
what three answers for each case can swing.

## Scope and limits

- Arithmetic is still often wrong. The instruction improves the order of the reasoning, not the calculation.
- The set is small and the grader is a model; part of its failures were read and held. Read the result as a direction.
- The holdout is weak evidence. One author wrote the cases and the instruction, so the author knew the holdout reports,
  though not the answers to them, while writing. The answers were read before the released wording was measured. A next
  round needs new holdout cases, best written by someone else.
- Six ordinary questions (summary, fact, missing fact, table, explanation, message), three answers each with and without the
  rule: correct 15 and 16 of 18, in the asked form 12 and 11 of 18, mean output 212 and 192 tokens, longest 417 and 366. No harm
  is visible at this size; a small one would not show. The questions are not in the repository.
- A limit is still broken at times: one of the three venue answers recommended a room that is too small, and all
  three supplier answers chose the supplier that delivers after the stock runs out, with no plan for the gap. One oven answer asked back
  instead of recommending.
- Production cuts an answer at 1,024 output tokens and the evaluation does not. None of the 18 answers in the released
  wording was longer; the longest had 901. A longer report could still reach the limit, and the recommendation comes last.
  Production then adds a note that the answer was cut.
- The test request holds the report alone; production adds other sources.
- About 290 more input tokens for each general message. Holdout answers average 557 output tokens, 550 before.

## Closure Contract (v1)

- Phase: HEBY-DECISION-ADVICE-1
- Owner: `apps/dashboard/src/features/heby-answer/model-answer.server.ts` with `apps/dashboard/scripts/heby-decision-eval/run.mts`
- Reached state: DEPLOYED
- Implementation commit: 707c3dda
- Verification level: V3 — the history rule decides what text crosses to an external provider, so the full suite is started on the pull request by its label
- Verification evidence: the 94 tests that touch this area pass, the database ones over a disposable cluster; tsc and eslint clean. The new history test turns red when the rule is removed. The evaluation above met its rule. A separate review on 2026-12-25 found no P0 and three P1: the output limit, the weight given to the holdout, and a full suite that had not been started. The first two are answered above; the third by the label. A second review on the same day passed the corrections with no P0 or P1; the changes to this record after it are text only. Not run locally: the full suite and the bite-proof files
- Test environment: local macOS, Node 24, throwaway PostgreSQL 18 cluster with locale C; the evaluation used the local `claude` command with invented reports; no production call for this change
- Deployment evidence: the GitHub Production deployment record of the merge of pull request 43 says success, 2026-12-25
- Production acceptance evidence: N/A — no production check of the rule was made
- Deferred risks: HEBY-ARITHMETIC-1 (DEFERRED); HEBY-TABLE-RENDER-1 (DEFERRED)
- Director approvals: starting Heby's training, 2026-12-24; this pull request, with the history rule and the overdue records in it, 2026-12-25. Merge and production deploy, 2026-12-25.

### Deferred risk detail

- **HEBY-ARITHMETIC-1 (DEFERRED).** More than half of the graded answers still held a wrong number or comparison. Acceptance
  dependency: the same set on a stronger model, with its cost, then a Director decision on the model.
- **HEBY-TABLE-RENDER-1 (DEFERRED).** A table in an answer appears as raw lines on the screen. The new instruction asks for a list only when options are compared. Acceptance dependency: the Experience 2.0 design.

## Weekly three questions

1. **What did we learn?** A fluent recommendation can break a limit it has just quoted. A fixed set shows it; one good answer does not.
2. **How does this improve Turkish Rug House?** Advice about suppliers, channels or budgets is tested against the stated limits before it is given.
3. **How does this become part of Hebun AI?** Every later change to Heby's advice can be measured on the same set.
