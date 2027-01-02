# EXPERIENCE-2-T1B: the new shell, behind a switch that stays off

Base: `15a24640` (production). Branch: `feat/experience-2-t1b`, local, not released. No schema, no permission and no
server behaviour changes.

## What changed

- `HEBUN_SHELL_EXPERIENCE=hebun-2` opens the new frame: sidebar, bottom bar on phones, light and dark colours, Geist, and
  Turkish or English shell words from a cookie. Any other value, and none, renders the released shells with the same markup.
- Buttons, fields, tabs, badges, empty states and cards take the designed look inside the new shell only. There is no second
  copy of a component.
- The account button names the organization. Shared controls are at least 44 px high on phones.
- A menu row exists only for a screen that exists. Live Map and Security have no row in the design; their addresses work.

**One departure from the design, approved by the Director on 2027-01-02:** the border of a field is slightly darker than
drawn, so that it keeps the 3:1 contrast a control's edge needs to be seen.

## Limits

- T1B-SIGNED-IN-1: nobody has seen the new shell signed in with real records. It is checked before the switch is opened.
- The language lives in a cookie of the browser. Keeping it with the account needs a schema change and comes with Settings.
- Words and boxes inside the pages are still the released ones. They change with each screen, in T2b to T4.

## Closure Contract (v1)

- Phase: EXPERIENCE-2-T1B
- Owner: `apps/dashboard/src/components/layout/hebun-2-shell.tsx`
- Reached state: VERIFIED
- Implementation commit: ee60232f, e36e81f2
- Verification level: V2 — a shared seam: every signed-in page renders inside the shell; no permission, schema or execution path changes. The full suite was run as well, before a release
- Verification evidence: full suite on e36e81f2, each source-changing suite in a clone of its own: 1,220 of 1,222 files passed. One mutation suite outside this change stopped at a 150 ms timing check while the machine was loaded, and all its 38 proofs passed on a quiet one; one suite needs a database on a fixed port, is excluded in CI, and passed against an empty migrated one. Production build 0. With the switch off, the output of the released shells is identical on 40 pages
- Test environment: local macOS, Node 24, a throwaway PostgreSQL 18 cluster; no provider call and no production access
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — not released
- Deferred risks: T1B-SIGNED-IN-1 (DEFERRED)
- Director approvals: 2027-01-02, development on a separate branch; 2027-01-02, the darker field border; no release approval

## Weekly three questions

1. **What did we learn?** A design value is a proposal until its contrast is measured: one border was drawn lighter than an eye can rely on.
2. **How does this improve Turkish Rug House?** Nothing yet; the switch is off. When it opens, its people work in Turkish or English and on a phone.
3. **How does this become part of Hebun AI?** One shell carries the new look, so each screen can move to it alone.
