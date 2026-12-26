# LIVE-CSS-1 — the live site serves the styles of its own commit

## What happened

On 2026-12-25 the production build of `f37cef2d` succeeded and served a stylesheet with the new utility classes and the
old `globals.css`. The source on `main` was right, and the page came from the deployment of that commit. A redeploy without the
build cache corrected it.

## What was measured

The installed Next.js keeps Turbopack's work in `.next/cache/turbopack` between builds, on by default since 16.3.0. Three
attempts to bring the fault back on a Mac all built the right colours: the previous release's cache under the new source, a
chain of six releases each on the cache of the one before, and equal file times. So the build cache is the cause by the
evidence of the redeploy, and the exact fault inside it is **not proven**. The host's build log and cache could not be read.

## What changed

- `next.config.ts`: a production build no longer reads or writes that one cache. The dependency cache and the type-check
  cache stay, and so does everything for previews and local builds. Compiling took 12.7 s in place of 2.4 s on a Mac.
- `scripts/ci/live-css.mjs` with `.github/workflows/live-css.yml`: after each successful production deployment a clean build of
  that commit is compared with the stylesheets the public pages link. Any difference turns the run on that commit red.
- `workflow-firewall.ts` lets this one file start after a deployment or by hand. Every other rule applies to it unchanged.

## Limits

- A redeploy started by hand on the hosting dashboard adds a new success status to the existing GitHub deployment, seen on
  2026-12-25, so it should start the workflow too. That has not been observed yet; starting it by hand always works.
- When `main` already holds a newer commit, a difference is left to that commit's run. If that deployment fails, start the workflow
  by hand.
- The cache setting depends on the host giving the build its `VERCEL_ENV`. It did on 2026-12-26; if that ever stops, the cache is
  back without a word and only the live check stands.
- The check reports; it does not roll back. GitHub may send nobody a mail for a run that a deployment started.
- It sees the stylesheets of the public pages, which today are the stylesheets of the whole application. Scripts are not compared.
  A test fails when a source file other than the root layout imports a stylesheet or a font.

## Closure Contract (v1)

- Phase: LIVE-CSS-1
- Owner: `apps/dashboard/scripts/ci/live-css.mjs` with `apps/dashboard/next.config.ts`
- Reached state: PRODUCTION-ACCEPTED
- Implementation commit: 01e6138c
- Verification level: V2 — the production build and the boundary test of every workflow
- Verification evidence: `apps/dashboard/tests/ci-quality-gates-1/live-css.ts` (an old colour, a missing rule, another order and an unknown or unlinked stylesheet are refused, and so is a deployment that replaces a matching one; an unreachable page or an absent build is no pass; the setting per environment) and `apps/dashboard/tests/ci-quality-gates-1/workflow-firewall.ts`; the continuity test, three other tests that read the build setup, tsc, eslint and a production build pass. The step of the workflow, run word for word in a Linux container, found both live stylesheets equal: no false alarm. An independent review left no open finding. The full suite passed on a9eb1d49 (1198 passed, 0 failed, 2 excluded). On pull requests the workflow is green without comparing anything, because a preview deployment ends it first; only a production run is evidence
- Test environment: local macOS and a Linux container, Node 24; the check itself also read the public pages of the live site; no provider and no database
- Deployment evidence: GitHub Production deployment 8861279980 of merge commit 85edc27f, success, 2026-12-26. Workflow run 51942761228 checked out that commit, built it clean and reported two live stylesheets equal; a second clean build on macOS agreed
- Production acceptance evidence: 2026-12-26, deployment 8861279980: the live stylesheets equal a clean build twice over (workflow run 51942761228 and a local build). The Director read `⨯ turbopackFileSystemCacheForBuild` in the build log of that deployment; it compiled in 10.6 s. Landing, sign-in, home and Heby were seen at 375 px, and landing, sign-in and Heby at desktop width, without a console error
- Deferred risks: STALE-BUILD-CACHE-1 (DEFERRED)
- Director approvals: preparing this change, local commit, push and pull request, 2026-12-25. Merge and production deploy, and closing the phase after these checks, 2026-12-26.

## Weekly three questions

1. **What did we learn?** "Deployment successful" says the build ended, not that people get the new version.
2. **How does this improve Turkish Rug House?** What was approved is what the team sees, without someone comparing by eye.
3. **How does this become part of Hebun AI?** A release is confirmed from the live site, automatically.
