# EXPERIENCE-2-T2A — release, failure and rollback plan

Written before any release. Every step that touches production needs its own Director approval.
Migration: `20270102105742_t2a_resume_1`, ledger 96 to 97, digest `db2104d1e872d8f378f08209fed2f4d6` to
`93040591c1e834000cbecf38c4afef3f`. It adds one table, `unchecked_agent_drafts`, with its indexes and constraints. It
changes no existing table and no row.

**Database first, code second.** The live code never names the table; its package, permission and plan suites pass on a
database that already has it. The new code needs it: without the table an agent's draft is refused before anything is
paid, and giving or withdrawing a data permission fails, because both delete what was kept under the old permission.

1. The required checks pass on the last commit of the pull request.
2. In a clean checkout of that exact commit the Director runs `npm run platform:migrate`. It must find 96 applied with
   the first digest above and exactly one pending. Anything else: stop.
3. Success is ledger 97 with the second digest and unchanged organizational data. A second run reports `ALREADY_CONVERGED`.
4. Production still runs the old code: sign in and see that Heby and the agent screens load.
5. Merge. Read the result from the Production deployment record, not from the merge.
6. Acceptance without a model call: the next hourly observation scan answers as before and logs no
   `expired-drafts-not-erased`. A real agent draft is a paid call and needs its own approval.

No new secret or setting. The drafts are sealed with a key derived from the one that already protects provider
credentials. If that key is missing, nothing is kept and a draft is still never shown unchecked.

**If the migration stops** or the connection is lost, run it again; it reads the ledger first. A ledger that is neither
96 nor 97, or another digest: stop, no manual SQL.

**If the code is at fault**, promote the previous deployment and revert the pull request; leave the table. The old code has
no hourly deletion, so rows kept in the last 24 hours would stay, sealed, with nothing that reads them. Within a day of a
rollback the Director approves one statement, `delete from unchecked_agent_drafts`, run from the same protected path as
the migration. Nothing depends on those rows: the cost of deleting them is that a draft in waiting is paid for again.

**Removing the table** is a later migration of its own, after the code that names it is gone. It is never part of a rollback.
