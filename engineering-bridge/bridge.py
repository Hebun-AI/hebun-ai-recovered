#!/usr/bin/env python3
"""Engineering Bridge task contract: enforces TASK-CONTRACT.md. Standard library only.

State and audit live in <git common dir>/engineering-bridge/, shared by every worktree of this clone.
The state of a task is derived from its audit events; there is no second copy of it.
"""
import argparse, contextlib, fcntl, hashlib, json, os, platform, re, shlex, signal, subprocess, sys, time

KEYS = {"id", "owner", "reviewer", "branch", "base", "paths", "cwd", "commands", "minutes", "memory_mb", "needs_approval"}
MACHINES, AGENTS = {"mac", "asus"}, {"claude", "codex"}
# Commands that run without a human. Anything else must be repeated in needs_approval.
SAFE = ("git diff --check", "npx --no-install tsc --noEmit", "npx --no-install eslint ", "node --import tsx tests/",
        "python3 engineering-bridge/test_bridge.py")
# Never runnable here, approved or not: these have their own Director gates outside the Bridge.
NEVER = re.compile(r"\b(service|su|pkexec|push|merge|rebase|reset|deploy|vercel|sudo|ssh|scp|apt|apt-get|brew|systemctl|launchctl|docker|gh|psql|"
                   r"drizzle-kit|platform[:\w-]*|stripe|printenv)\b|\.env|migrat", re.I)
PROTECTED = (".github/", "CLAUDE.md", "AGENTS.md", "hebun-loop.md", "engineering-bridge/bridge.py",
             "engineering-bridge/TASK-CONTRACT.md", "apps/dashboard/src/db/")
SECRET = re.compile(r"sk-ant-|sk_live_|whsec_|gh[pousr]_\w{20}|AKIA[0-9A-Z]{16}|BEGIN [A-Z ]*PRIVATE KEY|postgres(ql)?://\S+:\S+@")
APPROVAL_SECONDS, MAX_FAILS, MAX_LOG = 24 * 3600, 3, 20 * 1024 * 1024
OPEN = {"started", "review"}


class Refused(Exception):
    pass


def need(ok, why):
    if not ok:
        raise Refused(why)


def now():
    return time.time()


def git(*a):
    r = subprocess.run(["git", *a], capture_output=True, text=True)
    need(r.returncode == 0, f"git {a[0]} failed: {r.stderr.strip()[:200]}")
    return r.stdout.rstrip("\n")


def root():
    return git("rev-parse", "--show-toplevel")


def machine():
    return "mac" if platform.system() == "Darwin" else platform.node().split(".")[0]


# ── task file ──────────────────────────────────────────────────────────────
def within(path, allowed):
    return any(path == a or (a.endswith("/") and path.startswith(a)) for a in allowed)


