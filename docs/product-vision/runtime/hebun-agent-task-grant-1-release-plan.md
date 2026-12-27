# AGENT-TASK-GRANT-1 — release, failure and rollback plan

**Carried out on 2026-12-27; the result is in `hebun-agent-task-grant-1-closure.md`.** Written before any release. Every numbered step that touches GitHub or production needs its own Director approval.
Migration: `20261227101623_agent_task_grant_1`, ledger 94 to 95, digest `dadea71f26f6820ebbc97e8018624565` to
`47d4ee3aba99062df984f006b59fe199`. It adds one enum value, one table, its indexes and constraints, one function and
two triggers. It changes no existing table and no row.

## The rule

**Database first, code second.** The released code works on the new schema. The new code does not work on the old
schema: every assignment and revision of agent work is refused until the table exists. A merge to `main` deploys to
production at once, so the migration must be complete and verified before the merge.

## Before anything reaches production

- **Withdrawing a grant does not depend on the draft comparison (ATG1-DRAFT-SCAN-1).** Release only a branch head that
  contains `/api/agent-task-grant/withdraw`; 3837c61c does not.
- **816dcf29 is never released by itself.** It was pushed only together with its fix 3837c61c. The pull request is opened
  from the branch head and merged as a squash, so that 816dcf29 is never a commit on `main` that can be deployed.

## Acceptance criteria of the pull request

The pull request names these, and it is not merged until each has a recorded result.

- **Withdrawing in a real browser with a signed-in session.** On a test database with invented data, no model call and
  no production data: a signed-in Governance authority gives a permission and withdraws it from the work card; the same
  works while the lists are still loading and when they fail; a signed-in member without authority is refused. The
  recorded grant, not only the message on the screen, shows the withdrawal. Status: PASSED, 2026-12-27.
- The required checks `quick`, `targeted` and `full-suite` pass on the head commit.

## Order

1. Push the branch, open the pull request, wait for the required checks (`quick`, `targeted`, `full-suite`).
2. Read the production ledger with the ceremony's own check. Expected: 94 applied, digest `dadea71f…`, one pending.
   Anything else: stop.
3. In a clean checkout of the exact commit to be released, the Director runs `npm run platform:migrate` in a terminal.
   The ceremony proves the target and the ledger prefix, takes and validates a backup, then asks for the number of
   pending migrations. It must say `1`. Answer at once: an idle connection has been dropped at this prompt before.
4. Success means: ledger 94 to 95, digest `47d4ee3a…`, organizational data unchanged. Run it once more; it must report
   `ALREADY_CONVERGED`.
5. Check production on the OLD code: sign in, open Heby, and see that the agent and work screens load.
6. Merge. Read the deployment from the Production deployment record, not from the merge.
7. Acceptance without a model call: the panel opens for a work item and an agent, says that no permission exists, and
   nothing is preselected. Recording, using and withdrawing a real grant belongs to TEST-1 and has its own approval.

## If something fails

| What is seen | What is true | What to do |
|---|---|---|
| Ceremony stops before the prompt (target, ledger or backup) | Nothing was applied | Fix the named cause; do not go around the check |
| Connection lost at the prompt, or the output was not seen | Unknown | Run the ceremony again; it reads the ledger first. 94: continue. 95 with the right digest: done |
| `MIGRATION_FAILED`, ledger still 94 | The one transaction rolled back | Production is unchanged; keep the old code, find the cause, do not merge |
| `POST_VERIFY_FAILED`, or a ledger that is neither 94 nor 95 | Not understood | Stop. No merge, no second attempt, no manual SQL. Director decision with the backup at hand |
| Organizational data reported as moved | Either other live use during the run or a fault | Stop and compare the named tables before the merge |
| Migration done, merge or build fails | Old code on the new schema | Safe to leave; fix the build |
| Code deployed without the table | Assignments and revisions are refused; nothing is sent to the model | Run the migration, or return to the previous deployment |
| Code deployed, a fault in assigning, revising or the model gate | The new code is at fault | Roll the code back as below |

## Rollback

**Roll back the code only and leave the schema.** Promote the previous production deployment (`2adf185e`), then revert
the pull request so that `main` and production agree. The old code never reads the new table.

Never deploy, or roll back to, 816dcf29 alone: it can send an agent's older draft under a grant and record that call as
one made under the grant. The release is the branch head.

After a code rollback:

- Grants are no longer read. An agent's request is decided by the organization's own authorization alone, as before this
  phase. If that authorization is on, work that had a grant is sent with the ordinary, wider context. Before using such
  work items under the old code, check whether the authorization is on.
- Grant decisions and audit rows stay as history.
- Drafts made under a grant that named Knowledge are described wrongly by the old screens: the Heby panel says that
  Knowledge could not be read, and the revision panel says that retrieval supplied it. The stored record is right; only
  the old wording is not.
- Production ceremonies refuse a checkout older than the ledger. Run them from a checkout that contains migration 95.

**Do not remove the schema by hand.** PostgreSQL cannot drop an enum value, so the migration cannot be applied again
after the table is dropped and its ledger row removed; it stops on the existing value. A schema that must go is removed
by a new, forward migration.

**Restoring the backup is the last resort**, only for damaged data and only by Director decision: it also loses
everything written after the backup.

## What was rehearsed, and what was not

On a throwaway PostgreSQL 18, 2026-12-27, with the ceremony's own engine call and ledger check:

- 94 to 95 applied, both digests as above; a second run changed nothing.
- The same migration with an error added after its last statement: ledger still 94, and no table, enum value or
  function was left behind.
- Table, function and ledger row removed by hand, then applied again: refused, "enum label already exists".
- The released code (`2adf185e`) run over the 95 schema: 21 of 23 test files for assigning, revising, scheduled
  agent work, Governance and the model gate passed. The other two only assert the number 94.

Not rehearsed: the production cluster itself, its backup size and time, the terminal prompt, and a real Vercel rollback.
