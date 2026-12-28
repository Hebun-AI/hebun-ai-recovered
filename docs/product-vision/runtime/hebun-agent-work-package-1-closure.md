# AGENT-WORK-PACKAGE-1 — the person decides; Hebun fills in the rest

Handing work from one agent to the next meant opening a form, choosing the agent, the records and the limits, writing a
reason, and copying the accepted text by hand. On a phone some choices of that form were hard to see. Now Hebun prepares
the task and its permission as one package, and the person approves, edits or rejects it.

## What changed

- **One card, for any agent and any work item** (`src/components/agents/work-package-card.tsx`, on `/heby?workItem=…`). It
  shows the task, the agent and why, the exact records, the time, the call and the cost limit, and the word-for-word
  instruction. The form by hand stays below it.
- **A package is a proposal.** It is read from the Work, Agent, Mandate, Knowledge, Governance and grant records, stored
  nowhere, and permits nothing. Approving it runs the released grant writer and then the released assignment; each checks
  everything again. No migration, no dependency.
- **The next agent.** With a draft to decide on, the card prepares the next package: a recorded follow-up first, then other open work
  with nothing drafted or waiting on it, then the same work with another agent. The draft is among its records by reference, never copied. One
  click links the draft, accepts it, ends its author's permission, gives the next and asks the next agent. The card lists those steps first.
- **One click, at most one model call.** A start compares the grant revision the person saw. The run then names the
  permission and the calls it had let out; the assignment checks both, and any draft nobody linked yet, under its own
  lock before the model.
- **Interrupted work is found again.** A permission without a draft to decide on is shown with what was used, and can be continued or
  stopped. Hebun never asks again by itself.
- **An empty permission is said and confirmed.** The sentence above the button names exactly what is permitted and what is
  missing. A permission with neither role nor record needs a second yes, which the shared grant writer enforces.
- **A change request stays inside the permission.** Recording one sends nothing. The revision runs under the same
  permission, with its call, cost and time limits. A draft written under a permission can no longer be revised from a work
  card by an agent that has no permission for that work; before, such a run used the organization's wider authorization.
- **Narrow screens.** Checkboxes keep their size, rows are clickable, long names and limits wrap.

What stays: who may permit, the data classes, the dispatch cap, the grant limits, the review of every draft by a person.
No agent, schedule or model path starts a package.

## Existing tests that changed, and why

- `agent-task-grant-1/surface-contract.ts`: ten write refusals became eleven; "nothing preselected" is read from the exported initial choice.
- `agent-task-grant-1/grant-egress-postgres.ts`: one case confirms its empty scope so it still reaches the boundary it
  tests; a new case refuses it unconfirmed. The callers of the grant writer gain the package seam, whose own callers are pinned.
- `agent-execution-1/capability-contract.ts`, `agent-execution-2/specialist-contract.ts`: the released exception for a mandate id in the grant
  action also covers the start action. Every other field stays forbidden.

## Limits

- Technical debt, AWP1-TITLE-1: the work item's title is not sent to the agent. The released data policy forbids it, so the instruction is one fixed text. An
  agent whose role and records do not say what the job is needs a sentence typed by the person under Edit.
- The step count holds only when every draft is accepted as written and no words are added.
- Hebun picks records by reference and by words shared between titles, and says how many public Knowledge records and handed-over drafts it left out. Other accepted drafts are listed under Edit, unselected. It does not judge
  which record is best. It proposes the next work by recorded links and age, not by meaning.
- A change request still needs the person's own words: seven clicks and two texts, counted in the browser.
- The cost limit is enforced before anything is sent, but the person then reads the general "no answer" sentence, not one about cost.
- The revision form on the Operations page stays outside task permissions (ATG1-OTHER-DOORS-1, recorded earlier).
- Edits to a package live in the open card. After a reload Hebun's proposal is shown again; words added to a
  run that was interrupted must be typed again.
- Accepting and starting are separate records. If a later step fails, the earlier ones stay, and the card says so.
- The order of those steps in the card was checked by clicking in a browser, not by an automated test. The Postgres suite
  runs the same steps through the same functions.

