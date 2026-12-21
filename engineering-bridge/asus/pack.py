#!/usr/bin/env python3
"""Mac side: check that the source is current, scan its whole history for secrets, write one bundle.

Usage: pack.py OUTPUT_DIR. Sends nothing. Only committed files travel; .env files and databases are not in Git.
"""
import os, re, subprocess, sys, threading, hashlib

SECRET = re.compile(rb"sk-ant-(?:api|oat|sid|admin)[\w-]{20,}|[sr]k_live_\w{16,}|whsec_[A-Za-z0-9+/=]{24,}|gh[pousr]_[A-Za-z0-9]{30,}"
                    rb"|github_pat_\w{40,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|GOCSPX-[\w-]{20,}|xox[abprs]-[\w-]{20,}|sk-proj-[\w-]{30,}|EAA[A-Za-z0-9]{80,}"
                    rb"|-----BEGIN [A-Z ]*PRIVATE KEY-----[^\"'`]{40}|postgres(?:ql)?://[^\s:'\"`$<{]+:[^\s@'\"`$<{]{6,}@[\w.-]+\.[a-z]{2,}")
# Made-up values in tests, looked at on 2026-12-20. A match in any other file stops the pack.
FIXTURES = {f"apps/dashboard/tests/{f}.ts" for f in ("operational-observability-v1/scan-warning", "prodmig-flow/backup-tls",
                                                     "prodmig-flow/canonical-prefix-postgres", "tenant-arm-1/production-pin")}


def git(*a):
    return subprocess.run(["git", *a], check=True, capture_output=True, text=True).stdout.strip()


def secrets(*rev):
    paths = dict(x.split(" ", 1) for x in git("rev-list", "--objects", *rev).splitlines() if " " in x)
    if not paths:
        return set(), 0
    p = subprocess.Popen(["git", "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    threading.Thread(target=lambda: (p.stdin.write("\n".join(paths).encode() + b"\n"), p.stdin.close())).start()
    found, n = set(), 0
    while head := p.stdout.readline():
        oid, kind, size = head.split()
        data = p.stdout.read(int(size) + 1)
        if kind == b"blob":
            n += 1
            if SECRET.search(data) and paths[oid.decode()] not in FIXTURES:
                found.add(paths[oid.decode()])
    return found, n


def main(out):
    os.chdir(git("rev-parse", "--show-toplevel"))
    branch, head = git("rev-parse", "--abbrev-ref", "HEAD"), git("rev-parse", "HEAD")
    main_now = git("ls-remote", "origin", "refs/heads/main").split("\t")[0]
    if not re.fullmatch(r"[0-9a-f]{40}", main_now) or subprocess.run(["git", "merge-base", "--is-ancestor", main_now, head], capture_output=True).returncode:
        sys.exit(f"STOP: origin/main is {main_now[:8] or 'unknown'} and is not in this branch")
    dirty = [x for x in git("status", "--porcelain").splitlines() if x != "?? AGENTS.md"]
    if branch in ("main", "HEAD") or dirty:
        sys.exit(f"STOP: on {branch}, uncommitted: {dirty[:5]}")
    if bad := [f for f in git("ls-files").splitlines() if re.search(r"(^|/)\.env|\.(pem|key|p12|pfx|dump)$", f)]:
        sys.exit(f"STOP: tracked sensitive file names: {bad[:5]}")
    found, n = secrets(head)
    if found:
        sys.exit(f"STOP: looks like a secret in the history of: {sorted(found)[:10]}")
    bundle = os.path.join(out, "hebun.bundle")
    subprocess.run(["git", "bundle", "create", "-q", bundle, branch], check=True)
    with open(bundle, "rb") as f:
        digest = hashlib.sha256(f.read()).hexdigest()
    print(f"origin/main {main_now[:8]} is included; {n} files of history scanned, no secret found")
    print(f"BUNDLE {digest}\nBRANCH {branch}\nHEAD   {head}")


if __name__ == "__main__":
    sys.exit(__doc__) if len(sys.argv) != 2 else main(os.path.abspath(sys.argv[1]))
