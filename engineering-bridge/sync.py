#!/usr/bin/env python3
"""Move commits between the Mac and ASUS. Standard library only.

  Mac:   sync.py send    the checked branch as a bundle -> /var/lib/hebun-transfer/in, through the asus account
         sync.py fetch   branches asus/* of the ASUS repository -> refs/asus/*, read-only through the Git door
         sync.py result  what the gate gave out for finished tasks -> refs/gate/*, through the asus account
         sync.py door    proves that the door opens for nothing else
  ASUS:  sync.py take    the bundle -> refs/mac/heads/*

Nothing is merged, pushed or checked out, so no work tree changes. A rewritten branch is refused: forward only.
"""
import contextlib, fcntl, glob, os, re, shutil, subprocess, sys, tempfile

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
BOX = os.environ.get("BRIDGE_BOX", "/var/lib/hebun-transfer/in")
OUT = os.environ.get("BRIDGE_OUT", "/var/lib/hebun-gate/out")
REPO, HOST = "/home/claude-hebun/hebun-ai", "asus-ai"
PLAIN = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=10"]
DOOR = [*PLAIN, "-i", os.path.expanduser("~/.ssh/hebun_git"), "-o", "IdentitiesOnly=yes", "-o", "ControlPath=none"]


def git(*a, env=None, text=None):
    r = subprocess.run(["git", "-c", "core.hooksPath=/dev/null", *a], capture_output=True, text=True, input=text, env={**os.environ, **(env or {})})
    if r.returncode:
        sys.exit(f"refused: git {a[-2] if a[0] == '-c' else a[0]}: {r.stderr.strip()[-400:]}")
    return r.stdout.strip()


def refs(prefix):
    return dict(x.split(" ")[::-1] for x in git("for-each-ref", "--format=%(objectname) %(refname)", prefix).splitlines())


def bring(source, spec, prefix):
    before = refs(prefix)
    git("-c", "transfer.fsckObjects=true", "fetch", "-q", "--no-tags", "--no-recurse-submodules", "--no-write-fetch-head", "--atomic", source, spec)
    new = {r: o for r, o in refs(prefix).items() if before.get(r) != o}
    print("\n".join(f"{o[:8]} {r}" for r, o in sorted(new.items())) or "nothing new")


def pack():
    sys.path.insert(0, os.path.join(HERE, "asus"))
    import pack as p
    return p


def guard(*revs, name):
    """The check of the pre-push hook of this Mac, on other commits: True when clean, False with findings. Cannot check = stop."""
    tool = os.path.expanduser("~/Developer/.hebun-tools/public-guard/outgoing.mjs")
    node = shutil.which("node") or next(iter(sorted(glob.glob(os.path.expanduser("~/.nvm/versions/node/*/bin/node")), reverse=True)), None)
    if not node or not os.path.isfile(tool):
        sys.exit("refused: the content guard of this Mac is not available")
    r = subprocess.run([node, tool, f"--name={name}", *revs], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    print(r.stderr.strip(), file=sys.stderr)  # names of files and rules, never a value
    if r.returncode == 1:
        return False
    if r.returncode or not re.search(r"^outgoing: \d+ new commit\(s\) clean$", r.stderr, re.M):  # silence is not a clean result
        sys.exit("refused: the content guard could not check")
    return True


def send():
    if git("rev-parse", "--abbrev-ref", "HEAD").startswith("asus/"):
        sys.exit("refused: asus/ branches belong to ASUS")
    head = git("rev-parse", "HEAD")
    if subprocess.run([*PLAIN, HOST, f"cat {BOX}/mac.head"], capture_output=True, text=True).stdout.strip() == head:
        return print(f"already sent {head[:8]}")
    if not guard(head, "--not", "refs/remotes/origin/main", name=git("rev-parse", "--abbrev-ref", "HEAD")):
        sys.exit("refused: nothing was sent; the commits named above hold content that must not leave this Mac")
    with tempfile.TemporaryDirectory() as d:
        pack().main(d)
        if git("bundle", "list-heads", os.path.join(d, "hebun.bundle")).split()[0] != head:
            sys.exit("refused: the branch moved during the check")
        with open(os.path.join(d, "hebun.bundle"), "rb") as f:
            subprocess.run([*PLAIN, HOST, f"set -e; umask 027; cat > {BOX}/.part; mv {BOX}/.part {BOX}/mac.bundle; echo {head} > {BOX}/mac.head"], stdin=f, check=True)
    print("sent; on ASUS: python3 engineering-bridge/sync.py take")


def take():
    git("bundle", "verify", "-q", f"{BOX}/mac.bundle")
    bring(f"{BOX}/mac.bundle", "refs/heads/*:refs/mac/heads/*", "refs/mac/")


def fetch():
    receive(f"claude-hebun@{HOST}:{REPO}", "refs/asus/", {"GIT_SSH_COMMAND": " ".join(DOOR)})


def result():
    """The agent can neither write nor read that folder, so `bridge.py adopt` looks only at refs/gate/*."""
    names = subprocess.run([*PLAIN, HOST, f"ls {OUT}"], capture_output=True, text=True, check=True).stdout.split()
    for name in filter(re.compile(r"EB-\d{3}\.bundle").fullmatch, names):
        with tempfile.NamedTemporaryFile() as f:
            subprocess.run([*PLAIN, HOST, f"cat {OUT}/{name}"], stdout=f, check=True)
            receive(f.name, "refs/gate/")


def receive(source, prefix, env=None):
    """Branches asus/* of the source -> prefix. They wait in refs/incoming/ and get their name only once judged, so an interrupted run leaves nothing that looks known."""
    wait = "refs/incoming/"
    drop = lambda: git("update-ref", "--stdin", text="".join(f"delete {r}\n" for r in refs(wait)))
    drop()
    try:
        before = refs(prefix)
        git("-c", "transfer.fsckObjects=true", "fetch", "-q", "--no-tags", "--no-recurse-submodules", "--no-write-fetch-head", "--atomic", source, f"refs/heads/asus/*:{wait}*", env=env)
        new, bad = {prefix + r.removeprefix(wait): o for r, o in refs(wait).items()}, {}
        new = {r: o for r, o in new.items() if before.get(r) != o}
        for ref, oid in new.items():
            if ref in before and subprocess.run(["git", "merge-base", "--is-ancestor", before[ref], oid], capture_output=True).returncode:
                sys.exit(f"refused: {ref} was rewritten on the other side")
            found, _ = pack().secrets(oid, "--not", "HEAD")
            if found:
                bad[ref] = f"looks like it holds a secret in {sorted(found)[:5]}"
            elif not guard(oid, "--not", "HEAD", name=ref):
                bad[ref] = "holds content that must not be kept here"
        good = {r: o for r, o in new.items() if r not in bad}
        git("update-ref", "--stdin", text="".join(f"update {r} {o} {before[r]}\n" if r in before else f"create {r} {o}\n" for r, o in good.items()))
    finally:
        drop()
    print("\n".join(f"{o[:8]} {r}" for r, o in sorted(good.items())) or "nothing new")
    if bad:
        sys.exit("\n".join(f"refused: {ref} at {new[ref][:8]} {why}" for ref, why in bad.items()))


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
    if len(sys.argv) != 2 or sys.argv[1] not in ("send", "fetch", "result", "take", "door"):
        sys.exit(__doc__)
    os.chdir(git("rev-parse", "--show-toplevel"))
    with alone():
        globals()[sys.argv[1]]()
