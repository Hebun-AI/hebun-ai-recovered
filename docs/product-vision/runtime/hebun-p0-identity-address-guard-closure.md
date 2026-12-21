# P0 — Identity address guard on provider-bound requests

A runtime check in the one place every Claude request is built (`generateHebyModelAnswer`, the real
Anthropic egress block). Before dispatch admission it refuses a request whose content holds the e-mail
address of anyone who ever held a membership in the requesting organization. It is the second line of
defence; the first stays the source layer (no Heby grounding source reads `users.email`, B6-21).

## What changed

- `src/features/auth-runtime/identity-address-match.ts` (pure). Fixed-point canonicalisation, at most four
  rounds: default-ignorable and format characters dropped, `\u0040` and UTF-8 percent runs decoded, NFKD,
  combining marks dropped, lower case, Turkish dotless `i`. Text still changing after four rounds is
  unresolved. Matching is of the WHOLE canonical member address on address boundaries. A stored address
  is compared exactly as canonicalised; one without a usable canonical form makes the check refuse.
- `src/features/auth-runtime/identity-address-guard.server.ts`. Identity owns `users.email`, so the read
  lives here and only a count leaves it. Order: tenant (missing → unavailable); canonical text (unresolved
  → unavailable; no `@` → clear without a read); one read of the tenant's members' addresses inside a
  transaction with `SET LOCAL statement_timeout`, bounded at 5,000 rows, plus a caller-side race. Any
  failure, overflow or unresolved text is `unavailable`. The log line carries a status and a count only.
- `src/features/heby-model/heby-model-generation.server.ts`. In the real-egress block, after the external
  AI data-use decision, the projected evidence is computed and the exact content the client receives
  (every string leaf of the request, never JSON) is checked BEFORE dispatch admission. Anything but
  `clear` returns the existing `DATA_USE_NOT_AUTHORIZED`: no cap charge, no disclosure evidence, no network
  call. No exemption for text the user typed. A fake transport is not gated, as before.
- Tests: `tests/p0-identity-address-guard/runtime-guard.ts`, `tests/p0-identity-address-guard/bite-proofs.ts`.

## Scope

Guaranteed: a stored member address, written as the same address in a supported spelling — case,
compatibility forms (fullwidth `＠`, `﹫`, fullwidth letters), percent and `\u0040` escapes (nested up to the
bound), invisible and default-ignorable characters, Turkish letters, NFC/NFD, Markdown emphasis or code,
URL paths and query strings — does not reach the provider.

Out of scope by design, pinned as KNOWN GAP assertions: `@` look-alikes no normalisation maps (U+13AF),
spelled separators (`(at)`), characters inserted between `@` and the domain, obfuscated domains, base64 or
other encodings, addresses split or reordered, sub-addressing or any spelling that is a different string
from the stored address, addresses of non-members, provider-side native web search results, media
transports.

## Fast path

A canonical text without `@` cannot hold a whole address, so it needs no read. Measured locally, Node
24.16.0: 19 KB request without `@` 0.06 ms per request and 0 database reads in 50; with `@`, 5,000 members
and a simulated 5 ms read, 8.6 ms per request and one read each. Matching 100 KB against 5,000 members
3.7 ms; repeated `@domain` worst case 5.0 ms.

## A malformed `users.email` in a tenant

Effect: if any address of the organization's members (current or former) has no usable canonical form
(no `@`, an empty local part or domain after canonicalisation, or escapes nested beyond the bound), every
model request of that organization whose text contains an `@` is refused with `DATA_USE_NOT_AUTHORIZED`,
logged as `identity address check unavailable`. Requests whose resolved canonical text has no `@` are
unaffected (a literal `%40` or `\u0040` canonicalises to `@`; an unresolved text is refused regardless). This is the intended
fail-closed direction: an address that cannot be compared cannot be protected.

Safe correction procedure:
1. Do not disable, bypass or special-case the guard, and do not retry the refused request.
2. Identify the organization from the refusal log line's request context; the line never names an address.
3. Find the record read-only: list that tenant's member addresses and, in a local script, run each alone
   through `countAddressesIn("x@y", [address])` from `identity-address-match.ts`; a result of `unresolved`
   marks the record (this applies the same resolution AND non-empty local-part/domain checks the guard
   uses — `canonicalize` alone does not). Never copy addresses into tickets or logs.
4. Correct it only through Identity's own released writer for that person; where none applies, it is a
   Director-gated production data correction, never an ad-hoc SQL write.
5. Confirm by one `@`-bearing request succeeding for that organization.

## Closure Contract (v1)

