# A person can bring one report to Heby, and only that report travels

Heby's general chat could not read the organization's own prepared work, and the Operations chat sent the first
400 characters of every current item. The Director approved a controlled way in on 2026-12-24 (TD-9).

## What changed

**Choosing.** Each prepared item in Operations that is still in service has a "Talk to Heby" link. It opens the
general chat with that exact revision selected. The chat shows the title, the revision, whether it is old and
whether the text is cut. One click removes it. Heby never selects a report.

**Reading.** The browser sends only the reference. For every message the server reads that revision again for the
organization of the signed-in session (`work-artifacts/selected-report.server.ts`). A malformed, unknown, foreign or
unreadable reference is one answer, "could not be read". A retired report is refused. A refused message is not sent
and not recorded.

**Sending.** The report travels as the existing `work-artifacts` source, so the existing guards apply unchanged: the
organization's external-model permission for `work-artifact`, read on every call and required; the member-address
guard; the fence that keeps a record on one data line; and the usage record of TD-11. At most 12,000 characters
of one report are sent, and the model is told when it is a part or an old revision.

**Sensitive text.** `work-artifacts/sensitive-text.ts` refuses the whole report when its title or any part of its text
has a common format of an e-mail address, phone, card or Turkish ID number, IBAN or credential. Nothing is edited out.

**Removing.** After removal the reference is not sent, and the address no longer selects the report or the Operations
context. An earlier answer that was written from a report is withheld from the model unless that same revision is
still selected. If the citations that show this cannot be read, no history is sent.

**The Operations context (OPERATIONS-EXCERPT-GUARD-1).** Checks before the merge showed that the older path was wider
than the new one: a report refused in the general chat still sent its opening from Operations, and an answer written
there was replayed in the general chat. Now the same check judges every record's title and whole text there. A record
that fails it sends no excerpt, and a title that fails it is replaced. The newest 100 records are listed and the newest 20 carry
400 characters. The chat and both preparation forms say what is sent. An answer written from those excerpts reaches
the model only while a message carries them again, and never when it repeats a recognized sensitive value.

## Scope and limits

- No migration, no dependency, no new data class, no change to the permission gate or the spend limits.
- "Report" means any prepared work in Operations. Every member with a role can already read it there; there is no
  narrower role for it, here or in Operations.
- The sensitive-text check is a set of patterns. It misses some formats and does not recognize names or street
  addresses. The screen says so. It can also refuse a harmless number that looks like one of these.
- What a person types is sent as typed, including a passage they copied from a report.
- The Operations context still sends excerpts of prepared work that nobody selected, now bounded, checked and announced.
- Revising a draft sent the whole chosen draft without the sensitive-text check. REVISION-SENSITIVE-TEXT-1 closes this.
- The check is stricter than before, so a table with four 4-digit figures in a row can lose its excerpt.
- The fence keeps hostile text inside the data. It does not prove that the model ignores it.
- `/plan` and plans with AI do not use the selected report.
- A long selected report adds an estimated 3,000 to 5,000 input tokens to each message.

## Closure Contract (v1)

- Phase: HEBY-REPORT-CONTEXT-1
- Owner: `apps/dashboard/src/features/work-artifacts/selected-report.server.ts` with `apps/dashboard/src/features/heby-answer/model-answer.server.ts`
- Reached state: PRODUCTION-ACCEPTED
- Implementation commit: 6b2cfe7e
- Verification level: V3 — organization text crosses to an external provider and the permission boundary decides it, so the full suite ran
- Verification evidence: full suite on the same application source as 9d932cfa: 1197 run, 1194 pass, 3 red. `hw3-flow/wiring-and-firewall` pinned the old request shape; its two pins were updated in 9d932cfa and it passes. `development-continuity/closure-contract` was red only because this record had no commit yet, and passes with it. `r3w-flow/ambient-database-safety` BLOCKED (its canonical local database is off), as before. tsc and eslint clean, `next build` exit 0. Fourteen deliberate breaks of the guards each turn a named test red. `tests/heby-report-context-1` runs the real flow over a disposable database: selection, one usage record, removal, swap, unauthorized, foreign and malformed references, partial and withdrawn permission, retired and old revisions, the cut, sensitive text and hostile text. Independent review in three rounds: three P1 (a removed report coming back after a reload and after a re-render, sensitive formats missed), all fixed and covered by tests; the last round's one P2 (a number right after a colon or comma) was fixed and covered, not reviewed again. OPERATIONS-EXCERPT-GUARD-1, 6b2cfe7e: the 637 tests that touch this area ran again on its source. One pin of the preparation form's imports was extended by the new notice; it and its bite-proof pass. `ambient-database-safety` stays BLOCKED. `plan-step-idempotency-1/bite-proofs` is an unstable race test: 3 of 4 runs red on main 732ee552 without this work, 4 of 4 green with it. Seven more deliberate breaks each turn a named test red. A second independent review confirmed the gap is closed and found no P0 or P1; its smaller fixes were tested, not reviewed again. The screens were checked in a browser with synthetic data and a stub model: selection, removal, reload, refusals, the notice, and no sensitive value or Operations answer in the recorded requests
- Test environment: local macOS, Node 24.16.0, throwaway PostgreSQL 18.6 cluster with locale C as in CI, disposable detached worktrees; no live model call and no production read
- Deployment evidence: pull request 41 merged as aee4b2b6 on 2026-12-24; GitHub Production deployment 8827274911 success, and the public site served that deployment
- Production acceptance evidence: 2026-12-24, signed in on the live site. One wholly invented report was selected and three questions were asked: 3,713, 2,825 and 4,529 input tokens, 372, 369 and 1,021 output tokens, 5.0, 4.7 and 12.1 seconds, about 0.02 USD together at list price, one usage record for each. The first two answers were right; the third, a choice between options, was weak and led to HEBY-DECISION-ADVICE-1. The report was retired afterwards. Not checked: production error logs, the provider bill, a report near the 12,000 character limit
- Deferred risks: REPORT-CONTEXT-PRODUCTION-1 (CLOSED); REVISION-SENSITIVE-TEXT-1 (CLOSED)
- Director approvals: local implementation with the added conditions, 2026-12-24. Push and pull request, and closing the Operations gap in the same pull request, 2026-12-24. Merge and production deploy, 2026-12-24.

### Deferred risk detail

- **REPORT-CONTEXT-PRODUCTION-1 (CLOSED).** Closed by the live test of 2026-12-24 above: three questions about one
  invented report, with their usage records.
- **REVISION-SENSITIVE-TEXT-1 (CLOSED).** Closed in code by its own phase: `hebun-revision-sensitive-text-1-closure.md`.

## Weekly three questions

1. **What did we learn?** Removing a selection has to cover what was derived from it and where a reload lands. The first
   version removed the report from the request and still let a reloaded page send its opening lines.
2. **How does this improve Turkish Rug House?** A person can ask about a report they already have, without copying it into the
   chat, and can see exactly which revision leaves the organization.
3. **How does this become part of Hebun AI?** Selected context is an existing source with an existing data class, so new
   kinds of selected records need no new gate.
