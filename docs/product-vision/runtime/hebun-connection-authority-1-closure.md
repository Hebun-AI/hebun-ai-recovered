# CONNECTION-AUTHORITY-1: only someone with current authority may change a provider connection

Base: `af0d7dcd` (production). Branch: `fix/connection-authority-1-release`. Release approved by the Director on
2027-01-01, on the condition that the pre-release checks find no critical risk.

## What was wrong

Every connection route and action asked "is this a signed-in member?" and nothing more. Reproduced on
the unchanged source with 67 checks, 42 of them broken:

- A plain member could start Google, Instagram and GitHub connections, disconnect Instagram, and save,
  replace or revoke the organization's own Anthropic key.
- A withdrawn delegation, a changed role, an ended membership or a suspended organization did not stop a
  return that was already under way.
- A return racing a disconnect left a live token on a row that said `disconnected`.
- Two people saving a model key at once created two live keys.

Cross-organization returns were already refused.

## The rule

| Organization | Who may connect, change or end a connection |
|---|---|
| Governance established | The founding human, or a human holding a live delegation |
| No Governance yet | The organization's owner. Self-service sign-up creates no Governance, so without this a new organization could connect nothing |

In both cases the organization is active and the human is an eligible member now. An authority that
cannot be read is `authority-unavailable`, never "no Governance here".

Owner of the rule: `src/features/integration-authority/connection-authority.server.ts`.

## Where it is asked

| Provider | Start | Return, before the provider is contacted | Inside the writing transaction |
|---|---|---|---|
| Google (Drive, YouTube account) | yes | yes | yes |
| Instagram, switch and disconnect | yes | yes | yes |
| GitHub | yes | yes | yes |
| Anthropic key: save, revoke, stop | — | yes (save, stop) | yes |
| YouTube read-only key (operator script) | yes | — | no, a person at a terminal |

Authority rows are locked shared until the write commits, in one order: organization, founding decision,
membership, connection, credential. Ending a connection is one transaction. Pages hide controls the
server would refuse; hiding is not the enforcement. `tests/connection-authority-1/writers-census.ts`
fails when a new module can change a connection without being named.

**Unchanged on purpose.** Token refresh, verification, scheduled observation and publishing do not ask for
human authority: they continue a grant a human already made and keep working after that person leaves.

## What the independent review found

A separate Claude agent read the first commit without running it. No critical finding. Reproduced as
failing tests, then fixed:

1. A connection refreshed over 100 times lost sight of its own live token: reconnect was refused and
   disconnect reported success while leaving a live token. Pre-existing.
2. Two people switching Instagram accounts could end each other's new connection while the page said
   `connected`. Pre-existing.
3. An authority that became unreadable inside the write gave a raw error page.
4. The tests did not prove the locks. Delegation withdrawal, suspension and membership end are now run in
   flight against a grant, in both orders.

The full suite then showed that one of those fixes had changed a released answer: ending an ended
connection said success instead of refusing. The refusal is back, and only the account switch treats
"already ended" as done.

A second independent review read everything after the first commit, then each fix it led to. No critical or
high finding. Reproduced red (10 and 6 broken), then fixed:

5. Two people switching at the same moment could each bind a different account, and both stayed connected.
   An organization now binds one Instagram account at a time, decided inside the writing transaction.
6. The person whose switch was refused left an empty draft behind, which blocked publishing. It is removed.
7. Two people re-picking the current account: the second was told it had failed.
8. After 200 ended connections the live one was no longer listed, so it could not be disconnected.

The full suite then refused the first form of fix 5: SQL inside a provider file, and a reconnect that made
others wait. The integration authority owns the lock now and takes it only for a first binding. The reviewer
read that form too and found no deadlock and nothing critical or high.

Accepted as is: a start whose authority ends in the instant between check and draft leaves an empty draft.
It holds no secret and its return is refused.

## Pre-release checks, 2027-01-01

| Check | Result |
|---|---|
| `tests/r3w-flow/ambient-database-safety.ts` against the real canonical local database | Passed. The database is byte-identical before and after |
| Production, read-only, no secret read | No ended connection holds a live credential. No organization has two connected Instagram or model accounts. No Google connection holds a Drive-wide grant |
| Drive file picker | One gap found and closed, below |

**The picker gap.** The picker hands a member a short-lived Google token. It checked that the per-file grant
was present, not that it was the only one. A connection keeps earlier grants when it is upgraded, so a
connection holding both would have sent a Drive-wide token to a browser. No production connection holds both.
The picker now refuses any connection with a grant beyond identity and chosen files.
Owner: `src/features/provider-content-admission/authorize-picker-session.server.ts`.

