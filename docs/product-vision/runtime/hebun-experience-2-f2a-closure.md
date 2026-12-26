# Experience 2.0 F2A — the Heby chat layout, on a desktop and on a phone

The first half of F2 in `docs/superpowers/plans/2026-12-25-experience-2-heby-chat.md`. F2B is a separate decision.

## What changed

- `/heby` has three regions: conversations and links on the left, the conversation and the message box in the middle,
  the decisions that wait for a person on the right. Each side can be closed. On narrow screens each opens as the
  shared native dialog, so Escape, the focus trap and the return of focus are the browser's own.
- The orb and its moving layers are gone. A small mark and words say what Heby is doing. Colours are those of F1.
- One number for "decisions waiting", from `readAwaitingDecisionAggregate`, on the menu, home, chat and Decisions.
  It is read again after an organization switch and after a request is filed from the chat. Unknown is never shown as 0.
- The conversation list has one owner for both places, keeps the pages a person opened, and marks the current one.

Authority, tenant resolution, approvals, the request to the model, the schema and the dependencies are unchanged.
The layout reads one more count per page load, filtered by organization and status, beside the reads it already made.

## Existing tests that changed, and why

- `g7-flow/canvas-and-firewall.ts`, `g7-focus-mode/focused-heby-composition.ts`, `hw2-flow/presence-and-truth.ts`,
  `hw3-flow/dual-surface-render.ts`, `voice-v1/voice-surfaces.ts`: they pinned the size, place and motion of the orb and
  the resting message box. They now pin that this decoration does not return. State words, zero audio outside listening
  and reduced motion are still checked.
- `g7-flow/canvas-and-firewall.ts`, `h1c-flow/render.ts`, `hw1-flow/workspace-render.ts`: example prompts were removed
  earlier by direction; the prototype approved on 2026-12-25 shows them, so the tests expect them again.
- `heby-conversation-continuity-1/selection-and-wiring.ts`, `heby-request-lifecycle/wording-and-firewall.ts`,
  `hebycap1-flow/capability-firewall.ts`, `p3-customer-dashboard/home.ts`: the same rule at the code's new place.
- `enterprise-operations-1/workflow-handoffs.ts` and one line of `heby-conversation-continuity-1/selection-and-wiring.ts`:
  the same guarantees (an interrupted request is caught; only the full chat honours a link) in the code's new wording.
- `heby-org-action-planning/plan-choice-surface.ts`, `heby-report-context-1/rules-and-wiring.ts`: only the test harness
  learned a new hook.
- `experience-2-heby/palette.ts`: focus rules that set a width are exempt from the dark-only rule, and may set no colour.

No assertion about truth, organization isolation, authority or provider access was removed.

## Limits

- Screens were checked with invented conversations in a local app without sign-in, not on a phone and not with a screen reader.
- Widening the window while a side dialog is open leaves the dialog open; Escape or Close ends it.
- Below 1344 px the way back is an arrow without words; with the menu open, below 1600 px, "Your requests" is an icon too. The name stays for screen readers and as a tooltip.
- The list and the count are two reads made together; a request filed between them can differ until the next read.
- A message in a listed conversation moves it to the top only after Refresh or a new visit.
- The menu's own badge follows the workspace's blue, not Heby's gold.

## Closure Contract (v1)

- Phase: EXPERIENCE-2-F2A
- Owner: `apps/dashboard/src/components/layout/heby/heby-workspace.tsx` with `apps/dashboard/src/components/layout/pending-decisions.tsx`
- Reached state: VERIFIED
- Implementation commit: THIS COMMIT
- Verification level: V2 — a presentation seam shared by the chat, the quick panel, the menu and three pages; no authority, schema, provider or execution boundary changes
- Verification evidence: the 117 test files that touch this area pass: 108 in the working tree, with the database ones over a disposable PostgreSQL cluster, and 9 bite-proof files one at a time in a separate copy. tsc, eslint on the changed folders and the production build are clean. In the browser: 360, 390, 768, 1280 and 1440 px, both themes, no page overflow, no text under 4.5:1 in the chat, 44 px targets on phones, both panels opened by keyboard, closed by Escape with focus back on the button. An independent review found one P1, three P2 and four P3; a second one, of the fixes, found two P2 and further P3; a third, limited to the P1 and P2 fixes, confirmed them and found one more P2 (the opened link was applied again in another context), whose fix it confirmed. The switch, the refresh and the restore were seen working in the browser. At 0.4 opacity before, the empty screen's message box is now fully opaque with the pointer away, over it and gone again. Not run locally: the full suite; its label starts it on the pull request
- Test environment: local macOS, Node 24, throwaway PostgreSQL 18 cluster with locale C, the desktop app's browser pane; no model call and no production access
- Deployment evidence: N/A
- Production acceptance evidence: N/A
- Deferred risks: NONE
- Director approvals: building F2A on a local branch, 2026-12-26. Commit, push, merge and deploy are separate gates.

## Weekly three questions

1. **What did we learn?** A number held in the browser needs a signal that it was read again; an equal number is not that signal.
2. **How does this improve Turkish Rug House?** The question, the answer and the decision it leads to are on one screen, also on a phone.
3. **How does this become part of Hebun AI?** Later phases fill these three regions instead of designing new ones.