- Phase: P0-IDENTITY-ADDRESS-GUARD
- Owner: Identity (`apps/dashboard/src/features/auth-runtime/identity-address-match.ts`, `identity-address-guard.server.ts`) and the generator's real-egress gate (`apps/dashboard/src/features/heby-model/heby-model-generation.server.ts`)
- Reached state: VERIFIED
- Implementation commit: THIS COMMIT
- Verification level: V3 — security, tenant isolation and the provider egress boundary; full suite run for that reason before commit
- Verification evidence: full suite `node scripts/run-tests.mjs --exclude-manifest scripts/ci/suite-exclusions.json` on this change rebased onto main 09f89f37 (after PR #34): 1187 passed, 0 failed, 2 excluded (manifest: r3w-flow/ambient-database-safety BLOCKED, plan-step-idempotency-1/bite-proofs PRE-EXISTING), 1189 total, exit 0, tree unchanged after the run; tests/p0-identity-address-guard/bite-proofs.ts 28/28 mutations failed for their stated reason, sources restored byte-identically; the same full suite at the earlier base 69b8f98d also 1187/0; affected-suite regression 422/422 before the documentation; tsc --noEmit clean, eslint clean on changed files, npm run build green in this worktree, development-continuity closure-contract PASS; outside audit (Codex gpt-6-astra, read-only): final code audit 0 P0 / 0 P1 / 1 P2 (recorded as P0-ADDRESS-GUARD-UNDERSCORE-FP-1), pre-commit verification 0 P0 / 0 P1 (its two documentation findings corrected in this record), rebased change set 0 P0 / 0 P1 with the MASTER-ROADMAP §21/§22 and learnings merge confirmed lossless
- Test environment: local macOS, Node 24.16.0, disposable scratch clone at 09f89f37 with this change applied (bite-proofs and the full suite never ran in this worktree), session-created PostgreSQL 18.6 on 127.0.0.1:55432 (initdb in the scratch directory, stopped afterwards); build in this worktree
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not deployed
- Deferred risks: P0-ADDRESS-GUARD-UNDERSCORE-FP-1 (DEFERRED); P0-ADDRESS-GUARD-WEB-SEARCH-1 (DEFERRED); P0-ADDRESS-GUARD-MEDIA-EGRESS-1 (DEFERRED); P0-ADDRESS-GUARD-MALFORMED-IDENTITY-1 (DEFERRED)
- Director approvals: P0 central e-mail protection plan and test plan, 2026-12-21; runtime guard design, 2026-12-21; no exemption for user-typed addresses, 2026-12-21; option A (exact whole-address matching), 2026-12-21; P1/P2 fixes, 2026-12-21; remaining P2 deferred as technical debt, 2026-12-21; commit and pull request, 2026-12-21. Merge and production deploy are NOT approved.

### Deferred risk detail

- **P0-ADDRESS-GUARD-UNDERSCORE-FP-1 (DEFERRED).** False positive in the safe direction. The local-part
  boundary looks back 16 characters, so `buyer` followed by a run of 16 or more `_` and then a member
  address is refused although it is a different mailbox. Reproduce: member `ali.yilmaz@acme-rugs.test`,
  text `buyer` + `_` × 16 + `ali.yilmaz@acme-rugs.test` → count 1. Acceptance dependency: scan the whole
  formatting run and its preceding code point, with a regression test for runs of 16+, and the existing
  P2 tests (Markdown emphasis, URL path, query string) still green.
- **P0-ADDRESS-GUARD-WEB-SEARCH-1 (DEFERRED).** With native web search enabled, the provider retrieves
  pages Hebun never sees; a member address published on the web can reach the model through search
  results. Acceptance dependency: a Director product decision (accept, or restrict web search).
- **P0-ADDRESS-GUARD-MEDIA-EGRESS-1 (DEFERRED).** Image and video generation transports do not pass this
  check. Acceptance dependency: a separate phase applying `identity-address-match.ts` at those seams.
- **P0-ADDRESS-GUARD-MALFORMED-IDENTITY-1 (DEFERRED).** A malformed `users.email` makes an organization's
  `@`-bearing model requests refuse (above). Acceptance dependency: a read-only production census showing
  that no member address of any tenant yields `unresolved` from `countAddressesIn("x@y", [address])`,
  recorded before release.

## Weekly three questions

1. **What did we learn?** A runtime address check cannot be made complete against deliberate spelling;
   four outside audits each found a new spelling while permissive matching added false positives. Exact
   whole-address matching with a fixed-point canonical form, a stated scope and fail-closed refusals is the
   honest second line. Removing a fast path to close a gap moved the failure into eight released suites.
2. **How does this improve Turkish Rug House?** An employee's e-mail address no longer leaves for a model
   provider in an answer, a draft or a pasted question, even when the source layer misses it.
3. **How does this become part of Hebun AI?** Every Claude request passes one check, owned by Identity,
   before any cap or evidence is written; the scope it guarantees and the gaps it does not are pinned by
   tests.
