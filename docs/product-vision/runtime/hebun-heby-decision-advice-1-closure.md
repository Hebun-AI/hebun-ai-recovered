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

Three answers for each case and instruction, model `claude-haiku-4-5`, graded without knowing which instruction wrote them.

| Holdout cases | Before | After |
|---|---|---|
| Checks passed | 26 of 54 | 44 of 54 |
| Answers with one clear recommendation | 3 of 9 | 8 of 9 |
| Answers with no wrong statement | 2 of 9 | 4 of 9 |

The development cases went from 30 to 38 of 54; answers with no wrong statement stayed at 1 of 9.

## Scope and limits

- Arithmetic is still often wrong. The instruction improves the order of the reasoning, not the calculation.
- The set is small and the grader is a model; part of its failures were read and held. Read the result as a direction.
- The holdout answers have now been read. A next round needs new holdout cases.
- The test request holds the report alone; production adds other sources.
- About 276 more input tokens for each general message, and answers about 13 percent longer on the holdout cases.

## Closure Contract (v1)

- Phase: HEBY-DECISION-ADVICE-1
- Owner: `apps/dashboard/src/features/heby-answer/model-answer.server.ts` with `apps/dashboard/scripts/heby-decision-eval/run.mts`
- Reached state: VERIFIED
- Implementation commit: 1a1d8cf3
- Verification level: V3 — the history rule decides what text crosses to an external provider, so the full suite runs on the pull request
- Verification evidence: the 94 tests that touch this area pass, the database ones over a disposable cluster; tsc and eslint clean. The new history test turns red when the rule is removed. The evaluation above met its rule. Not run locally: the full suite and the bite-proof files, which run on the pull request. This change was not reviewed separately
- Test environment: local macOS, Node 24, throwaway PostgreSQL 18 cluster with locale C; the evaluation used the local `claude` command with invented reports; no production call for this change
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not deployed
- Deferred risks: HEBY-ARITHMETIC-1 (DEFERRED); HEBY-TABLE-RENDER-1 (DEFERRED)
- Director approvals: starting Heby's training, 2026-12-24; this pull request, with the history rule and the overdue records in it, 2026-12-25. Merge and production deploy are NOT approved.

### Deferred risk detail

- **HEBY-ARITHMETIC-1 (DEFERRED).** More than half of the graded answers still held a wrong number or comparison. Acceptance
  dependency: the same set on a stronger model, with its cost, then a Director decision on the model.
- **HEBY-TABLE-RENDER-1 (DEFERRED).** A table in an answer appears as raw lines on the screen. The new instruction asks for a list only when options are compared. Acceptance dependency: the Experience 2.0 design.

## Weekly three questions

1. **What did we learn?** A fluent recommendation can break a limit it has just quoted. A fixed set shows it; one good answer does not.
2. **How does this improve Turkish Rug House?** Advice about suppliers, channels or budgets is tested against the stated limits before it is given.
3. **How does this become part of Hebun AI?** Every later change to Heby's advice can be measured on the same set.
