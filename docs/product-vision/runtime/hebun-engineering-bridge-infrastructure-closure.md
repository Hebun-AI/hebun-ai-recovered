# ENGINEERING-BRIDGE-INFRASTRUCTURE-1 — isolated ASUS workspace, task contract and transfer

Claude Code works on the Hebun repository on ASUS while the Mac is off, inside fixed limits. Nothing under
`apps/dashboard` changes, nothing is pushed, merged or deployed.

## What exists

- **Task contract.** `engineering-bridge/TASK-CONTRACT.md`, enforced by `bridge.py`: owner and reviewer, allowed paths and
  commands, time and memory limits, one task per branch, cancel, human approval, chained audit log.
- **Workspace.** Account `claude-hebun` and service `claude-rc-hebun` on ASUS, set up by `asus/asus.sh`. 4 GB, Anthropic
  addresses only, no DNS, no local services, no other homes, no GitHub access.
- **Transfer.** `sync.py`: Mac to ASUS as a scanned bundle through a one-way folder; ASUS to Mac through a Git door that reads
  one repository. `asus/update.sh` tries a new version before `asus/base` moves forward, and goes back on failure.

## What is proven

Evidence files are in `engineering-bridge/measurements/`.

- Isolation, limits, restart after a kill, stop and full removal, on the real machine, first with a made-up repository.
- A phone task ran with the Mac off: commit `d5af8dc9`, read and checked on the Mac afterwards.
- The door refuses nine other uses; start files, Git settings and user units of the account did not run.
- The tools arrived on ASUS at `8f31c3dd`. Checked again on 2026-12-20 apart from the session that did it: the installed
  unit and door equal the files of that commit; in a separate clone on ASUS a failure on purpose was rolled back and then
  22 + 9 tests passed; `asus/base` was read from the Mac.

## What is not claimed

- A task started by Heby or from Hebun. No such connection exists.
- Codex on ASUS. It runs on the Mac only, as reviewer.
- A start after a reboot of ASUS, `tsc` or `eslint` there, or a long network outage.
- Identity of an agent or of the person who approves: names are declared, the approval is a hurdle and a record.
- Ponytail on ASUS. It is not installed there (stated by the Director); sessions there follow the repository rules only.

## Open risks

- **EB-SEC-1** — `claude-pp` (Python Projects) uses the older door: an SSH transfer starts `/bin/bash` and the user manager
  of the account, which can run code of the account outside the limits of its service. Not exploited, not changed here.
- **EB-REBOOT-1** — the service is enabled but a reboot of ASUS was never tried.
- **EB-LINUX-MEMORY-1** — `tsc` and `eslint` were measured on the Mac only (1678 and 1308 MB).
- **EB-PUBLIC-REPO-1** — the GitHub repository is public; whether that is intended is a Director decision.

## Closure Contract (v1)

- Phase: ENGINEERING-BRIDGE-INFRASTRUCTURE-1
- Owner: `engineering-bridge/TASK-CONTRACT.md`
- Reached state: VERIFIED
- Implementation commit: 514487ee, aa40914e, a38bb0d3, ed28b031, 8f31c3dd
- Verification level: V3 — authority, isolation and recovery boundaries. The full suite was not run: no file under `apps/dashboard` changes, and the base `69b8f98d` is released.
- Verification evidence: `test_bridge.py` 22 and `test_sync.py` 9 pass on the Mac and on ASUS; mutations of the limits, approvals, transfer and door bit; on-machine checks in `engineering-bridge/measurements/`
- Test environment: the Mac, and ASUS (Ubuntu, systemd 259) in the real service, in a throwaway clone and in a throwaway sandbox
- Deployment evidence: N/A — not deployed
- Production acceptance evidence: N/A — no production system is touched
- Deferred risks: EB-SEC-1 (DEFERRED); EB-REBOOT-1 (DEFERRED); EB-LINUX-MEMORY-1 (DEFERRED); EB-PUBLIC-REPO-1 (DEFERRED)
- Director approvals: 2026-12-20, in chat: set-up of the isolated workspace, Claude sign-in by the Director, Git door, transfer of `8f31c3dd`, closing of this stage. No push, merge or deploy was approved.
