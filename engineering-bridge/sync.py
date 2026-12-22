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


def guard(*revs):
    """The check of the pre-push hook of this Mac, on other commits: True when clean, False with findings. Cannot check = stop."""
    tool = os.path.expanduser("~/Developer/.hebun-tools/public-guard/outgoing.mjs")
    node = shutil.which("node") or next(iter(sorted(glob.glob(os.path.expanduser("~/.nvm/versions/node/*/bin/node")), reverse=True)), None)
    if not node or not os.path.isfile(tool):
        sys.exit("refused: the content guard of this Mac is not available")
    r = subprocess.run([node, tool, *revs], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    print(r.stderr.strip(), file=sys.stderr)  # names of files and rules, never a value
    if r.returncode not in (0, 1):
        sys.exit("refused: the content guard could not check")
    return r.returncode == 0


def send():
    if git("rev-parse", "--abbrev-ref", "HEAD").startswith("asus/"):
        sys.exit("refused: asus/ branches belong to ASUS")
    head = git("rev-parse", "HEAD")
    if subprocess.run([*PLAIN, HOST, f"cat {BOX}/mac.head"], capture_output=True, text=True).stdout.strip() == head:
        return print(f"already sent {head[:8]}")
    if not guard(head, "--not", "refs/remotes/origin/main"):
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
    clean(*bring(f"claude-hebun@{HOST}:{REPO}", "refs/heads/asus/*:refs/asus/*", "refs/asus/", {"GIT_SSH_COMMAND": " ".join(DOOR)}))


def result():
    """The agent can neither write nor read that folder, so `bridge.py adopt` looks only at refs/gate/*."""
    names = subprocess.run([*PLAIN, HOST, f"ls {OUT}"], capture_output=True, text=True, check=True).stdout.split()
    for name in filter(re.compile(r"EB-\d{3}\.bundle").fullmatch, names):
        with tempfile.NamedTemporaryFile() as f:
            subprocess.run([*PLAIN, HOST, f"cat {OUT}/{name}"], stdout=f, check=True)
            clean(*bring(f.name, "refs/heads/asus/*:refs/gate/*", "refs/gate/"))


def clean(before, new):
    """Every new ref is judged before anything ends: one left behind would be "nothing new" the next time."""
    def back(some):
        git("update-ref", "--stdin", text="".join(f"update {r} {before[r]} {new[r]}\n" if r in before else f"delete {r} {new[r]}\n" for r in some))
    bad = {}
    try:
        for ref, oid in new.items():
            found, _ = pack().secrets(oid, "--not", "HEAD")
            if found:
                bad[ref] = f"looks like it holds a secret in {sorted(found)[:5]}"
            elif not guard(oid, "--not", "HEAD"):
                bad[ref] = "holds content that must not be kept here"
    except BaseException:
        back(new)
        raise
    if bad:
        back(bad)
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
