# EXPERIENCE-2-T2A: a stuck plan step, last-moment permissions, a paid draft that waits for its check, one read for Tasks

Base: `15a24640` (production). Branch: `feat/experience-2-t2a`, not released. Server work: no new screen and no
new permission. One new table; its release and rollback are in `hebun-experience-2-t2a-release-plan.md`.

## What changed

| Item | Before | Now |
|---|---|---|
| AR1-PLAN-STEP-1 | A plan step whose approval could no longer be used stayed taken for good | It may be proposed again once that approval is dead; the old approval stays dead and one step is never done twice |
| AR1-LAST-MOMENT-1 | The schedule's authorization and the organization's data-use authorization were read before the call queued for admission | Both are read again as the last question inside the transaction that admits the call. Withdrawn or replaced meanwhile: nothing is sent, nothing is charged |
| T2A-RESUME-1 | A paid draft lived in memory until its check answered. A stop in between lost it and asking again paid for a new one | It is kept sealed, at most 24 hours, from right before the check until it is filed or refused. Asking again for exactly the same thing checks it and pays only for the check; if the check had answered too and only the filing failed, it pays nothing |
| T2A-RESUME-1 | A draft whose check gave no answer was shown with the note "not checked" | It is shown to nobody and not filed |
| T2A-RESUME-1 | A draft that may hold contact details or a secret cannot be sent to the check, and was shown with the same note | It is shown to nobody, not filed and not kept. The person reads why instead of the text. When the person's own words hold such text, nothing is asked or paid |
| T2A-RESUME-1 | A permission of one call wrote a draft that could not be checked | It is refused before anything is paid; the form starts at two calls. Work that needs one call is not touched: a public content draft, or a kept draft that only needs its check |
| Tasks read | The screen's parts would have come from several reads | One statement returns task, plan step, permission, draft and last failure, filtered, ordered and paged by 50 in the database |
| AR1-LAST-MOMENT-1 | An admission could wait for its lock without end | It waits at most five seconds for a lock, then refuses |

The data-use check sits in the one function every Claude call passes through, so questions, drafts, research and weekly
tasks all have it. A replaced authorization also stops the call, even when it allows the same: the record of the call
would name the old one.

## The kept draft

- **Who reads it.** One function, to check it. No screen, source, memory, publication or other agent names the table.
- **Sealed per organization.** AES-256-GCM with a key derived for the organization. The organization, the row and a digest
  of everything the draft was written from are part of the seal. Changed task, words, record, role, permission, data-use
  decision, model or setting: it does not open, is deleted, and a new draft is paid for.
- **Once.** It is deleted in the transaction that files it. A run that was cut off and answers late finds nothing and files nothing.
- **Deleted** when its check finds a claimed act, when the permission changes or ends (same transaction), when it does not
  fit any more, and when 24 hours are over. Trying again does not extend the time.
- **Closed at 24 hours, by the database's clock.** The deadline is an absolute time in the row, asked when the draft is
  taken and again in the transaction that files it. A check that answers one second late files nothing. The database
  itself refuses a row that lives longer than 24 hours.
- **Deleted a little later.** The hourly observation trigger deletes what expired, so the sealed row can outlive its
  deadline by about an hour, longer if the trigger does not run. Closed and deleted are two things; only the first is exact.
  PostgreSQL frees the space of a deleted row later still. No new schedule and no new secret.
- **Backups.** Hebun's own database dumps leave this table empty. The database provider's history may still hold the
  sealed rows for as long as its window lasts; that window is UNAVAILABLE in this repository. The text cannot be read
  without the deployment's key.
- **Restore.** A restored row keeps its first deadline, so an expired draft stays closed and the next sweep deletes it.
  A draft less than 24 hours old would come back together with the permission of that moment; the restore step in the
  release plan therefore empties the table before the application is opened.

## The Tasks read

Seven states, in the order a person needs them: needs you, failed, started, not started, stopped, done, closed. For all 46
tasks of the package suite the state agrees with the released rule of the card and the plan. Refused for a person who may
not decide about agents' work, as the card and the plan are. `started` says that a permission is in force, not that a
call is running. No screen uses it yet; that is T2b.

