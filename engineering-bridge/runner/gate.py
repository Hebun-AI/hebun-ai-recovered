#!/usr/bin/python3 -I
"""The gate on ASUS: one short process for each request, as the account hebun-gate. See ../RUNNER-DESIGN.md.

Request on the socket: one line `EB-005 start|run N|finish|cancel|status`; after start, run and finish a Git bundle of the
work follows. Everything else (command, paths, time, memory) is read from the contract the Director signed.
"""
import contextlib, fcntl, hashlib, importlib.util, json, os, re, secrets, select, shlex, shutil, socket, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("bridge", os.environ.get("BRIDGE_TEST") or os.path.join(HERE, "bridge.py"))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
need, Refused = b.need, b.Refused

HOME = "/var/lib/hebun-gate"              # a file system of its own, with a fixed size
APPROVERS = os.path.join(HERE, "approvers")
DEPS = "/var/lib/hebun-deps"              # root's packages and the lockfile they came from
LAUNCH = "/var/lib/hebun-launch.sock"
LINE = re.compile(rb"(EB-\d{3}) (start|finish|cancel|status|run ([1-9]\d?))\n")
MAX_BUNDLE, SHOW, KEEP = 300 * 1024 * 1024, 64 * 1024, 5
b.machine = lambda: "asus"
b.state_dir = lambda: HOME


def home():
    """Never mistake a missing disk or log for an empty one: that would forget the used approvals."""
    need(os.path.ismount(HOME) and os.path.isfile(os.path.join(HOME, "audit.jsonl")) and os.path.getsize(os.path.join(HOME, "stop")) == 4096, "the records of the gate are not there")


def halted(task):
    """One byte for each task number, in a block that exists since the installation: a full disk cannot stop a cancel."""
    with open(os.path.join(HOME, "stop"), "rb") as f:
        return f.read()[int(task[3:])] != 0


def state(task, ev):
    s = b.status(task, ev)[0]
    return "cancelled" if s in ("ready", "started") and halted(task) else s


def line(s):
    got = b""
    while not got.endswith(b"\n") and len(got) < 64:  # byte by byte: what follows belongs to the bundle
        c = s.recv(1)
        if not c:
            break
        got += c
    m = LINE.fullmatch(got)
    need(m, "unknown request")
    return m[1].decode(), m[2].decode().split()[0], int(m[3] or 0)


@contextlib.contextmanager
def scratch():
    """A folder for one request. What a killed request left behind goes away as soon as nobody else works."""
    tmp = os.path.join(HOME, "tmp")
    with open(os.path.join(HOME, "tmp.lock"), "a") as f:
        with contextlib.suppress(BlockingIOError):
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
            shutil.rmtree(tmp, ignore_errors=True)
            os.makedirs(tmp, mode=0o700, exist_ok=True)
        fcntl.flock(f, fcntl.LOCK_SH)
        with tempfile.TemporaryDirectory(dir=tmp) as d:
            yield d


def receive(s, d):
    """The bundle into a new, empty repository. Nothing of the agent's own .git comes along but objects and one commit."""
    path, size, end = os.path.join(d, "bundle"), 0, time.monotonic() + 300
    with open(path, "wb") as f:
        while part := s.recv(1 << 20):
            size += len(part)
            need(size <= MAX_BUNDLE and time.monotonic() < end, "the bundle is too large or too slow")
            f.write(part)
    os.mkdir(os.path.join(d, "r"))
    os.chdir(os.path.join(d, "r"))
    b.git("init", "-q", "--bare", "--template=", ".")
    b.git("-c", "fetch.fsckObjects=true", "-c", "pack.threads=1", "fetch", "-q", "--no-tags", "--no-write-fetch-head", path, "HEAD:refs/heads/work")
    b.git("symbolic-ref", "HEAD", "refs/heads/work")
    return path


def changed(since):
    b.git("merge-base", "--is-ancestor", since, "HEAD")
    return [f for f in b.git("diff", "--no-renames", "--name-only", "-z", since, "HEAD").split("\0") if f]


