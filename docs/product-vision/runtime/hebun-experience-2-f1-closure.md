# Experience 2.0 F1 — Heby's palette, both themes, tables and code

The first phase of the Experience 2.0 plan (`docs/superpowers/plans/2026-12-25-experience-2-heby-chat.md`).

## What changed

- `globals.css`: Heby's scope is night black with champagne gold, and has a light variant. The shell around Heby
  goes dark only while Heby is dark; before, a light screen would have had a black bar on top.
- `heby-markdown.tsx`: a Markdown table is a table, and a code block names its language. A header keeps its letters
  as written, because CSS upper case turns the Turkish i into I. A number and its unit stay on one line. A wide table
  or line scrolls inside its own frame. The review also led to a faster heading rule and a stricter same-site link rule.
- `theme.ts`: the customer workspace opens Dark. A stored choice wins, so nobody who picked a theme sees a change.
- Seven existing tests pinned the old colour, the old default or "a table is shown as text"; they now pin the new decision.

Nothing in the request to the model, the instructions, the authorization path or the data model changed.

## Limits

- The orb and the dimmed message field of the empty screen are unchanged and still faint. F2 replaces that layout.
- The workspace's menu keeps its blue and violet; only Heby carries the gold.
- Screens were checked with an invented conversation in a local app without sign-in, not on a phone and not with a screen reader.
- There is no copy button and no syntax colouring; F3 decides the first.

## Release

The full suite passed on the pull request (1197 passed, 0 failed, 2 excluded). The first production build reported success
with the new components and the old `globals.css`, so Heby kept its old colours for about twelve minutes. No data and no
permission was involved. LIVE-CSS-1 holds the investigation and the check that now follows every deployment.

## Closure Contract (v1)

- Phase: EXPERIENCE-2-F1
- Owner: `apps/dashboard/src/components/layout/heby/heby-markdown.tsx` with `apps/dashboard/src/app/globals.css`
- Reached state: PRODUCTION-ACCEPTED
- Implementation commit: e256d45d
- Verification level: V2 — one presentation seam shared by the full workspace and the quick panel, plus the default theme of the customer workspace
- Verification evidence: the 83 test files that touch this area pass: 76 suites, five of them over a disposable PostgreSQL cluster, and 7 bite-proof files in a separate copy. tsc, eslint on the changed files and the production build are clean. Both themes were looked at on 1440 and 390 px with no page overflow, and six other workspace pages were opened in Dark: no text under 3:1. A separate review found no P0 or P1; its P2 and P3 findings are fixed and pinned by tests. Not run locally: the full suite; its label starts it on the pull request
- Test environment: local macOS, Node 24, throwaway PostgreSQL 18 cluster with locale C, Chrome at 1440 and 390 px; no model call and no production access
- Deployment evidence: GitHub Production deployment 8840151126 of merge commit f37cef2d, success, 2026-12-25. That build served the old stylesheet; the Director redeployed without the build cache, and at 09:01 UTC the live stylesheets equalled a clean build of the same commit
- Production acceptance evidence: 2026-12-26, deployment 8861279980 of merge commit 85edc27f: signed in, Heby shows the new palette at desktop and 375 px width. A stored light choice was honoured. The dark palette (#0b0d12) was seen by switching the theme attribute in the page only; no message was sent
- Deferred risks: HEBY-TABLE-RENDER-1 (CLOSED)
- Director approvals: building F1 with the dark default, 2026-12-25. Local commit, 2026-12-25. Push and pull request, merge and production deploy, and the redeploy without the cache, 2026-12-25. Closing after the live check, 2026-12-26.

## Weekly three questions

1. **What did we learn?** A global CSS rule can misspell Turkish; only looking at the real screen showed it.
2. **How does this improve Turkish Rug House?** Supplier and price comparisons read as tables, also on a phone.
3. **How does this become part of Hebun AI?** Every later answer format is added to one safe renderer.
