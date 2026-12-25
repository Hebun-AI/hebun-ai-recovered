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

## Closure Contract (v1)

- Phase: EXPERIENCE-2-F1
- Owner: `apps/dashboard/src/components/layout/heby/heby-markdown.tsx` with `apps/dashboard/src/app/globals.css`
- Reached state: VERIFIED
- Implementation commit: THIS COMMIT
- Verification level: V2 — one presentation seam shared by the full workspace and the quick panel, plus the default theme of the customer workspace
- Verification evidence: the 83 test files that touch this area pass: 76 suites, five of them over a disposable PostgreSQL cluster, and 7 bite-proof files in a separate copy. tsc, eslint on the changed files and the production build are clean. Both themes were looked at on 1440 and 390 px with no page overflow, and six other workspace pages were opened in Dark: no text under 3:1. A separate review found no P0 or P1; its P2 and P3 findings are fixed and pinned by tests. Not run locally: the full suite; its label starts it on the pull request
- Test environment: local macOS, Node 24, throwaway PostgreSQL 18 cluster with locale C, Chrome at 1440 and 390 px; no model call and no production access
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not deployed
- Deferred risks: HEBY-TABLE-RENDER-1 (CLOSED)
- Director approvals: building F1 with the dark default, 2026-12-25. Local commit, 2026-12-25. Push, merge and production deploy are NOT approved.

## Weekly three questions

1. **What did we learn?** A global CSS rule can misspell Turkish; only looking at the real screen showed it.
2. **How does this improve Turkish Rug House?** Supplier and price comparisons read as tables, also on a phone.
3. **How does this become part of Hebun AI?** Every later answer format is added to one safe renderer.