def contract(task, start=False):
    """Task, signed statement and commit of the received work. Raises unless the Director signed for exactly this."""
    t = b.parse(task, b.git("show", f"HEAD:{b.task_file(task)}") + "\n")
    need(b.on_asus(t) and t["branch"].startswith("asus/"), "this task is not for ASUS")
    with open(APPROVERS, "rb") as f:
        key = f.read()
    try:
        slip = b.git("show", f"HEAD:{b.slip(t)}")
    except Refused:
        raise Refused("signed human approval is missing")
    a = b.verified(t, slip, key)
    need(a["issued"] - 60 <= b.now() < a["expires"], "the approval has expired")
    need(re.fullmatch(r"[0-9a-f]{40}", a["commit"]), "the approval names no commit")
    b.git("merge-base", "--is-ancestor", t["base"], a["commit"])
    for since, allowed in ((a["commit"], [b.slip(t)] if start else b.own(t)), (t["base"], b.own(t))):
        bad = [f for f in changed(since) if not b.within(f, allowed)]
        need(not bad, f"changed outside the allowed paths: {bad[:10]}")
    return t, a, b.git("rev-parse", "HEAD")


def open_task(t, a, ev):
    s, begun = state(t["id"], ev), b.status(t["id"], ev)[1]
    need(s == "started", f"task is {s}, not started")
    need((begun["digest"], begun["commit"]) == (t["digest"], a["commit"]), "the task was started with another contract or commit")
    return begun


def start(t, a, head, n):
    with b.lock("audit.lock"):
        ev = b.events()
        s = state(t["id"], ev)
        need(s == "ready", f"the approval was already used, the task is {s}")
        for e in ev:
            if e["event"] == "started" and e["task"] != t["id"]:
                o = state(e["task"], ev)
                need(o != "started", f"{e['task']} is still running")
                need(not (o in ("review", "done") and e["same"] == t["same"]), f"duplicate of {e['task']}")
        until = min(b.now() + t["minutes"] * 60, a["expires"])
        b.record("started", t, t["owner"], deadline=round(until, 3), head=head, commit=a["commit"])
    return f"started, {(until - b.now()) / 60:.0f} minutes, signed for commit {a['commit'][:12]} digest {t['digest'][:12]}"


def packages(t):
    if b.within(t["cwd"] + "/", ["apps/dashboard/"]):
        with open(os.path.join(DEPS, "package-lock.json"), "rb") as f:
            have = hashlib.sha256(f.read()).hexdigest()
        r = subprocess.run(["/usr/bin/git", "show", "HEAD:apps/dashboard/package-lock.json"], capture_output=True, env=b.git_env())
        need(r.returncode == 0 and hashlib.sha256(r.stdout).hexdigest() == have, "the packages on ASUS are for another lockfile; the Director runs setup.sh deps")


