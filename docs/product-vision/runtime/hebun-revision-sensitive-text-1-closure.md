# A draft that holds contact details is not sent for revision

Revising a draft with AI sent its whole text to the external model. Only the member-address guard checked it, so a
customer's phone number in a draft left the organization.

## What changed

- `work-artifacts/prepare-work-artifact.server.ts` checks the whole current revision with `sensitive-text.ts` before the
  model is asked. A draft that fails is refused as `sensitive-content`: no model call, no message, no revision. The form,
  a revision from a review and an agent's revision all pass through this one place.
- The screen says why, and that the draft can be cleaned or revised by hand.
- `heby-answer/model-answer.server.ts` withholds every earlier model answer that holds a recognized phone, card, ID number,
  IBAN or credential; e-mail addresses were already removed there. Before, only an answer that cited prepared work was withheld, and a first draft cites nothing.

## Scope and limits

- No migration, dependency, data class or permission change.
- A draft that carries the organization's own public phone or address is refused too. It is revised by hand.
- The check is a set of patterns. It misses some formats and does not recognize names or street addresses.
- What a person types into the instruction is sent as typed.

## Closure Contract (v1)

- Phase: REVISION-SENSITIVE-TEXT-1
- Owner: `apps/dashboard/src/features/work-artifacts/prepare-work-artifact.server.ts`
- Reached state: DEPLOYED
- Implementation commit: 051c7eca
- Verification level: V3 — organization text crosses to an external provider, so the full suite runs on the pull request
- Verification evidence: the 637 tests that touch this area ran; `r3w-flow/ambient-database-safety` BLOCKED (its canonical local database is off) and one bite-proof that timed out under load passes alone. Two released history tests showed that the first history rule was too wide, because e-mail addresses are already removed from history; the rule now judges the text as it leaves, those tests are unchanged, and the 248 tests on that path pass on the final source. tsc and eslint clean. The new test proves zero model calls, messages and writes for a refused draft, and its deliberate break turns it red. Independent review: the guard holds on every revision path; its two findings (a wrong expected message in the new bite-proof, and the uncited answer in history) are fixed and tested. A separate review of those two on 2026-12-24 passed them with no P0 or P1 and one P2, closed by HEBY-DECISION-ADVICE-1; detail is in the private record. The full suite passed on the pull request. Not checked: the refusal sentence in a browser
- Test environment: local macOS, Node 24.16.0, throwaway PostgreSQL 18 cluster with locale C, disposable detached worktrees; no live model call and no production read
- Deployment evidence: pull request 42 merged on 2026-12-24; the GitHub Production deployment succeeded; its number is in the private record
- Production acceptance evidence: N/A — not accepted; the refusal was not tried on the live site
- Deferred risks: REVISION-SENSITIVE-TEXT-1 (CLOSED)
- Director approvals: closing this gap in its own pull request, 2026-12-24. Merge and production deploy, 2026-12-24.

### Deferred risk detail

- **REVISION-SENSITIVE-TEXT-1 (CLOSED).** Opened by HEBY-REPORT-CONTEXT-1. Closed in code here: a draft with recognized
  sensitive text is refused before the model is asked.

## Weekly three questions

1. **What did we learn?** A text that was refused can still return through the chat history, so a rule about what may leave
   has to judge the history too, not only the record.
2. **How does this improve Turkish Rug House?** A customer's number written into a draft stays in the organization when the draft is revised.
3. **How does this become part of Hebun AI?** One check now judges selected reports, Operations excerpts, revised drafts and earlier answers.
