# HEBY-COORDINATOR-1 — release, failure and rollback plan

Written before any release. Every step that touches production needs its own Director approval.
Migration: `20261228110834_heby_coordinator_1`, ledger 95 to 96, digest `47d4ee3aba99062df984f006b59fe199` to
`db2104d1e872d8f378f08209fed2f4d6`. It adds two tables with their indexes, constraints and insert-only triggers. It
changes no existing table and no row.

**Database first, code second.** The released code never reads the new tables. The new code reads them whenever a work
package is prepared, so a merge to `main`, which deploys at once, comes only after the migration is verified.

1. The pull request's required checks (`quick`, `targeted`, `full-suite`) pass on its last commit.
2. In a clean checkout of that exact commit the Director runs `npm run platform:migrate`. It must find 95 applied with
   the first digest above and exactly one pending. Anything else: stop.
3. Success is ledger 96 with the second digest and unchanged organizational data. A second run reports `ALREADY_CONVERGED`.
4. Production still runs the old code: sign in and see that Heby and the agent screens load.
5. Merge. Read the result from the Production deployment record, not from the merge.
6. Acceptance without a model call: `/heby?plan=new` shows the goal form and no plan. A real plan belongs to TEST-2.

If the ceremony stops or the connection is lost, run it again; it reads the ledger first. A ledger that is neither 95 nor
96, or another digest: stop, no manual SQL. If the code is at fault, promote the previous deployment and revert the pull
request; leave the tables. Work items a plan opened stay ordinary work items under the old code, without the plan's order
and without the task text reaching the agent.