def load(task_id):
    need(re.fullmatch(r"EB-\d{3}", task_id or ""), "task id must look like EB-001")
    rel = f"engineering-bridge/tasks/{task_id}.md"
    try:
        with open(os.path.join(root(), rel), encoding="utf-8") as f:
            text = f.read()
    except OSError:
        raise Refused(f"no task file {rel}")
    need(not SECRET.search(text), "the task file contains something that looks like a secret")
    m = re.match(r"---\n(.*?)\n---\n(.*)", text, re.S)
    need(m, "front matter missing")
    t = {}
    for line in m[1].splitlines():
        k, sep, v = line.partition(": ")
        need(sep and k in KEYS and k not in t, f"unknown, repeated or malformed field: {line[:60]}")
        try:
            t[k] = json.loads(v) if v[:1] in '["' or v.isdigit() else v.strip()
        except ValueError:
            raise Refused(f"field {k} is not valid JSON")
    need(set(t) == KEYS, f"missing fields: {sorted(KEYS - set(t))}")
    need(t["id"] == task_id, "id does not match the file name")
    for k in ("owner", "reviewer"):
        mach, _, agent = str(t[k]).partition("/")
        need(mach in MACHINES and agent in AGENTS, f"{k} must be <mac|asus>/<claude|codex>")
    need(t["owner"].split("/")[1] != t["reviewer"].split("/")[1], "the reviewer must be the other agent")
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
    parts = dict(re.findall(r"^## (.+?)\n(.*?)(?=^## |\Z)", m[2], re.S | re.M))
    for h in ("Hedef", "Kabul", "Kapsam dışı"):
        need(parts.get(h, "").strip(), f"section is missing or empty: {h}")
    fixed = {**t, "text": [parts[h].strip() for h in ("Hedef", "Kabul", "Kapsam dışı")]}
    sha = lambda o: hashlib.sha256(json.dumps(o, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    return {**t, "file": rel, "digest": sha(fixed), "same": sha([" ".join(parts["Hedef"].split()).lower(), sorted(t["paths"])])}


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
    with open(os.path.join(state_dir(), "audit.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps(e, sort_keys=True) + "\n")
        f.flush()
        os.fsync(f.fileno())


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
    bad = sorted(f for f in files | new if not within(f, [*t["paths"], t["file"]]))
    need(not bad, f"changed outside the allowed paths: {bad[:10]}")


# ── commands ───────────────────────────────────────────────────────────────
def check(t, who):
    return f"valid {t['id']} digest {t['digest'][:12]}"


def approve(t, who):
    """Human only: needs a terminal. A hurdle and a record, not proof of identity."""
    need(t["needs_approval"], "nothing to approve")
    try:
        tty = open("/dev/tty", "r+b", buffering=0)
    except OSError:
        raise Refused("approval needs a person at a terminal")
    with tty:
        tty.write(f"{t['id']} {t['digest'][:12]}\nOnay istenen: {t['needs_approval']}\nOnaylamak icin yaz: onay {t['id']}\n> ".encode())
        answer = tty.readline().decode(errors="replace").strip()
    need(answer == f"onay {t['id']}", "not approved")
    with lock("audit.lock"):
        record("approved", t, "human", items=t["needs_approval"])
    return "approved for 24 hours"


def approved(t, ev):
    return any(e["event"] == "approved" and e["digest"] == t["digest"] and e["machine"] == machine() and now() - e["at"] < APPROVAL_SECONDS for e in ev)


def start(t, who):
    need(who == t["owner"], f"only {t['owner']} may start this task")
    need(machine() == who.split("/")[0], f"this machine is {machine()}")
    need(git("rev-parse", "--abbrev-ref", "HEAD") == t["branch"], f"wrong branch, expected {t['branch']}")
    scope(t)
    with lock("audit.lock"):
        ev = events()
        s, _ = status(t["id"], ev)
        need(s == "ready", f"task id already used, it is {s}")
        for other in {e["task"] for e in ev} - {t["id"]}:
            o, _ = status(other, ev)
            last = [e for e in ev if e["task"] == other and e["event"] == "started"]
            if last:
                need(not (o in OPEN and last[-1]["branch"] == t["branch"]), f"{other} is {o} on this branch")
                need(not (o in OPEN | {"done"} and last[-1]["same"] == t["same"]), f"duplicate of {other}, which is {o}")
        need(not t["needs_approval"] or approved(t, ev), "human approval is missing, expired or for another version")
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
            need(cmd not in t["needs_approval"] or approved(t, ev), "the approval has expired")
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
            runs = [e for e in ev if e["task"] == t["id"] and e["event"] == "ran" and e["command"] == c and e["at"] >= begun["at"]]
            need(runs and runs[-1]["code"] == 0 and not runs[-1]["stopped"], f"last run did not pass: {c}")
        record("review", t, who, head=head)
    return f"ready for review by {t['reviewer']} at {head[:12]}"


def brief(t, who):
    """What a reviewer must have in front of them: contract, task, changed files. The code at the end opens `review`."""
    with open(os.path.join(root(), "engineering-bridge/TASK-CONTRACT.md"), encoding="utf-8") as f:
        contract = f.read()
    with open(os.path.join(root(), t["file"]), encoding="utf-8") as f:
        task = f.read()
    changed = git("diff", "--no-renames", "--name-status", f"{t['base']}..HEAD")
    text = f"{contract}\n=== TASK\n{task}\n=== ALLOWED\n{[*t['paths'], t['file']]}\n=== CHANGED SINCE BASE\n{changed}\n=== HEAD {git('rev-parse', 'HEAD')}"
    return f"{text}\n=== BRIEF CODE {hashlib.sha256(text.encode()).hexdigest()[:12]}"


def review(t, who, verdict, code):
    need(who == t["reviewer"], f"only {t['reviewer']} may review")
    need(machine() == who.split("/")[0], f"this machine is {machine()}")
    with lock("audit.lock"):
        ev = events()
        s, _ = status(t["id"], ev)
        need(s == "review", f"task is {s}, not in review")
        last = [e for e in ev if e["task"] == t["id"] and e["event"] == "review"][-1]
        need(last["digest"] == t["digest"], "the contract changed after the review was asked")
        need(last["head"] == git("rev-parse", "HEAD"), "HEAD moved after the review was asked")
        need(code and code == brief(t, who).rsplit(" ", 1)[1], "read `brief` first and pass its code with --brief")
        record("done" if verdict == "PASS" else "blocked", t, who, head=last["head"], reason=f"review {verdict}")
    return f"review {verdict}; this allows no push, merge or deploy"


def cancel(t, who):
    with lock("audit.lock"):
        s, _ = status(t["id"], events())
        need(s in OPEN | {"ready"}, f"task is already {s}")
        record("cancelled", t, who)
    return "cancelled; a running command is stopped within seconds"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("action", choices=["check", "approve", "start", "run", "finish", "brief", "review", "cancel", "status", "audit"])
    ap.add_argument("task", nargs="?")
    ap.add_argument("arg", nargs="?", help="run: command number; review: PASS or FAIL")
    ap.add_argument("--as", dest="who", default="", help="mac/claude, mac/codex, asus/claude or asus/codex; human may cancel")
    ap.add_argument("--brief", default="", help="review: the code printed by `brief`")
    a = ap.parse_args(argv)
    try:
        if a.action == "audit":
            for e in events():
                print(time.strftime("%F %T", time.localtime(e["at"])), e["task"], e["event"], e["by"],
                      *(f"{k}={e[k]}" for k in ("command", "code", "stopped", "peak_mb", "seconds", "reason") if e.get(k) is not None))
            print("audit log intact")
            return 0
        try:
            t = load(a.task)
        except Refused:
            # A damaged task file must not keep anyone from stopping the task.
            seen = [e for e in events() if e["task"] == a.task]
            need(a.action in ("cancel", "status") and seen, str(sys.exc_info()[1]))
            t = {**seen[-1], "id": a.task}
        if a.action in ("start", "run", "finish", "review", "cancel"):
            need(re.fullmatch(r"(mac|asus)/(claude|codex)", a.who) or (a.action == "cancel" and a.who == "human"), "--as is missing or unknown")
        if a.action == "status":
            print(status(t["id"], events())[0])
        elif a.action == "run":
            need((a.arg or "").isdigit(), "run needs a command number")
            print(run(t, a.who, int(a.arg)))
        elif a.action == "review":
            need(a.arg in ("PASS", "FAIL"), "review needs PASS or FAIL")
            print(review(t, a.who, a.arg, a.brief))
        else:
            print({"check": check, "approve": approve, "start": start, "finish": finish, "brief": brief, "cancel": cancel}[a.action](t, a.who))
        return 0
    except Refused as e:
        print(f"refused: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