## Steps measured

Counted in the local app with a stubbed model, 2026-12-28. Reading time was not measured.

| | By hand, one agent | By card, three agents |
| --- | --- | --- |
| Recorded human steps | 5 (permission, assign, link, accept, withdraw) | 4 decisions |
| Clicks | 18, plus 3 list choices and 2 page changes | 4 |
| Texts typed | 5 | 0 |

The old total of 15 is 5 steps for each of three agents; one agent was run by hand, not three. The card records the same
facts: 3 links, 3 acceptances, 3 permissions given and ended, 3 model calls.

## First real use — TEST-1

In production on 2026-12-28, in the Hebun AI organization. Engineering Agent wrote a feature list, Content Agent wrote an
introduction from it, and Heby joined both into an internal release plan. The Director accepted all three drafts. The
server passed each accepted draft on; nobody copied one. Nothing was published or sent.

- Four model calls, one of them without a draft: the answer reached the 1,024-token limit and was not filed. A shorter
  instruction worked.
- The Director clicked five times, one of them the retry, and typed nothing. That is not the zero-text flow measured
  above: Claude chose the task twice, chose the records, and typed the instructions and acceptance reasons in the card.
- After the last acceptance the work page showed all three permissions as withdrawn.
- Drafts still need reading. The feature list described screen details no record supports, and the introduction claimed
  two benefits the list does not have.

Technical debt this use showed, not built:

- Without a recorded follow-up link, the next task proposed was the wrong one after all three drafts.
- The draft type proposed for a Content task was Plan, not Content.
- A draft longer than 1,024 tokens fails and still uses a call.

## Closure Contract (v1)

- Phase: AGENT-WORK-PACKAGE-1
- Owner: `apps/dashboard/src/features/agent-work-package/` with `apps/dashboard/src/components/agents/work-package-card.tsx`
- Reached state: PRODUCTION-ACCEPTED
- Implementation commit: 8fc8f3e206891d92f07f87dc2e9078e4db3fdb0a
- Verification level: V3 — the change starts external model calls and writes task permissions, so the authority and provider boundary needs the full suite
- Verification evidence: on the final source, with the locked Next 16.3.8, every test file passed: 1205 passed, 0 failed, 2 excluded by the released manifest, in five isolated copies run in parallel. The 116 bite-proof files are among them; an earlier run of theirs on Next 16.2.10 is superseded. In the parallel run one of them, `hebycap1-flow/bite-proofs.ts`, hit its own 300-second limit, which is no result; run alone on the same source it passed. Build, tsc and eslint passed. `tests/agent-work-package-1/` runs the package over a real database with a captured provider, and its bite-proofs remove eight guards. In a browser with a stubbed model, Reject and Ask for changes were clicked at 1280 px and 390 px: Reject left 0 calls, permissions and records; a change request sent nothing; the revision used the second and last call of the same permission; a third was refused without a call; three fast clicks gave one call. The last message fixes after that (what the card says when a revision is refused, stale or loses its connection) were not clicked again. Five independent reviews with clean context found defects, all fixed; the last one found one medium and three low ones, and nobody has read the fixes to those four
- Test environment: local macOS, Node 24, a throwaway PostgreSQL 18 cluster with locale C, a stubbed provider and refused outbound requests; no model call and no production access
- Deployment evidence: the Vercel production deployment built from the implementation commit was read as Ready and serves hebuntech.com, 2026-12-28; its id is withheld because this repository is public
- Production acceptance evidence: 2026-12-28, signed in as the Director: three agents completed one chained job through the card, three drafts accepted, three permissions shown as withdrawn (section "First real use"). Reject and Ask for changes were not used in production. Tokens and cost per call were not read
- Deferred risks: AWP1-TITLE-1 (DEFERRED)
- Director approvals: development in a separate worktree, tests and independent review, 2026-12-28. Commit, push, pull request, and merge with production release once CI passes, auto-merge off, 2026-12-28. The TEST-1 starts and acceptances were clicked by the Director, 2026-12-28.
