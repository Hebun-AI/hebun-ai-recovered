# AGENT-REVOCATION-1 — a stopped agent stays stopped

While the Agents screen was being designed, reading the released code showed three gaps in what suspending an agent
means. Each was first shown by a failing test. The same class of gap was then searched for in every other path on which
an agent works.

## What was wrong

- **Old permissions came back.** Suspending an agent left its task permissions and its scheduled work standing. When the
  agent was reactivated, they worked again without a new decision.
- **A late reply was filed.** If the agent was suspended, or its permission withdrawn, while the model was writing, the
  answer was still saved as an ordinary draft.
- **The last check did not ask.** The gate in front of the model checked the permission and its limits, not whether the
  agent was in service.

The same gap was found in proposals, research, images and video, publishing, and permits a machine gives by itself.

## What changed

- **Right before a call.** The transaction that admits a model call reads the agent's status, the mandate the work began
  under, the task permission and its limits. Work that belongs to an agent but names none is refused.
- **Right before recording.** Drafts, research, proposals and media ask again inside the transaction that writes them,
  under a lock on the agent's row. A suspension is either seen or waits. A late reply files nothing; the record of the
  call stays.
- **Work belongs to the service and the mandate it began in.** An agent suspended and brought back in between, or given
  a new mandate, is not the author of the older work, also when the new mandate says the same.
- **Return restores nothing.** Reactivation is refused while a task permission, schedule, permit or standing envelope
  from before still stands. A person ends it and gives a new one.
- **Old proposals need a person.** No machine permits a proposal from before a suspension or a mandate change.
- **An older permit is not revived.** A permit issued before a suspension or a mandate change cannot be used afterwards,
  also when the present mandate says the same. The act needs a new decision. The released behaviour was the opposite.
- **Publishing asks once more.** For an act an agent proposed, Instagram and YouTube ask again just before the step that cannot be undone. A stop by
  Hebun is recorded as Hebun's, not as the provider's.
- **A suspended agent can lose its mandate, never gain one.**
- **A permanent standard.** `docs/architecture-backlog/24-hebun-self-evolution-system.md` (Execution authority standard)
  and the Constitution, section 5.3: Heby may not widen authority, change security policy or disable the audit
  mechanism. A census test fails when a new execution path appears that is not listed.

No migration, no new permission and no new setting.

## Existing tests that changed, and why

- Censuses that count readers, writers and call sites name the new file and the second mandate check.
- Bite-proofs whose anchor moved were re-aimed at the same defect. In some the first assertion to notice the defect is
  now another one, because a second check stands behind the first or a race is decided earlier.
- Test agents that worked without a stored service record now have one.
- An agent whose mandate was ended and given again no longer continues older work; the suites use a new request instead.
- Three suites had pinned that giving a mandate again revives an older permit. They now require the opposite.
- Writers of one mandate now queue on the agent's row, so the loser of a race is told its revision is stale.

No security assertion was removed or loosened.

## Limits

- AR1-STOP-WAIT-1: a stop waits for a write already in progress, and for a free database connection, up to a few seconds.
- AR1-LAST-MOMENT-1: the schedule's authorization and the organization's data-use authorization are read just before the
  call is admitted, not in the same transaction. Withdrawn in between, one call may leave. Normally that is well under a
  second; no lock timeout bounds it when the organization's calls queue.
- AR1-UPLOAD-1: a file upload to a provider that has already begun is not interrupted.
- AR1-CLOCK-1: "stopped since" compares times written by application servers. Servers with clocks far apart could judge
  work of the same few moments wrongly.
- Images and videos never needed a mandate, because a person asks for each one. Suspending or retiring the agent stops
  them; ending its mandate does not.
- A conversation with Heby and a plan a person asks for are the person's requests. Suspending an agent does not stop them.
- Publishing requests are filed by people today. A person's request to publish a draft an agent wrote is not stopped by
  suspending that agent.
- Changing a mandate in any way ends the use of that agent's unused permits. They need a new proposal and decision.
- AR1-PLAN-STEP-1: a plan step whose approved permit can no longer be used, because it expired or outlived its mandate,
  stays taken, so the same step cannot be proposed again. Expired permits already behaved this way.
- An agent moved to another department during a call is refused with the reason "not in service".

## Release judgement on the two open windows

Both were read again before release, also by an independent read-only Claude review. Neither is critical.

