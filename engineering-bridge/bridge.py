#!/usr/bin/env python3
"""Engineering Bridge task contract: enforces TASK-CONTRACT.md. Standard library only.

State and audit live in <git common dir>/engineering-bridge/, shared by every worktree of this clone.
The state of a task is derived from its audit events; there is no second copy of it.
"""
import argparse, contextlib, fcntl, hashlib, json, os, platform, re, shlex, signal, subprocess, sys, tempfile, time

KEYS = {"id", "owner", "reviewer", "branch", "base", "paths", "cwd", "commands", "minutes", "memory_mb", "needs_approval"}
MACHINES, OWNERS = {"mac", "asus"}, {"claude", "codex"}
REVIEWERS = OWNERS | {"claude-reviewer"}  # a separate Claude with a fresh context; it reviews and never owns a task
ROLE = re.compile(r"(mac|asus)/(claude|codex|claude-reviewer)")
# Commands that run without a human. Anything else must be repeated in needs_approval.
SAFE = ("git diff --check", "npx --no-install tsc --noEmit", "npx --no-install eslint ", "node --import tsx tests/",
        "python3 engineering-bridge/test_bridge.py")
# Never runnable here, approved or not: these have their own Director gates outside the Bridge.
NEVER = re.compile(r"\b(service|su|pkexec|push|merge|rebase|reset|deploy|vercel|sudo|ssh|scp|apt|apt-get|brew|systemctl|launchctl|docker|gh|psql|"
                   r"drizzle-kit|platform[:\w-]*|stripe|printenv)\b|\.env|migrat", re.I)
PROTECTED = (".github/", "CLAUDE.md", "AGENTS.md", "hebun-loop.md", "engineering-bridge/bridge.py",
             "engineering-bridge/TASK-CONTRACT.md", "apps/dashboard/src/db/")
SECRET = re.compile(r"sk-ant-|sk_live_|whsec_|gh[pousr]_\w{20}|AKIA[0-9A-Z]{16}|BEGIN [A-Z ]*PRIVATE KEY|postgres(ql)?://\S+:\S+@")
REF = re.compile(r"work-artifact/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}@[1-9]\d{0,8}")  # one exact revision in Hebun
HEADS = ("Hedef", "Kabul", "Kapsam dışı")
# The signed approval of a task on ASUS. The private key is the Director's alone; on ASUS the gate checks it, see runner/gate.py.
KEYGEN, NAMESPACE = "/usr/bin/ssh-keygen", "hebun-bridge-approval"
KEY = os.path.expanduser("~/.ssh/hebun_approval")       # Mac
APPROVAL_SECONDS, MAX_FAILS, MAX_LOG, MAX_REPORT = 24 * 3600, 3, 20 * 1024 * 1024, 200_000
OPEN = {"started", "review"}


class Refused(Exception):
    pass


def need(ok, why):
    if not ok:
        raise Refused(why)


def now():
    return time.time()