## Not closed by this phase

- **CA1-REACH-1.** Any member can still use a connection: the Drive file picker gives them a short-lived
  Google token, and files they choose become readable to the connection. The token reaches only files already
  chosen for Hebun, and can also edit those.
- **CA1-DEPARTURE-1.** Connections belong to the organization and keep working when the person who made
  them leaves. `revokeMembership` still has no caller. Personal connections need a schema decision.
- **CA1-PROVIDER-REVOKE-1.** Ending a connection does not revoke the grant at the provider.
- **CA1-HISTORIC-ROWS-1.** Measured 2027-01-01 and closed: no ended connection holds a live credential.
- **CA1-REVOKED-SECRET-1.** Revoked tokens stay in the database, encrypted. No code path reads them back, but
  they should be destroyed.
- **CA1-DRAFT-1.** A switch somebody starts and never finishes still leaves an empty draft that blocks
  publishing until the next switch. Pre-existing.
- **CA1-ERROR-PAGE-1.** If the database drops in the last step of an Instagram or GitHub return, the person
  sees a raw error page. Nothing is half written. Pre-existing for the most part.
- **CA1-NO-DELEGATE-1.** If the founding human of a governed organization leaves without a delegate, nobody
  can manage its connections.

## Behaviour change on release

Members and owners without Governance authority, in an organization that has Governance, lose the
connection controls. A delegation gives them back. An organization binds one Instagram account at a time; one
that already has two must disconnect one before it can switch. No migration, no configuration change; existing
connections and automations are not touched. Rollback is the previous deployment.

## Closure Contract (v1)

- Phase: CONNECTION-AUTHORITY-1
- Owner: `apps/dashboard/src/features/integration-authority/connection-authority.server.ts`
- Reached state: DEPLOYED
- Implementation commit: e02fde9f, 0d7711b3, a3866ed1, 39f65338, 7740a00a, 659b271c, e6ee2948, ed611471
- Verification level: V3 — the change decides authority over credentials and touches every provider connection path
- Verification evidence: red first: 67 checks on the unchanged source af0d7dcd, 42 broken; every review finding was reproduced red before its fix. On e6ee2948: 56 authority checks, 67 concurrency checks and the writers census pass, and removing each of thirteen guards turns them red. Of 1218 test files, the 1084 that do not edit source ran on e6ee2948: 1083 passed, and `tests/r3w-flow/ambient-database-safety.ts` passed on 2027-01-01 against the canonical local database. The picker guard was red first on ed611471's parent; its suite, tsc and eslint pass on ed611471. Of 13 mutation suites that read a changed file, 9 that read the latest changes passed on e6ee2948 and 4 on 0d7711b3. The other 121 mutation suites name no changed file and rest on the AGENT-REVOCATION-1 full-suite baseline. tsc 0, eslint 0 errors, production build 0
- Test environment: local macOS, Node 24, a throwaway PostgreSQL 18 cluster, captured providers; no real provider call and no production access
- Deployment evidence: pull request 58 was squashed to `60657480`; its tree equals the tested branch commit `15856f8b`. The GitHub Production deployment record for `60657480` reads success at 2027-01-01T08:05:14Z; Vercel shows the deployment Ready with the public domains on it; the live style check passed. The required checks passed on the branch commit, the full suite in 48 minutes. Fifteen signed-out routes answer exactly as before the release
- Production acceptance evidence: N/A — not claimed; the signed-in connection pages have not been observed since the release
- Deferred risks: CA1-REACH-1 (DEFERRED); CA1-DEPARTURE-1 (DEFERRED); CA1-PROVIDER-REVOKE-1 (DEFERRED); CA1-HISTORIC-ROWS-1 (CLOSED); CA1-REVOKED-SECRET-1 (DEFERRED); CA1-DRAFT-1 (DEFERRED); CA1-ERROR-PAGE-1 (DEFERRED); CA1-NO-DELEGATE-1 (DEFERRED)
- Director approvals: 2027-01-01, work on a separate security branch; 2027-01-01, release to production once the pre-release checks are complete and show no critical risk

## Weekly three questions

1. **What did we learn?** Being signed in is not permission. Permission has to be read again at the moment something is written, because it can end while a provider is answering.
2. **How does this improve Turkish Rug House?** Only the people it chose can connect, switch or end its Instagram, Google and GitHub accounts, and ending one really ends it.
3. **How does this become part of Hebun AI?** One rule owns every provider connection, and a census stops a new provider from skipping it.
