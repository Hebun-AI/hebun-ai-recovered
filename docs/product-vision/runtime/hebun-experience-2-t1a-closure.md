# EXPERIENCE-2-T1A: the product stops saying and showing things that are not true

Base: `521aa170` (production, Next.js 16.5.3). Branch: `feat/experience-2-t1a-release`. First delivery of Experience
2.0. It changes no layout, no record, no permission and no schema.

## What was wrong

- `/privacy` said Hebun never reads the contents of a Drive file. It reads the files a person picks and keeps a
  copy. YouTube, the model providers and what remains after an ended connection were missing or wrong.
- 59 addresses showed invented records (goals, executions, experience, providers and more) to a real
  organization.
- The top bar had a search and an organization button with nothing behind them. Some links led back to their
  own page or to a missing screen.
- The connections page called a simulation catalogue "providers", and described a connection that can publish as
  read-only.
- An answer about one agent could appear under another. A Heby work card said an agent was working when none
  could take the work.

## What changed

| Area | Now |
|---|---|
| Privacy and terms | What is read, kept, sent to which provider, and what stays after a connection ends. Says plainly that Google, YouTube and GitHub have no disconnect control in Hebun yet |
| Invented pages | 404 for a real organization, decided on the server for each request; `/legal` shows a retired notice. The demo shell still shows them |
| Connections | Capabilities come from what was granted. A channel that can only be read is not shown as able to upload. A "connected" notice needs a connected record |
| Dead controls | Removed. They return with a server behind them |
| Agents and Heby | An answer appears on the agent it is about. "Ask" appears only when an agent can take the work |

Owner of the gate: `src/features/mock-surface-gating/invented-page-layout.tsx`, one rule for every invented page.

**Left open on purpose.** `/workflows` and `/director/registries/agents` stay reachable: their seeds are empty and
they are labelled simulated. A released test pins that.

## Independent review

A separate Claude agent read the change without running it. One high finding, fixed: the new privacy text
promised a disconnect that Google, YouTube and GitHub do not have. Its two medium findings (the same claim inside
the product, and older wider Drive grants) and the wording findings were fixed as well. The legal test now turns
red if a provider gains a disconnect while the page still says it has none.

## Not closed by this phase

- **T1A-DISCONNECT-1.** Google, YouTube and GitHub connections cannot be ended inside Hebun.
- **T1A-WIDE-DRIVE-1.** The code still supports the earlier, wider read-only Drive permissions. No production
  connection holds one (measured 2027-01-01).
- **CA1-LIVE-CHECK-1.** The signed-in live check of connection authority has not been done. It needs a person to
  sign in, once with and once without authority.

## Closure Contract (v1)

- Phase: EXPERIENCE-2-T1A
- Owner: `apps/dashboard/src/features/mock-surface-gating/invented-page-layout.tsx`
- Reached state: DEPLOYED
- Implementation commit: 15a24640
- Verification level: V3 — the change closes addresses on the server and states what the company does with personal data
- Verification evidence: red first for the legal pages. On the local commit with this source: the 113 test files that read a changed file pass, 8 of them mutation suites; tsc 0, eslint 0 errors, production build 0. With Next.js 16.5.3 under the change, the 105 of them that do not edit source, tsc and the build passed again. The built app answers 404 on `/director/executions` when a control plane is configured. Before the review fixes, 616 test files that do not edit source were run locally in batches; the six real mismatches found were corrected and pass. `tests/r3w-flow/ambient-database-safety.ts` was not run to a pass: it needs the canonical local database. The required full suite passed on the pull request: 1217 passed, 0 failed, 2 excluded. It did not include the two `.tsx` tests of this phase, because the runner collected only `.ts` files; they pass locally, and the runner is corrected on the next branch
- Test environment: local macOS, Node 24, a throwaway PostgreSQL 18 cluster; no provider call and no production access
- Deployment evidence: pull request 60 was squashed to `15a24640`; its tree equals the tested commit. The GitHub Production deployment record reads success at 2027-01-02T09:28:46Z; Vercel shows the deployment Ready with the public domains on it; the live style check passed. Seventeen signed-out addresses answer as before; the live privacy page states that Google, YouTube and GitHub have no disconnect control
- Production acceptance evidence: N/A — not claimed; no signed-in page was observed after the release
- Deferred risks: T1A-DISCONNECT-1 (DEFERRED); T1A-WIDE-DRIVE-1 (DEFERRED); CA1-LIVE-CHECK-1 (DEFERRED)
- Director approvals: 2027-01-02, development on a separate branch; 2027-01-02, release to production after the Next.js release, once every required check passes

## Weekly three questions

1. **What did we learn?** A true sentence becomes false when the product grows. Each public statement needs a test tied to the code it describes.
2. **How does this improve Turkish Rug House?** Its people see only real records and working controls, and can read what happens to their files and accounts.
3. **How does this become part of Hebun AI?** One server gate closes every invented page, and new screens start from a product that does not overstate itself.
