# Public-content guard, and an Engineering Bridge that does not depend on Codex

Two Director decisions of 2026-12-22 in one delivery. The repository stays public on the free GitHub plan,
so new sensitive content must be stopped before it is published. And Codex is an optional second opinion:
the review that decides is a separate, fresh-context, read-only Claude reviewer.

## What changed

**Public-content guard.** `apps/dashboard/scripts/ci/public-content-guard.mjs`, no dependencies. It reads what
every commit of a pull request adds — lines, file names, message, author and committer address — and refuses keys,
database passwords, e-mail addresses outside fictional and `noreply` domains, publicly routable IPv4
addresses, deployment ids, record ids in documents and messages, Turkish mobile numbers and IBANs. A file that is neither text nor a picture, font or film is a finding of its own. It names commit,
file, line and rule, never the value. It judges commit by commit, because a line a later commit removes has
still been published, and it does not judge what was already there. An exception is one exact line for one
rule, with a written reason, in `public-content-exceptions.json`. It is the first step of the required
`quick` check, so no ruleset changed; `workflow-firewall.ts` refuses a workflow that drops, masks or
comments it out, or that lacks the history it needs. "Could not check" fails.

**Bridge reviewer.** `engineering-bridge/bridge.py` separates owners (`claude`, `codex`) from reviewers (those and
`claude-reviewer`, which can never own a task). Every `review` now needs a written report that names the
commit, the brief code, the verdict and the number of open P0 and P1 findings; a PASS with an open P0 or P1
is refused. The report is kept beside the audit log and its hash goes into the log; `audit` reports a
changed or missing one. Signature, time, path, command and memory rules are unchanged, and `done` still
allows no push, merge or deploy. The rules are in `TASK-CONTRACT.md`.

## Scope and limits

- In CI the commits are already on GitHub: the check stops the merge, not the publication. A local pre-push
  hook on the Director's Mac runs the same script before anything leaves; it is not part of this repository.
- The guard matches patterns. It does not read pull request text, pictures or meaning, and what was
  published before stays published. A pull request can add its own exception; the run prints how many were used and
  the review has to look at them.
- A report proves what was reported, not who wrote it. Reviewer names are declarations, as before. The gate to
  `main` is the Director's approval of the pull request.
- The tool installed on ASUS does not know `claude-reviewer`. Tasks for ASUS keep `mac/codex` until an approved
  update, and `check` refuses the new role there; nothing was installed. `runner/REVIEWED.sha256` records the new
  `bridge.py` and says that it is not the installed one.
- GitHub Team is not a step of any plan. Visibility, ruleset and the Vercel integration are unchanged.

## Closure Contract (v1)

- Phase: PUBLIC-GUARD-BRIDGE-REVIEWER-1
- Owner: `.github/workflows/ci.yml` with `apps/dashboard/scripts/ci/public-content-guard.mjs`; `engineering-bridge/bridge.py` with `engineering-bridge/TASK-CONTRACT.md`
- Reached state: VERIFIED
- Implementation commit: THIS COMMIT
- Verification level: V3 — a security control on every pull request and the review rule of the Engineering Bridge; no application source, schema or runtime path changed, so the full suite runs once, on the pull request, as the required `full-suite` check
- Verification evidence: `tests/public-content-guard/guard.ts` 17 refused and 7 allowed samples plus range, merge, rename, file name, UTF-16, `-diff`, long-line, CI and exception cases, exit 0; `tests/ci-quality-gates-1/workflow-firewall.ts` 19 workflow and 4 guard mutants rejected; `engineering-bridge/test_bridge.py` 30 (26 before), `test_sync.py` 10, `runner/test_gate.py` 21, all OK; closure-contract, `tsc --noEmit` and eslint on changed files clean; `npx next build` exit 0 with the pinned font stylesheets CI uses. A separate fresh-context Claude reviewer found 4 P1 in the first round, all fixed; its second round left no open P0 or P1. Full suite: PENDING on the pull request, required before merge
- Test environment: local macOS, Node 24.16.0, Python 3.12, a separate worktree on main edcf1ebb; guard and bridge tests build their own throwaway git repositories
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not deployed
- Deferred risks: EB-PUBLIC-REPO-1 (CLOSED); PUBLIC-GUARD-LIMITS-1 (DEFERRED); EB-ASUS-REVIEWER-ROLE-1 (DEFERRED); EB-REVIEWER-IDENTITY-1 (DEFERRED)
- Director approvals: Codex is no longer a mandatory gate, 2026-12-22; stay on GitHub Free, repository visibility unchanged, 2026-12-22; implementation up to a pull request, 2026-12-22. Merge and production deploy are NOT approved.

### Deferred risk detail

- **EB-PUBLIC-REPO-1 (CLOSED).** It asked for a Director decision on the visibility of this repository. Decision,
  2026-12-22: it stays public for now, on the free plan, with this guard.
- **PUBLIC-GUARD-LIMITS-1 (DEFERRED).** Sensitive meaning without a known pattern, pull request text and content
  published before this phase are not covered. Acceptance dependency: a Director decision on a private place for
  security detail and production records.
- **EB-ASUS-REVIEWER-ROLE-1 (DEFERRED).** An ASUS task cannot finish without Codex until the installed tool is
  updated. Acceptance dependency: an approved ASUS update, then one task reviewed by `mac/claude-reviewer`.
- **EB-REVIEWER-IDENTITY-1 (DEFERRED).** One session can declare both roles and write its own report. Acceptance
  dependency: evidence of a separate reviewer session that the tool can check, or an explicit Director acceptance.

## Weekly three questions

1. **What did we learn?** A negative test that only asks "is there any complaint?" passes while another complaint is
   already there; it must demand a new message of the expected kind. And a repository believed private was public:
   visibility is measured, never remembered.
2. **How does this improve Turkish Rug House?** Its addresses, record ids and operational details are stopped
   before they can appear in a public repository.
3. **How does this become part of Hebun AI?** Publication safety is a step of the required check, and a delivery is
   accepted on checks, a separate review and the Director, not on the quota of one outside service.
