# The source statement is sent once per source, not once per record

Every message to Heby carries grounding lines. Each line repeated the full provenance statement of its source, the
same 573 characters for every ratified fact in `/heby` and 931 characters for each of eleven coverage lines on the
Knowledge page. The cost grew with every fact the organization recorded.

## What changed

`modelGroundingLines` in `heby-answer/model-facing-projection.ts` writes one line before a source's records:
`[source knowledge] provenance: … | applies to every knowledge record listed directly below`. The records follow
without it. The `source ` tag is one no record line can open with, so a title or a source text cannot pass for it.

Unchanged: Heby's standing instructions, the data fence, one record per line, the withheld line of each class, and the
removal of identifiers and addresses. A withheld class still discloses nothing, its provenance included.

## Measured

Characters of standing instructions, fence and grounding, with five facts of 200 characters each. No model was called
and no tokens were counted.

| Where | Before | After |
|---|---|---|
| `/heby` | 11,316 | 9,164 (−19%) |
| Knowledge page | 24,340 | 12,826 (−47%) |

## Scope and limits

- No migration, no dependency, no change to the data-use gate or to what a person sees.
- How the model answers with the new layout was not tested with a live model.
- The numbered lines now include the source line, so record numbers shift. Nothing reads those numbers.
- Agent origination and the AI plan build their own evidence and are not affected.

## Closure Contract (v1)

- Phase: GROUNDING-PROVENANCE-ONCE-1
- Owner: `apps/dashboard/src/features/heby-answer/model-facing-projection.ts`
- Reached state: VERIFIED
- Implementation commit: 20e843dc
- Verification level: V3 — the function decides the text every Heby answer sends to an external model, so the full suite ran
- Verification evidence: full suite on base 645f2967 plus this change: 1196 run, 1193 pass, 3 red on the first run. `br1-restore-drill` and `br2-backup-vault` were refused because the shell's `pg_dump` was version 14; both pass with version 18. `r3w-flow/ambient-database-safety` BLOCKED (its canonical local database is off). tsc and eslint clean. TB1 bite-proofs 12 of 12. One independent review: no P0 or P1; its P2 (a draft title could imitate the source line) is fixed with a test, and that fix was not reviewed again
- Test environment: local macOS, Node 24.16.0, throwaway PostgreSQL 18.6 cluster with locale C as in CI, three disposable detached worktrees; no live model call
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not deployed
- Deferred risks: none
- Director approvals: local implementation, 2026-12-24; commit, push and pull request, 2026-12-24. Merge and production deploy are NOT approved.

## Weekly three questions

1. **What did we learn?** The load thought to be fixed was mostly not fixed: it grew with each record, because a sentence
   about the source was attached to the record.
2. **How does this improve Turkish Rug House?** Its Knowledge can grow without every question paying for the same
   sentence again.
3. **How does this become part of Hebun AI?** Any source added to Heby's grounding states its provenance once.
