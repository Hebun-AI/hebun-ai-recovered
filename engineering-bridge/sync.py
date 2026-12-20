#!/usr/bin/env python3
"""Move commits between the Mac and ASUS. Standard library only.

  Mac:   sync.py send    the checked branch as a bundle -> /var/lib/hebun-transfer/in, through the asus account
         sync.py fetch   branches asus/* of the ASUS repository -> refs/asus/*, read-only through the Git door
         sync.py door    proves that the door opens for nothing else
  ASUS:  sync.py take    the bundle -> refs/mac/heads/*

Nothing is merged, pushed or checked out, so no work tree changes. A rewritten branch is refused: forward only.
"""
import contextlib, fcntl, os, subprocess, sys, tempfile

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
BOX = os.environ.get("BRIDGE_BOX", "/var/lib/hebun-transfer/in")
REPO, HOST = "/home/claude-hebun/hebun-ai", "asus-ai"
PLAIN = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=10"]
DOOR = [*PLAIN, "-i", os.path.expanduser("~/.ssh/hebun_git"), "-o", "IdentitiesOnly=yes", "-o", "ControlPath=none"]


def git(*a, env=None):
    r = subprocess.run(["git", "-c", "core.hooksPath=/dev/null", *a], capture_output=True, text=True, env={**os.environ, **(env or {})})
    if r.returncode:
        sys.exit(f"refused: git {a[-2] if a[0] == '-c' else a[0]}: {r.stderr.strip()[-400:]}")
    return r.stdout.strip()


def refs(prefix):
    return dict(x.split(" ")[::-1] for x in git("for-each-ref", "--format=%(objectname) %(refname)", prefix).splitlines())


def bring(source, spec, prefix, env=None):
    before = refs(prefix)
    git("-c", "transfer.fsckObjects=true", "fetch", "-q", "--no-tags", "--no-recurse-submodules", "--no-write-fetch-head", "--atomic", source, spec, env=env)
    new = {r: o for r, o in refs(prefix).items() if before.get(r) != o}
    print("\n".join(f"{o[:8]} {r}" for r, o in sorted(new.items())) or "nothing new")
    return before, new


def pack():
    sys.path.insert(0, os.path.join(HERE, "asus"))
    import pack as p
    return p


def known_approvals():
    """Every approval that travels must be one a person gave on this Mac."""
    files = git("ls-files", "engineering-bridge/approvals").splitlines()
    if not files:
        return
    sys.path.insert(0, HERE)
    import bridge, json
    keys = ("task", "digest", "at", "items", "machine", "hash")
    log = [{k: e.get(k) for k in keys} for e in bridge.events() if e["event"] == "approved"]
    for f in files:
        with open(f, encoding="utf-8") as g:
            a = json.load(g)
            if not isinstance(a, dict) or a not in log or os.path.basename(f) != f"{a['task']}.json":  # every field, not only the hash
                sys.exit(f"refused: {f} is not in the log of this Mac")


def send():
    if git("rev-parse", "--abbrev-ref", "HEAD").startswith("asus/"):
        sys.exit("refused: asus/ branches belong to ASUS")
    head = git("rev-parse", "HEAD")
    if subprocess.run([*PLAIN, HOST, f"cat {BOX}/mac.head"], capture_output=True, text=True).stdout.strip() == head:
        return print(f"already sent {head[:8]}")
    known_approvals()
    with tempfile.TemporaryDirectory() as d:
        pack().main(d)
        with open(os.path.join(d, "hebun.bundle"), "rb") as f:
            subprocess.run([*PLAIN, HOST, f"set -e; umask 027; cat > {BOX}/.part; mv {BOX}/.part {BOX}/mac.bundle; echo {head} > {BOX}/mac.head"], stdin=f, check=True)
    print("sent; on ASUS: python3 engineering-bridge/sync.py take")


def take():
    git("bundle", "verify", "-q", f"{BOX}/mac.bundle")
    bring(f"{BOX}/mac.bundle", "refs/heads/*:refs/mac/heads/*", "refs/mac/")


def fetch():
    before, new = bring(f"claude-hebun@{HOST}:{REPO}", "refs/heads/asus/*:refs/asus/*", "refs/asus/", {"GIT_SSH_COMMAND": " ".join(DOOR)})
    for ref, oid in new.items():
        found, _ = pack().secrets(ref, "--not", "HEAD")
        if found:
            git("update-ref", *([ref, before[ref]] if ref in before else ["-d", ref]))
            sys.exit(f"refused: {ref} at {oid[:8]} looks like it holds a secret in {sorted(found)[:5]}")


def door():
    to, bad = f"claude-hebun@{HOST}", 0
    for what, args in {"shell": [to], "command": [to, "id"], "other repository": [to, "git-upload-pack '/home/claude-pp/python-projects'"],
                       "push": [to, f"git-receive-pack '{REPO}'"], "added command": [to, f"git-upload-pack '{REPO}'; id"], "terminal": ["-tt", to],
                       "file transfer": ["-s", to, "sftp"], "port forwarding": ["-W", "127.0.0.1:5432", to],
                       "remote forwarding": ["-o", "ExitOnForwardFailure=yes", "-N", "-R", "0:127.0.0.1:1", to]}.items():
        try:
            r = subprocess.run([*DOOR, *args], capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=20)
        except subprocess.TimeoutExpired:
            r = None
        shut = r is not None and r.returncode != 0 and not r.stdout and "Permission denied (" not in r.stderr and "timed out" not in r.stderr
        bad += not shut
        print("PASS shut:" if shut else "FAIL open or not reached:", what)
    sys.exit(bool(bad))


@contextlib.contextmanager
def alone():
    with open(os.path.join(os.path.abspath(git("rev-parse", "--git-common-dir")), "bridge-sync.lock"), "w") as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            sys.exit("refused: another transfer is running")
        yield


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("send", "fetch", "take", "door"):
        sys.exit(__doc__)
    os.chdir(git("rev-parse", "--show-toplevel"))
    with alone():
        globals()[sys.argv[1]]()