- **One last call** carries only data that was authorized moments before, to the provider the organization attested. It
  can change nothing: its only tool is a web search, and only where that is authorized too. A schedule withdrawn
  meanwhile files nothing. When only the data-use authorization was withdrawn, the answer may still be filed as an
  internal draft. Suspension, a mandate change and a withdrawn task permission are read inside the admission.
- **An upload already under way** finishes one publication that a person requested and a person approved, with the
  privacy they approved. No agent can propose a publication today. Revoking a permit that is already spent is refused.

## Rollback

No migration and no setting, so the previous deployment can be promoted again at once; then the pull request is
reverted. Rows written by this version stay readable. The older code would again let old permissions work after a
reactivation: while it runs, reactivate no agent, and end its permissions and schedules before suspending it.

## Live check

On 2026-12-31, 20:09 to 20:11 UTC, a temporary agent with an empty task permission was used in the owner's session: suspended; reactivation refused while the permission was open, with the released wording and nothing changed; permission withdrawn while suspended; reactivated; the old permission still read withdrawn with 0 of 1 calls used; then retired. No model call and no publication. Not exercised in production: the refusal at the model gate, late replies, unused permits, schedules, images, videos and uploads; those rest on the tests

## Closure Contract (v1)

- Phase: AGENT-REVOCATION-1
- Owner: `apps/dashboard/src/features/agent-identity/` with the model gate `apps/dashboard/src/features/heby-model/heby-model-generation.server.ts`
- Reached state: DEPLOYED
- Implementation commit: af0d7dcda1c680906071f2ea5809bd7ecdd75b14
- Verification level: V3 — the change touches authority, the model gate, proposals, media, publishing and standing permits, and no earlier full-suite baseline covers it
- Verification evidence: the three gaps were reproduced as failing tests on the released source f1ca9451 before any fix. The full suite is 1215 files: 1214 passed and 1 was BLOCKED. `tests/r3w-flow/ambient-database-safety.ts` needs the canonical local database. Before release it passed on an empty synthetic `hebun_r1` with all 96 migrations on a throwaway cluster, whose dump was the same before and after, and failed as it should with the guard removed. That is stand-in evidence, so OR2-R3W-AMBIENT-DB-BLOCKED-1 stays open; the test checks the test harness, and this change touches none of its guard files. The suite ran in isolated copies and in parts: every file once, then, after an independent review led to a further fix, all 1068 files that do not edit source again, and the source-editing files that touch the change. After that the delivery scan changed; the 250 files on the permit path and the affected bite-proofs passed on the final source. On the way 11 released tests needed a new count, anchor or first assertion, and four had pinned the old rule about permits; no other defect in the product was found. The 38 bite-proofs of `tests/agent-revocation-1/` each fail for the stated reason. Four independent read-only Claude reviews with clean context; Codex was not used. The fourth found that a permit survived a mandate change; it was reproduced, fixed and read again by the same reviewer, who found nothing left that must be fixed. `tsc --noEmit`, `eslint` on the changed files without errors, and the production build, on the final source
- Test environment: local macOS, Node 24, a throwaway PostgreSQL 18 cluster, captured providers; no model call, no provider call and no production access
- Deployment evidence: pull request 57 was squashed; its tree equals the tested branch commit `c6932593`. The GitHub Production deployment record for `af0d7dcd` reads success at 2026-12-31T19:59:00Z, 55 seconds after the merge; Vercel shows it Ready with the public domains on it; the live style check passed. All three required checks passed on the branch commit, the full suite in 45 minutes
- Production acceptance evidence: N/A — not claimed; one path was observed live, see *Live check*
- Deferred risks: AR1-STOP-WAIT-1 (DEFERRED); AR1-LAST-MOMENT-1 (DEFERRED); AR1-UPLOAD-1 (DEFERRED); AR1-CLOCK-1 (DEFERRED); AR1-PLAN-STEP-1 (DEFERRED)
- Director approvals: the fix on a separate security branch, its tests, independent review without Codex and the permanent standard, 2026-12-31. The same day: a controlled release (push, pull request, merge, production) on condition that the checks above and CI pass.

## Weekly three questions

1. **What did we learn?** Stopping an agent is a promise about every path it works on, and about work already on its way. A check before the call proves nothing about the moment the answer is written.
2. **How does this improve Turkish Rug House?** When an agent there is stopped, its scheduled drafts, late answers and unused permits stop too, and nothing starts again without a new decision.
3. **How does this become part of Hebun AI?** The standard and its census apply to every later execution path, including the ones Heby will propose for itself.