def work(t, head, cmd, until, bundle, say):
    """One command in a fresh unit. Returns exit code, reason of a stop, seconds and peak memory as systemd reports them."""
    seconds = int(until - b.now())
    need(seconds > 0, "no time left")
    s, seal = socket.socket(socket.AF_UNIX), secrets.token_hex(16)  # the launcher reads the seal before the job gets the stream
    with s, open(bundle, "rb") as f:
        s.settimeout(30)
        s.connect(LAUNCH)
        s.sendall(f"{seconds} {t['memory_mb']} {seal}\n".encode() + json.dumps({"commit": head, "cwd": t["cwd"], "argv": shlex.split(cmd)}).encode() + b"\n")
        t0, out, size, why = time.monotonic(), b"", 0, None
        p = select.poll()
        p.register(s, select.POLLIN | select.POLLOUT)
        rest, last = b"", 0.0
        s.setblocking(False)
        while True:
            if time.monotonic() - last > 0.5:
                last = time.monotonic()
                why = why or ("cancelled" if state(t["id"], b.events()) == "cancelled" else "timeout" if b.now() >= until else "output" if size > b.MAX_LOG else None)
                if why:
                    break  # closing the socket makes the launcher kill the whole unit
            for _, e in p.poll(500):
                if e & select.POLLOUT:
                    rest = rest or f.read(1 << 18)
                    if rest:
                        with contextlib.suppress(BlockingIOError):
                            try:
                                rest = rest[s.send(rest):]
                            except (BrokenPipeError, ConnectionResetError):
                                rest = b""; p.modify(s, select.POLLIN)
                    else:
                        with contextlib.suppress(OSError):
                            s.shutdown(socket.SHUT_WR)
                        p.modify(s, select.POLLIN)
                if e & (select.POLLIN | select.POLLHUP):
                    try:
                        part = s.recv(1 << 18)
                    except BlockingIOError:
                        continue
                    except ConnectionResetError:
                        part = b""
                    if not part:
                        break
                    size += len(part)
                    out = (out + part)[-SHOW:]
            else:
                continue
            break
    body, _, end = out.rstrip(b"\n").rpartition(b"\n")
    try:  # the last line is the launcher's, written after every process of the work was dead
        r = json.loads(end) if not why else {}
    except ValueError:
        r = {}
    if not isinstance(r, dict) or r.get("seal") != seal:  # the launcher died and this is a line of the job
        r = {}
    say(body if r else out)
    why = why or (None if r else "the launcher gave no result") or r["stopped"]
    return r.get("code"), why, round(time.monotonic() - t0, 1), r.get("peak_mb", 0)


def run(t, a, head, n, bundle, say):
    need(1 <= n <= len(t["commands"]), f"command number must be 1..{len(t['commands'])}")
    cmd = t["commands"][n - 1]
    packages(t)
    with b.lock("run.lock", wait=False):
        with b.lock("audit.lock"):
            until = min(open_task(t, a, b.events())["deadline"], a["expires"])
            b.record("run", t, t["owner"], command=cmd, head=head)
        code, why, seconds, peak = work(t, head, cmd, until, bundle, say)
        with b.lock("audit.lock"):
            b.record("ran", t, t["owner"], command=cmd, code=code, stopped=why, seconds=seconds, peak_mb=peak, head=head)
            ev = b.events()
            fails = sum(e["event"] == "ran" and e["task"] == t["id"] and e["command"] == cmd and (e["code"] != 0 or bool(e["stopped"])) for e in ev)
            if state(t["id"], ev) != "cancelled" and (why in ("timeout", "memory", "output") or fails >= b.MAX_FAILS):
                b.record("blocked", t, t["owner"], reason=why or f"{b.MAX_FAILS} failures of one command")
    need(not why and code == 0, f"command failed: {why or f'exit {code}'}, {seconds} s, peak {peak} MB")
    return f"ok in {seconds} s, peak {peak} MB, commit {head[:12]}"


def finish(t, a, head, n):
    with b.lock("run.lock", wait=False), b.lock("audit.lock"):
        ev = b.events()
        mine = [e for e in ev if e["task"] == t["id"]]
        if not (state(t["id"], ev) == "review" and mine[-1]["head"] == head):  # else: given out again after a crash
            open_task(t, a, ev)
            for c in t["commands"]:
                need(b.passed(mine, c) and [e for e in mine if e.get("command") == c][-1]["head"] == head, f"last run did not pass for this commit: {c}")
            b.record("review", t, t["owner"], head=head)
        give(t, head)
    return f"ready for review by {t['reviewer']} at {head[:12]}"


