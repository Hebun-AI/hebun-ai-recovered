# NEXT-SECURITY-UPGRADE-1: Next.js 16.5.3

Base: `60657480`. Released as pull request 59. Two files changed: `package.json` and `package-lock.json`. No source,
schema or configuration change.

## Why this version

Checked on 2027-01-02 against the vendor's published advisories, its release notes, and the OSV database. The last
security release of this line is 16.5.2; 16.5.3 adds fixes on top and was the newest stable release. None of the
sources lists 16.5.3 as affected. The package hash in the lockfile equals the one the npm registry publishes.

## One failed run

The first full-suite run ended 1215 passed, 1 failed. In `tests/youtube-social-intelligence/bite-proofs.ts` a child
process that normally takes half a second did not finish in 300 seconds. That child loads no Next.js code, and its
runner packages have the same versions as before. Locally the whole test passed 6 times and the child 200 times. The
release waited. A second full run on the same commit passed: 1216 passed, 0 failed, 2 excluded. The cause of the
stall is not proven; a similar one was seen once before, on pull request 46. Kept open as CI-CHILD-STALL-1.

## Rollback

Fix forward, or pin 16.5.2. A return to a deployment before this one brings the earlier framework back, so it is only
for an outage, by Director decision, until the forward fix is out.

## Closure Contract (v1)

- Phase: NEXT-SECURITY-UPGRADE-1
- Owner: `apps/dashboard/package.json`
- Reached state: DEPLOYED
- Implementation commit: aa9250b6, 06822d43
- Verification level: V3 — the framework under every route, and a release
- Verification evidence: on 06822d43: full suite 1216 passed, 0 failed, 2 excluded on its second run (first run 1215 passed, 1 failed, see above); tsc 0, production build 0, 30 security test files pass locally
- Test environment: GitHub Actions with PostgreSQL 18; local macOS, Node 24, a throwaway PostgreSQL 18 cluster
- Deployment evidence: squashed to `521aa170`; its tree equals the tested commit. The GitHub Production deployment record reads success at 2027-01-02T08:35:32Z; Vercel shows the deployment Ready with the public domains on it; the live style check passed. Seventeen signed-out addresses answer exactly as before the release
- Production acceptance evidence: N/A — not claimed; no signed-in page was observed after the release
- Deferred risks: CI-CHILD-STALL-1 (DEFERRED)
- Director approvals: 2027-01-02, release to production once official sources, security tests, full regression, build and CI are confirmed

## Weekly three questions

1. **What did we learn?** A failed required check stops the release first and is explained second. A rerun counts only when it is recorded next to the failure.
2. **How does this improve Turkish Rug House?** Its workspace runs on a framework version with no known published advisory.
3. **How does this become part of Hebun AI?** Every release now checks the vendor's own advisories, not only the package audit.