## Found on the way

The research suite's test of two simultaneous requests passed for the wrong reason. Its doubles took a second connection
from a pool of four while the admission held one, and the second request was refused by a connection timeout, not by the
daily limit. The doubles now use the held connection, as production does, and the test names the limit as the reason.

## Limits

- T2A-SWITCH-1: the organization-independent Claude on/off control is still read once, before the admission.
- The check belongs to drafts written under a task's data permission. Public content drafts keep their own stricter word
  rule and a person's review. Drafts an agent writes without any data permission keep the word rule alone: no permission
  exists that could pay for a check. Neither is a draft "waiting for its check", and neither changed here.
- Contact details are found by patterns. Names and street addresses are not recognised, and a long number can be taken for
  a phone number; then the draft is withheld although it was harmless, and its call is paid.
- A check whose answer cannot be read is asked again and paid again: it gave no verdict that could be kept. The same holds
  for a stop in the moment between the provider's answer and its sealing.
- Drafts that were filed "not checked" before this release stay where they are, marked as having no answer from the check.
- A permission that runs out between the draft and its check loses the draft: it is deleted, unseen.
- Right after an interrupted run the same request can be made again only when the database has ended the old session.
- The Tasks read places every task of the organization before it cuts a page: about 0.1 s for 2,000 tasks with drafts.
- T2A-RESUME-1, AR1-PLAN-STEP-1 and AR1-LAST-MOMENT-1 stay DEFERRED in the risk index until this branch is released.

## Closure Contract (v1)

- Phase: EXPERIENCE-2-T2A
- Owner: `apps/dashboard/src/features/heby-model/heby-model-generation.server.ts`
- Reached state: VERIFIED
- Implementation commit: a462cbd3, d0f48453, 38bcaa7b, 78fb6c67, 442656e7, 3c3a6a4c, 4d706cbf, b8925371
- Verification level: V3 — schema, permission and execution boundary. The full suite was run because the change adds a table, a second reader of sealed data and a new refusal on the path of every agent draft
- Verification evidence: full suite on b8925371, each source-changing suite in a clone of its own: 1,217 of 1,223 files passed. The six others, each passed when run again: three mutation suites and one wording pin named an assertion that the new rules had moved, corrected in 0e31daca and b64fdf1c, which change tests only; one mutation suite reached its own five-minute limit on the loaded machine and all 13 of its proofs passed on a quiet one; one needs a database on a fixed port, is excluded in CI, and passed against an empty migrated one. The correction showed a gap: that a completed check is not paid for again was proved only with no call left. It is now proved with calls left as well. 19 guarantees of this phase were removed one at a time and each test failed for its own reason; so did the 42 of AGENT-REVOCATION-1 and the 7 of TASK-OUTPUT-1, so the changed tests did not weaken what they protected. Rollback rehearsal, on the earlier 3c3a6a4c: the live code passes its package, permission and plan suites on a database that has the new table. tsc 0, eslint 0 errors on the changed files; production build 0 with a 4 GB heap (the 2.2 GB default of an 8 GB machine is too small for the type check; the live code needs the same)
- Test environment: local macOS, Node 24, throwaway PostgreSQL 18 clusters, the full run with the locale CI uses; no provider call and no production access
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not released
- Deferred risks: T2A-SWITCH-1 (DEFERRED); T2A-RESUME-1 (DEFERRED)
- Director approvals: 2027-01-02, development on a separate branch; 2027-01-02, temporary retention of a paid, unchecked draft for 24 hours under the stated conditions; 2027-01-02, opening the pull request and starting its checks; no approval of the production migration or of a release

## Weekly three questions

1. **What did we learn?** A permission read before a queue is a permission of the past. And a green concurrency test must name why the loser lost.
2. **How does this improve Turkish Rug House?** A schedule or a data permission withdrawn by its people stops the very next call, not the one after.
3. **How does this become part of Hebun AI?** Every model call asks the same last question in one place, so a new kind of agent work gets it without extra code.