def give(t, head):
    """Work and log as one bundle for the Mac. The agent can neither write nor read this folder."""
    lines = "".join(json.dumps(e, sort_keys=True) + "\n" for e in b.events() if e["task"] == t["id"])
    at = f"{int([e for e in b.events() if e['task'] == t['id']][-1]['at'])} +0000"  # the same log gives the same commit, so giving it out again changes nothing
    env = {**b.git_env(), **{f"GIT_{w}_{k}": v for w in ("AUTHOR", "COMMITTER") for k, v in (("NAME", "hebun-gate"), ("EMAIL", "hebun-gate@asus.invalid"), ("DATE", at))}}
    put = lambda data, *c: subprocess.run(["/usr/bin/git", *c], input=data, capture_output=True, text=True, check=True, env=env).stdout.strip()
    tree = put(f"100644 blob {put(lines, 'hash-object', '-w', '--stdin')}\taudit.jsonl\n", "mktree")
    proof = put("", "commit-tree", "-m", f"evidence of {t['id']}", tree)
    refs = [f"refs/heads/{t['branch']}", f"refs/heads/asus/evidence-{t['id']}"]
    b.git("update-ref", refs[0], head)
    b.git("update-ref", refs[1], proof)
    b.git("-c", "pack.threads=1", "bundle", "create", "-q", "../out", *refs)
    os.chmod("../out", 0o640)
    out = os.path.join(HOME, "out")
    shutil.copy("../out", os.path.join(out, ".part"))  # created there, so it gets the group of the folder
    os.replace(os.path.join(out, ".part"), os.path.join(out, f"{t['id']}.bundle"))
    for old in sorted((os.path.join(out, f) for f in os.listdir(out) if f.endswith(".bundle")), key=os.path.getmtime)[:-KEEP]:
        os.remove(old)


def cancel(task):
    with b.lock("audit.lock"):
        ev = b.events()
        s = b.status(task, ev)[0]
        need(s != "review", "the result is given out; cancel it on the Mac: bridge.py cancel")
        need(s in ("ready", "started"), f"task is already {s}")
        fd = os.open(os.path.join(HOME, "stop"), os.O_WRONLY)
        os.pwrite(fd, b"x", int(task[3:]))
        os.fsync(fd)
        os.close(fd)
        last = [e for e in ev if e["task"] == task][-1:] or [{"digest": "", "same": "", "branch": ""}]
        try:
            b.record("cancelled", {**{k: last[0][k] for k in ("digest", "same", "branch")}, "id": task}, "asus/claude")
        except OSError:
            raise Refused("stopped for good, but the log could not be written; cancel again when there is space")
    return "cancelled; a running command is killed within seconds"


def serve(s):
    s.settimeout(60)

    def say(data):  # an agent that stops listening must not keep the result out of the log
        with contextlib.suppress(OSError):
            s.sendall(data)

    try:
        home()
        task, what, n = line(s)
        if what == "status":
            answer = state(task, b.events())
        elif what == "cancel":
            need(b.status(task, b.events())[0] != "ready", "only the Director cancels a task that has not begun: setup.sh cancel")
            answer = cancel(task)
        else:
            now = state(task, b.events())
            need(now == {"start": "ready", "run": "started"}.get(what, now), f"the approval was already used or the task is not open, it is {now}")
            with scratch() as d:
                bundle = receive(s, d)
                t, a, head = contract(task, start=what == "start")
                answer = run(t, a, head, n, bundle, say) if what == "run" else {"start": start, "finish": finish}[what](t, a, head, n)
                os.chdir("/")
        last = f"ok: {answer}"
    except Refused as e:
        last = f"refused: {e}"
    except Exception as e:  # a full disk, a broken object, text that is not UTF-8: never an approval
        print(repr(e), file=sys.stderr)
        last = f"refused: {type(e).__name__}"
    finally:
        os.chdir("/")
    with contextlib.suppress(OSError):
        s.settimeout(60)
        s.sendall(("\n" + " ".join(last.split()) + "\n").encode())


if __name__ == "__main__":
    if sys.argv[1:]:  # only root can become this account: setup.sh cancel, also when the agent keeps every connection busy
        home()
        sys.exit(print(cancel(sys.argv[1])))
    serve(socket.socket(fileno=os.dup(0)))