def git_env():
    return {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")}, "PATH": "/usr/bin:/bin", "GIT_NO_REPLACE_OBJECTS": "1"}


def git(*a):
    r = subprocess.run(["/usr/bin/git", "-c", "core.fsmonitor=false", "-c", "core.hooksPath=/dev/null", *a], capture_output=True, text=True, env=git_env())
    need(r.returncode == 0, f"git {a[0]} failed: {r.stderr.strip()[:200]}")
    return r.stdout.rstrip("\n")


def root():
    return git("rev-parse", "--show-toplevel")


def machine():
    return "mac" if platform.system() == "Darwin" else platform.node().split(".")[0]


def text_sha(s):
    return hashlib.sha256(s.strip().encode()).hexdigest()


def asks(t):
    """What a person must approve before the start. A draft from Hebun and a task on ASUS always, whatever they contain."""
    return [*t["needs_approval"], *(["task from a Heby draft"] if "source" in t else []), *(["task on ASUS"] if on_asus(t) else [])]


def on_asus(t):
    return t["owner"].startswith("asus/")


def slip(t):
    return f"engineering-bridge/approvals/{t['id']}.json"


def own(t):
    return [*t["paths"], t["file"], slip(t)]


def away(t):
    return t["owner"].split("/")[0] != machine()


def tip(t):
    """The commit under review: here HEAD, for a task done on ASUS what the gate there gave out."""
    return git("rev-parse", "--verify", f"refs/gate/{t['branch'].removeprefix('asus/')}" if away(t) else "HEAD")


# ── task file ──────────────────────────────────────────────────────────────
def within(path, allowed):
    return any(path == a or (a.endswith("/") and path.startswith(a)) for a in allowed)


def load(task_id):
    need(re.fullmatch(r"EB-\d{3}", task_id or ""), "task id must look like EB-001")
    rel = task_file(task_id)
    try:
        with open(os.path.join(root(), rel), encoding="utf-8") as f:
            return parse(task_id, f.read())
    except OSError:
        raise Refused(f"no task file {rel}")


def task_file(task_id):
    return f"engineering-bridge/tasks/{task_id}.md"


def parse(task_id, text):
    need(not SECRET.search(text), "the task file contains something that looks like a secret")
    m = re.match(r"---\n(.*?)\n---\n(.*)", text, re.S)
    need(m, "front matter missing")
    t = {}
    for line in m[1].splitlines():
        k, sep, v = line.partition(": ")
        need(sep and k in KEYS | {"source"} and k not in t, f"unknown, repeated or malformed field: {line[:60]}")
        try:
            t[k] = json.loads(v) if v[:1] in '["' or v.isdigit() else v.strip()
        except ValueError:
            raise Refused(f"field {k} is not valid JSON")
    need(set(t) - {"source"} == KEYS, f"missing fields: {sorted(KEYS - set(t))}")
    need(t["id"] == task_id, "id does not match the file name")
    for k, allowed in (("owner", OWNERS), ("reviewer", REVIEWERS)):
        mach, _, agent = str(t[k]).partition("/")
        need(mach in MACHINES and agent in allowed, f"{k} must be <mac|asus>/<{'|'.join(sorted(allowed))}>")
    need(t["owner"].split("/")[1] != t["reviewer"].split("/")[1], "the reviewer must be the other agent")
    # The tool installed on ASUS does not know this role; it goes once that tool is updated.
    need(not str(t["reviewer"]).endswith("/claude-reviewer") or (t["owner"].startswith("mac/") and t["reviewer"].startswith("mac/")), "claude-reviewer is for tasks of the Mac; ASUS needs mac/codex")
    need(re.fullmatch(r"[\w./-]+", str(t["branch"])) and t["branch"] != "main", "branch must be named and never main")
    need(re.fullmatch(r"[0-9a-f]{40}", str(t["base"])), "base must be a full commit id")
    need(type(t["minutes"]) is int and 1 <= t["minutes"] <= 240, "minutes must be 1..240")
    need(type(t["memory_mb"]) is int and 64 <= t["memory_mb"] <= 4096, "memory_mb must be 64..4096")
    for k in ("paths", "commands", "needs_approval"):
        need(isinstance(t[k], list) and all(isinstance(x, str) and x.strip() for x in t[k]), f"{k} must be a list of strings")
    need(t["paths"], "paths must not be empty")
    need("." not in t["paths"], "paths must not be the whole repository")
    for p in [*t["paths"], t["cwd"]]:
        need(isinstance(p, str) and not p.startswith(("/", "~")) and ".." not in p.split("/") and p not in ("", "./"), f"path not allowed: {p}")
    for c in t["commands"]:
        need(not NEVER.search(c), f"command never allowed in a task: {c}")
        need(not re.search(r"[;&|<>`$\n]|\.\.", c), f"shell syntax is not allowed: {c}")
        need(c in t["needs_approval"] or any(c == s.strip() or (s[-1] in " /" and c.startswith(s) and " -" not in c[len(s) - 1:]) for s in SAFE),
             f"command is not on the safe list, so it must also be in needs_approval: {c}")
    hit = [p for p in t["paths"] if any(within(p, [q]) or within(q, [p]) for q in PROTECTED)]
    need(not hit or "protected-paths" in t["needs_approval"], f"protected paths need the approval protected-paths: {hit}")
    if "source" in t:
        ref, _, want = str(t["source"]).partition(" sha256:")
        need(REF.fullmatch(ref), "source must name one work-artifact revision")
        need(text_sha(m[2].split("\n## Devir")[0]) == want, "the text is not the approved draft any more")
    parts = dict(re.findall(r"^## (.+?)\n(.*?)(?=^## |\Z)", m[2], re.S | re.M))
    for h in HEADS:
        need(parts.get(h, "").strip(), f"section is missing or empty: {h}")
    fixed = {**t, "text": [parts[h].strip() for h in HEADS]}
    sha = lambda o: hashlib.sha256(json.dumps(o, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    return {**t, "file": task_file(task_id), "digest": sha(fixed), "same": sha([" ".join(parts["Hedef"].split()).lower(), sorted(t["paths"])])}


# ── audit ──────────────────────────────────────────────────────────────────
def state_dir():
    d = os.path.join(os.path.abspath(git("rev-parse", "--git-common-dir")), "engineering-bridge")
    os.makedirs(os.path.join(d, "logs"), mode=0o700, exist_ok=True)
    return d


@contextlib.contextmanager
def lock(name, wait=True):
    with open(os.path.join(state_dir(), name), "a") as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | (0 if wait else fcntl.LOCK_NB))
        except BlockingIOError:
            raise Refused("another task command is running; one at a time")
        yield


def link(e):
    return hashlib.sha256(json.dumps({k: v for k, v in e.items() if k != "hash"}, sort_keys=True).encode()).hexdigest()


def events():
    out, prev = [], ""
    try:
        with open(os.path.join(state_dir(), "audit.jsonl"), encoding="utf-8") as f:
            lines = f.read().splitlines()
    except FileNotFoundError:
        return out
    for n, line in enumerate(lines, 1):
        try:
            e = json.loads(line)
            ok = e["prev"] == prev and e["hash"] == link(e)
        except (ValueError, KeyError, TypeError):
            ok = False
        need(ok, f"audit log is broken at line {n}; stop and tell the Director")
        out.append(e)
        prev = e["hash"]
    return out


def record(event, t, who, **more):
    """Call with the audit lock held."""
    ev = events()
    e = {"at": round(now(), 3), "event": event, "task": t["id"], "digest": t["digest"], "same": t["same"], "by": who,
         "machine": machine(), "branch": t["branch"], "prev": ev[-1]["hash"] if ev else "", **more}
    e["hash"] = link(e)
    path = os.path.join(state_dir(), "audit.jsonl")
    with open(path + ".new", "w", encoding="utf-8") as f:  # whole or not at all, also on a full disk or a power cut
        f.writelines(json.dumps(x, sort_keys=True) + "\n" for x in [*ev, e])
        f.flush()
        os.fsync(f.fileno())
    os.replace(path + ".new", path)
    fd = os.open(os.path.dirname(path), os.O_RDONLY)
    os.fsync(fd)
    os.close(fd)


def status(task_id, ev):
    """(state, start event). A started task whose time is over is blocked, even after a crash."""
    s, start = "ready", None
    for e in ev:
        if e["task"] == task_id and e["event"] in ("started", "review", "done", "blocked", "cancelled"):
            if s not in ("done", "blocked", "cancelled"):  # the first final state stands
                s = e["event"]
                start = e if s == "started" else start
    if s == "started" and now() >= start["deadline"]:
        s = "blocked"
    return s, start


def passed(ev, c):
    """The last attempt at the command came to a good end. One that was cut off counts as the last, and it has no end."""
    tries = [e for e in ev if e["event"] in ("run", "ran") and e["command"] == c]
    return bool(tries) and tries[-1]["event"] == "ran" and tries[-1]["code"] == 0 and not tries[-1]["stopped"]


def active(t, who, ev):
    s, start = status(t["id"], ev)
    need(s == "started", f"task is {s}, not started")
    need(start["by"] == who, f"task belongs to {start['by']}")
    need(machine() == who.split("/")[0], f"this machine is {machine()}")
    need(start["digest"] == t["digest"], "the contract changed after the start; cancel and open a new task")
    need(git("rev-parse", "--abbrev-ref", "HEAD") == t["branch"], f"wrong branch, expected {t['branch']}")
    return start


def scope(t):
    git("merge-base", "--is-ancestor", t["base"], "HEAD")
    files = set(filter(None, git("diff", "--no-renames", "--name-only", "-z", t["base"]).split("\0")))
    new = set(filter(None, git("ls-files", "--others", "--exclude-standard", "-z", "--full-name", ":/").split("\0")))
    # The local AGENTS.md symlink may lie there untracked; tracked or staged it is out of scope like any file.
    if os.path.islink(os.path.join(root(), "AGENTS.md")):
        new.discard("AGENTS.md")
    bad = sorted(f for f in files | new if not within(f, own(t)))
    need(not bad, f"changed outside the allowed paths: {bad[:10]}")


# ── signed approval ────────────────────────────────────────────────────────
def ready_to_sign(t):
    """The commit a signature would name. It is shown to the Director before, and signed as shown."""
    need(machine() == "mac" and on_asus(t), "only the Mac signs, only for ASUS")
    scope(t)
    commit = git("rev-parse", "HEAD")
    with open(os.path.join(root(), t["file"]), encoding="utf-8") as f:
        need(git("show", f"{commit}:{t['file']}") == f.read().rstrip("\n"), "commit the task file first, the signature names its commit")
    return commit


def sign(t, commit):
    """The Director's signature over task, contract, commit and time. Asks for Touch ID or the passphrase."""
    try:
        with open(KEY + ".pub", encoding="utf-8") as f:
            hardware = f.read().startswith("sk-")  # KEY is then only a pointer into the Secure Enclave
    except OSError:
        raise Refused(f"no approval key {KEY}; the Director makes it once, see TASK-CONTRACT.md")
    env = {"PATH": "/usr/bin:/bin", "HOME": os.environ["HOME"], "SSH_SK_PROVIDER": "/usr/lib/ssh-keychain.dylib"}  # no SSH agent: it would sign for anyone
    need(hardware or subprocess.run([KEYGEN, "-y", "-P", "", "-f", KEY], capture_output=True, env=env).returncode, "the approval key has no passphrase")
    at = int(now())
    text = json.dumps({"task": t["id"], "owner": t["owner"], "digest": t["digest"], "items": asks(t), "commit": commit, "issued": at,
                       "expires": at + APPROVAL_SECONDS}, ensure_ascii=False, sort_keys=True)
    r = subprocess.run([KEYGEN, "-Y", "sign", "-f", KEY, "-n", NAMESPACE], input=text.encode(), stdout=subprocess.PIPE, env=env)
    need(r.returncode == 0, "not signed")
    a = {"statement": text, "signature": r.stdout.decode()}
    with open(KEY + ".pub", "rb") as f:  # a cancelled Touch ID still exits 0, with an empty signature: only the check proves it
        verified(t, json.dumps(a), b"director " + f.read())
    return a


def verified(t, raw, approver):
    """The statement in `raw`, if the key `approver` signed it for exactly this task. Time and use are checked by the caller."""
    try:
        a = json.loads(raw)
        text, sig = a["statement"].encode(), a["signature"].encode()
    except (ValueError, KeyError, TypeError, AttributeError):
        raise Refused("signed human approval is missing")
    with tempfile.TemporaryDirectory() as d:
        for name, data in (("sig", sig), ("approver", approver)):
            with open(os.path.join(d, name), "wb") as f:
                f.write(data)
        r = subprocess.run([KEYGEN, "-Y", "verify", "-f", f"{d}/approver", "-I", "director", "-n", NAMESPACE, "-s", f"{d}/sig"],
                           input=text, capture_output=True, env={"PATH": "/usr/bin:/bin"})
    need(r.returncode == 0, "the approval is not signed by the Director")
    s = json.loads(text)
    need({k: s[k] for k in ("task", "owner", "digest", "items")} == {"task": t["id"], "owner": t["owner"], "digest": t["digest"], "items": asks(t)},
         "the approval is for another task or version")
    need(s["issued"] < s["expires"] <= s["issued"] + APPROVAL_SECONDS, "the approval is valid for too long")
    return s


def permit(t, ev):
    """The approval this task needs on the Mac. A task on ASUS is the business of the gate, not of this tool."""
    need(not on_asus(t), "a task on ASUS runs only through the gate: /usr/local/lib/hebun-runner/hebun-task EB-NNN start")
    need(not asks(t) or approved(t, ev), "human approval is missing, expired or for another version")


# ── commands ───────────────────────────────────────────────────────────────
def check(t, who):
    return f"valid {t['id']} digest {t['digest'][:12]}"


def approve(t, who):
    """Human only: needs a terminal. For the Mac a hurdle and a record; for ASUS the signature is the proof."""
    need(asks(t), "nothing to approve")
    commit = ready_to_sign(t) if on_asus(t) else None
    try:
        tty = open("/dev/tty", "r+b", buffering=0)
    except OSError:
        raise Refused("approval needs a person at a terminal")
    with tty:
        tty.write(f"{t['id']} {t['digest'][:12]}\nGorev: {t['owner']}, dal {t['branch']}, klasor {t['cwd']}, yollar {t['paths']}, komutlar {t['commands']}, {t['minutes']} dk, {t['memory_mb']} MB\nCommit: {commit or '-'}\nKaynak: {t.get('source', '-')}\nOnay istenen: {asks(t)}\nOnaylamak icin yaz: onay {t['id']}\n> ".encode())
        answer = tty.readline().decode(errors="replace").strip()
    need(answer == f"onay {t['id']}", "not approved")
    if on_asus(t):
        a = sign(t, commit)
        path = os.path.join(root(), slip(t))
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(json.dumps(a, ensure_ascii=False, sort_keys=True) + "\n")
    with lock("audit.lock"):
        record("approved", t, "human", items=asks(t))
    return "approved for 24 hours" + (f"; commit only {slip(t)}, then sync.py send" if on_asus(t) else "")


def approved(t, ev):
    return any(e["event"] == "approved" and e["digest"] == t["digest"] and e["machine"] == machine() and now() - e["at"] < APPROVAL_SECONDS for e in ev)


def start(t, who):
    need(who == t["owner"], f"only {t['owner']} may start this task")
    need(machine() == who.split("/")[0], f"this machine is {machine()}")
    with lock("audit.lock"):  # update.sh holds it while it changes the branch
        need(git("rev-parse", "--abbrev-ref", "HEAD") == t["branch"], f"wrong branch, expected {t['branch']}")
        scope(t)
        ev = events()
        s, _ = status(t["id"], ev)
        need(s == "ready", f"task id already used, it is {s}")
        for other in {e["task"] for e in ev} - {t["id"]}:
            o, _ = status(other, ev)
            last = [e for e in ev if e["task"] == other and e["event"] == "started"]
            if last:
                need(not (o in OPEN and last[-1]["branch"] == t["branch"]), f"{other} is {o} on this branch")
                need(not (o in OPEN | {"done"} and last[-1]["same"] == t["same"]), f"duplicate of {other}, which is {o}")
        permit(t, ev)
        record("started", t, who, deadline=round(now() + t["minutes"] * 60, 3), head=git("rev-parse", "HEAD"))
    return f"started, {t['minutes']} minutes"


def usage_mb(pgid):
    out = subprocess.run(["ps", "-axo", "pgid=,rss="], capture_output=True, text=True).stdout
    return sum(int(r) for g, r in (x.split() for x in out.splitlines() if len(x.split()) == 2) if int(g) == pgid) / 1024


def kill(p):
    for s in (signal.SIGTERM, signal.SIGKILL):
        with contextlib.suppress(ProcessLookupError, PermissionError):
            os.killpg(p.pid, s)
        with contextlib.suppress(subprocess.TimeoutExpired):
            p.wait(2)
    p.wait()


def run(t, who, n):
    """Run command number n of the contract under its time and memory limits."""
    need(1 <= n <= len(t["commands"]), f"command number must be 1..{len(t['commands'])}")
    cmd = t["commands"][n - 1]
    with lock("run.lock", wait=False):
        with lock("audit.lock"):
            ev = events()
            begun = active(t, who, ev)
            permit(t, ev)
            scope(t)
            record("run", t, who, command=cmd)
        log = os.path.join(state_dir(), "logs", f"{t['id']}-{int(now() * 1000)}.log")
        env = {k: os.environ[k] for k in ("PATH", "HOME", "LANG", "TMPDIR") if k in os.environ}
        t0, peak, why = time.monotonic(), 0.0, None
        with open(log, "wb") as f:
            os.chmod(log, 0o600)
            try:
                p = subprocess.Popen(shlex.split(cmd), cwd=os.path.join(root(), t["cwd"]), env=env, stdin=subprocess.DEVNULL,
                                     stdout=f, stderr=subprocess.STDOUT, start_new_session=True)
            except OSError as e:
                p, why = None, f"could not start: {e.strerror}"
            try:
                # ponytail: polling by process group; a child that opens its own session escapes it. On ASUS the
                # cgroup limits of the service are the hard ceiling.
                while p and p.poll() is None:
                    peak = max(peak, usage_mb(p.pid))
                    if now() >= begun["deadline"]:
                        why = "timeout"
                    elif peak > t["memory_mb"]:
                        why = "memory"
                    elif os.path.getsize(log) > MAX_LOG:
                        why = "output"
                    elif status(t["id"], events())[0] == "cancelled":
                        why = "cancelled"
                    if why:
                        break
                    time.sleep(0.2)
                if not why and os.path.getsize(log) > MAX_LOG:
                    why = "output"
            finally:
                if p:
                    kill(p)
        code = p.returncode if p else None
        with lock("audit.lock"):
            record("ran", t, who, command=cmd, code=code, stopped=why, seconds=round(time.monotonic() - t0, 1), peak_mb=round(peak), log=os.path.basename(log))
            ev = events()
            fails = sum(e["event"] == "ran" and e["task"] == t["id"] and e["command"] == cmd and (e["code"] != 0 or bool(e["stopped"])) for e in ev)
            if status(t["id"], ev)[0] != "cancelled" and (why in ("timeout", "memory", "output") or fails >= MAX_FAILS):
                record("blocked", t, who, reason=why or f"{MAX_FAILS} failures of one command")
    need(not why and code == 0, f"command failed: {why or f'exit {code}'}; log {log}")
    return f"ok in {time.monotonic() - t0:.1f} s, peak {peak:.0f} MB, log {log}"


def finish(t, who):
    with lock("run.lock", wait=False), lock("audit.lock"):
        ev = events()
        begun = active(t, who, ev)
        scope(t)
        need(not git("status", "--porcelain", "--", *(f":/{p}" for p in [*t["paths"], t["file"]])), "commit the work first")
        head = git("rev-parse", "HEAD")
        for c in t["commands"]:
            need(passed([e for e in ev if e["task"] == t["id"] and e["at"] >= begun["at"]], c), f"last run did not pass: {c}")
        record("review", t, who, head=head)
    return f"ready for review by {t['reviewer']} at {head[:12]}"


def adopt(t, who):
    """On the Mac: take a finished ASUS task into review. Its log is the word of the gate; signature, scope and contract are checked again here."""
    need(away(t) and machine() == "mac" and t["branch"].startswith("asus/"), "only for a task done on ASUS, on the Mac")
    head = tip(t)
    need(subprocess.run(["git", "merge-base", "--is-ancestor", t["base"], head], capture_output=True, env=git_env()).returncode == 0, "base is not in the branch")
    bad = [f for f in git("diff", "--no-renames", "--name-only", "-z", t["base"], head).split("\0") if f and not within(f, own(t))]
    need(not bad, f"changed outside the allowed paths: {bad[:10]}")
    mine = [json.loads(x) for x in git("show", f"refs/gate/evidence-{t['id']}:audit.jsonl").splitlines()]
    need(mine and all(e["task"] == t["id"] and e["digest"] == t["digest"] and e["hash"] == link(e) for e in mine), "the log from ASUS is broken or for another contract")
    need(mine[-1]["event"] == "review" and mine[-1]["head"] == head, "the log from ASUS does not end with a review of this commit")
    try:
        with open(KEY + ".pub", "rb") as f:
            approver = b"director " + f.read()
    except OSError:
        raise Refused(f"no approval key {KEY}.pub")
    a = verified(t, git("show", f"{head}:{slip(t)}"), approver)  # here ASUS cannot touch Git, key or tool
    need(a["commit"] in git("rev-list", f"{t['base']}..{head}").split() + [t["base"]], "the work does not begin at the signed commit")
    need(all(a["issued"] - 60 <= e["at"] < a["expires"] + 60 for e in mine if e["event"] in ("started", "run")), "the log shows work outside the validity of the approval")
    for c in t["commands"]:
        need(passed(mine, c), f"last run did not pass on ASUS: {c}")
    with lock("audit.lock"):
        ev = events()
        s, _ = status(t["id"], ev)
        need(s == "ready", f"task is already {s}")
        need(any(e["event"] == "approved" and e["digest"] == t["digest"] for e in ev), "this Mac knows no approval for it")
        record("review", t, t["owner"], head=head, runs=[{k: e[k] for k in ("command", "code", "seconds", "peak_mb")} for e in mine if e["event"] == "ran"])
    return f"ready for review by {t['reviewer']} at {head[:12]}"


def result(t, who):
    """Five lines for Hebun Brain, from the log only."""
    ev = [e for e in events() if e["task"] == t["id"]]
    runs = next((e["runs"] for e in reversed(ev) if e.get("runs")), [e for e in ev if e["event"] == "ran"])
    done = [e for e in ev if e["event"] in ("done", "blocked", "cancelled")]
    return "\n".join([f"- {t['id']}: `{status(t['id'], ev)[0]}`, {t['owner']}, inceleme {t['reviewer']}{' ' + done[-1].get('reason', '') if done else ''}",
                      f"- Kaynak: {t.get('source', 'doğrudan görev')}", f"- Commit: `{next((e['head'] for e in reversed(ev) if 'head' in e), '-')[:12]}`, birleştirilmedi",
                      "- Komutlar: " + ("; ".join(f"`{r['command']}` çıkış {r['code']}, {r['seconds']} s, {r['peak_mb']} MB" for r in runs) or "yok"),
                      f"- İnsan onayı: {'var' if any(e['event'] == 'approved' for e in ev) else 'yok'}"])


def take_draft(task_id, ref):
    """The approved draft on standard input becomes a task file, word for word. A person fills in the limits."""
    need(re.fullmatch(r"EB-\d{3}", task_id or "") and REF.fullmatch(ref or ""), "needs EB-NNN and the reference copied from Hebun: work-artifact/<id>@<revision>")
    text = sys.stdin.read().replace("\r\n", "\n").strip()
    need(len(text) <= 20000 and not re.search(r"[\x00-\x08\x0b-\x1f\x7f]", text), "text too long or with control characters")
    need(tuple(re.findall(r"^#{1,6} *(.+?) *$", text, re.M)) == HEADS and text.startswith("## ") and not re.search(r"^#(?!# \S)", text, re.M), f"the draft must hold exactly the headings {HEADS}, each with ##")
    need(not SECRET.search(text), "the draft contains something that looks like a secret")
    path = os.path.join(root(), f"engineering-bridge/tasks/{task_id}.md")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    need(not os.path.exists(path), f"{task_id} exists")
    for f in os.listdir(os.path.dirname(path)):
        with open(os.path.join(os.path.dirname(path), f), encoding="utf-8") as g:
            need(ref + " " not in g.read(), f"{ref} is already {f}")
    with open(path, "x", encoding="utf-8") as f:
        f.write(f"---\nid: {task_id}\nowner: asus/claude\nreviewer: mac/codex\nbranch: asus/{task_id.lower()}\nbase: {git('rev-parse', 'HEAD')}\npaths: []\ncwd: .\n"
                f"commands: []\nminutes: 0\nmemory_mb: 0\nneeds_approval: []\nsource: {ref} sha256:{text_sha(text)}\n---\n{text}\n\n## Devir\n\n## İnceleme\n")
    return f"{path}\na person fills in paths, commands, minutes and memory_mb; then check, commit, approve, commit the approval, sync.py send"


def brief(t, who):
    """What a reviewer must have in front of them: contract, task, changed files. The code at the end opens `review`."""
    with open(os.path.join(root(), "engineering-bridge/TASK-CONTRACT.md"), encoding="utf-8") as f:
        contract = f.read()
    head = tip(t)
    task = git("show", f"{head}:{t['file']}")
    changed = git("diff", "--no-renames", "--name-status", t["base"], head)
    text = f"{contract}\n=== TASK\n{task}\n=== ALLOWED\n{own(t)}\n=== CHANGED SINCE BASE\n{changed}\n=== HEAD {head}"
    return f"{text}\n=== BRIEF CODE {hashlib.sha256(text.encode()).hexdigest()[:12]}"


def read_report(path, head, code, verdict):
    """The written review: which commit, which brief, what was found. It proves what was reported, not who wrote it."""
    need(path, "a review needs its written report: --report FILE")
    try:
        with open(path, encoding="utf-8") as f:
            text = f.read(MAX_REPORT + 1)
    except (OSError, UnicodeDecodeError):
        raise Refused("the report cannot be read")
    need(len(text) <= MAX_REPORT, "the report is too long")
    need(not SECRET.search(text), "the report contains something that looks like a secret")
    said = {}
    for k in ("Commit", "Brief", "Verdict", "Open P0", "Open P1"):
        found = re.findall(rf"^{k}: *(\S+) *$", text, re.M)
        # The same words again in any dress: `**Open P1**: 2`, `1. Total open P1s: 2`, `- Verdict: FAIL`.
        like = re.findall(k.replace(" ", r"[^\w\n]{1,5}") if k.startswith("Open") else rf"^[^\w\n]{{0,20}}(?:\d{{1,3}}[.)] ?)?[^\w\n]{{0,5}}{k}[^\w\n]{{0,5}}:", text, re.M | re.I)
        need(len(found) == len(like) == 1, f"the report must say `{k}: ...` on exactly one line, in this form and nowhere else")
        said[k] = found[0]
    need(said["Commit"] == head, "the report is about another commit")
    need(said["Brief"] == code, "the report was written for another brief")
    need(said["Verdict"] == verdict, "the report and the command disagree on the verdict")
    need(all(re.fullmatch(r"\d{1,3}", said[k]) for k in ("Open P0", "Open P1")), "open findings must be numbers")
    need(verdict == "FAIL" or int(said["Open P0"]) == int(said["Open P1"]) == 0, "no PASS while a P0 or P1 is open")
    return text


def reports(ev):
    """Every report the log names must still be there, unchanged."""
    for e in ev:
        if e.get("report"):
            try:
                with open(os.path.join(state_dir(), "reports", f"{e['report']}.md"), encoding="utf-8") as f:
                    same = text_sha(f.read()) == e["report"]
            except (OSError, UnicodeDecodeError):
                same = False
            need(same, f"the review report of {e['task']} is missing or was changed")


def review(t, who, verdict, code, report):
    need(who == t["reviewer"], f"only {t['reviewer']} may review")
    need(machine() == who.split("/")[0], f"this machine is {machine()}")
    with lock("audit.lock"):
        ev = events()
        s, _ = status(t["id"], ev)
        need(s == "review", f"task is {s}, not in review")
        last = [e for e in ev if e["task"] == t["id"] and e["event"] == "review"][-1]
        need(last["digest"] == t["digest"], "the contract changed after the review was asked")
        need(last["head"] == tip(t), "HEAD moved after the review was asked")
        need(code and code == brief(t, who).rsplit(" ", 1)[1], "read `brief` first and pass its code with --brief")
        text = read_report(report, last["head"], code, verdict)
        os.makedirs(os.path.join(state_dir(), "reports"), exist_ok=True)  # beside the log: in the branch it would move HEAD
        with open(os.path.join(state_dir(), "reports", f"{text_sha(text)}.md"), "w", encoding="utf-8") as f:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
        record("done" if verdict == "PASS" else "blocked", t, who, head=last["head"], reason=f"review {verdict}", report=text_sha(text))
    return f"review {verdict}; this allows no push, merge or deploy"


def cancel(t, who):
    with lock("audit.lock"):
        s, _ = status(t["id"], events())
        need(s in OPEN | {"ready"}, f"task is already {s}")
        record("cancelled", t, who)
    return "cancelled; a running command is stopped within seconds"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("action", choices=["check", "approve", "start", "run", "finish", "import", "adopt", "result", "brief", "review", "cancel", "status", "audit"])
    ap.add_argument("task", nargs="?")
    ap.add_argument("arg", nargs="?", help="run: command number; review: PASS or FAIL; import: reference from Hebun")
    ap.add_argument("--as", dest="who", default="", help="<mac|asus>/<claude|codex>, or claude-reviewer to review; human may cancel")
    ap.add_argument("--brief", default="", help="review: the code printed by `brief`")
    ap.add_argument("--report", default="", help="review: the written review, see TASK-CONTRACT.md")
    a = ap.parse_args(argv)
    try:
        if a.action == "audit":
            ev = events()
            reports(ev)
            for e in ev:
                print(time.strftime("%F %T", time.localtime(e["at"])), e["task"], e["event"], e["by"],
                      *(f"{k}={e[k]}" for k in ("command", "code", "stopped", "peak_mb", "seconds", "reason", "report") if e.get(k) is not None))
            print("audit log intact")
            return 0
        if a.action == "import":
            print(take_draft(a.task, a.arg))
            return 0
        try:
            t = load(a.task)
        except Refused:
            # A damaged task file must not keep anyone from stopping the task.
            seen = [e for e in events() if e["task"] == a.task]
            need(a.action in ("cancel", "status") and seen, str(sys.exc_info()[1]))
            t = {**seen[-1], "id": a.task}
        if a.action in ("start", "run", "finish", "review", "cancel"):
            need(ROLE.fullmatch(a.who) or (a.action == "cancel" and a.who == "human"), "--as is missing or unknown")
        if a.action == "status":
            print(status(t["id"], events())[0])
        elif a.action == "run":
            need((a.arg or "").isdigit(), "run needs a command number")
            print(run(t, a.who, int(a.arg)))
        elif a.action == "review":
            need(a.arg in ("PASS", "FAIL"), "review needs PASS or FAIL")
            print(review(t, a.who, a.arg, a.brief, a.report))
        else:
            print({"check": check, "approve": approve, "start": start, "finish": finish, "adopt": adopt, "result": result, "brief": brief, "cancel": cancel}[a.action](t, a.who))
        return 0
    except Refused as e:
        print(f"refused: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
