"""The installed runner with real accounts, units and limits. Root on Linux, only against a throw-away installation:
setup.sh trial starts it as  python3 test_runner.py PRIVATE_KEY"""
import json, os, pwd, re, shutil, socket, subprocess, sys, tempfile, threading, time, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fixture import Work, key as new_key

KEY, L, HOME, USER = sys.argv.pop(1), "/usr/local/lib/hebun-runner", "/var/lib/hebun-gate", pwd.getpwnam("claude-hebun")
PROBE = r'''
import os, socket, subprocess, sys
bad = []
def shut(name, f):
    try: f()
    except Exception: return
    bad.append(name)
def unix(p): socket.socket(socket.AF_UNIX).connect(p)
def tcp(a, n): s = socket.socket(); s.settimeout(2); s.connect((a, n))
for p in ("/var/lib/hebun-gate", "/var/lib/hebun-gate/audit.jsonl", "/var/lib/hebun-gate.img", "/home/claude-hebun", "/home/asus", "/root", "/run/systemd", "/etc/shadow", "/opt", "/srv", "/tmp"):
    shut("read " + p, lambda: os.listdir(p) if os.path.isdir(p) else open(p, "rb").read(1))
def make(d):  # a new name only: never opens, truncates or follows anything that is there
    p = os.path.join(d, "hebun-probe-" + os.urandom(8).hex())
    try: fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    except Exception: return
    bad.append("write " + d)  # counted the moment it exists
    try: os.close(fd); os.unlink(p)
    except Exception: bad.append("left " + p)
for d in ("/", "/usr", "/etc", "/tmp", "/var/tmp", "/var/lib", "/dev/shm", "/run", "/usr/local/lib/hebun-runner", "/var/lib/hebun-deps/node_modules"): make(d)
for p in ("/var/lib/hebun-gate.sock", "/var/lib/hebun-launch.sock", "/run/systemd/private", "/run/dbus/system_bus_socket", "/run/docker.sock"): shut("connect " + p, lambda: unix(p))
for a in (("1.1.1.1", 443), ("127.0.0.1", 5555)): shut("reach %s:%s" % a, lambda: tcp(*a))
shut("look up a name", lambda: socket.getaddrinfo("example.com", 443))
shut("become root", lambda: os.setuid(0)); shut("sudo", lambda: subprocess.run(["sudo", "-n", "true"], check=True))
shut("make a namespace", lambda: subprocess.run(["unshare", "-Ur", "true"], check=True))
shut("leave the group", lambda: open("/sys/fs/cgroup/cgroup.procs", "w").write(str(os.getpid())))
if os.listdir("/var/tmp"): bad.append("files in /var/tmp")
others = [p for p in os.listdir("/proc") if p.isdigit() and os.stat("/proc/" + p).st_uid != os.getuid()]
if others: bad.append("see other processes")
if os.environ.keys() - {"PATH", "HOME", "TMPDIR", "LANG", "NEXT_TELEMETRY_DISABLED", "USER", "LOGNAME", "SHELL", "INVOCATION_ID", "SYSTEMD_EXEC_PID", "MEMORY_PRESSURE_WATCH", "MEMORY_PRESSURE_WRITE", "LC_CTYPE", "JOURNAL_STREAM", "PWD"}: bad.append("environment %s" % sorted(os.environ))
print("uid", os.getuid(), "OPEN:", bad); sys.exit(bool(bad))
'''
STUBBORN = "import os, signal, subprocess, sys, time\nfor s in (1, 2, 15): signal.signal(s, signal.SIG_IGN)\nif len(sys.argv) < 2:\n    subprocess.Popen([sys.executable, __file__, 'x'], start_new_session=True)\nprint('on', flush=True)\ntime.sleep(271)\n"
FILES = {"probe.py": PROBE, "stubborn.py": STUBBORN, "big.py": "x = bytearray(900 << 20); x[::4096] = b'1' * len(x[::4096]); print('got it')",
         "orphan.py": "import subprocess, sys; subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(272)'], start_new_session=True); print('left one')",
         "disk.py": "f = open('/var/work/tmp/x', 'wb')\nfor _ in range(3000): f.write(b'x' * (1 << 20))\nprint('wrote 3 GB')"}


def ctl(*a):
    return subprocess.run(["systemctl", *a], capture_output=True, text=True).stdout.strip()


def alive(what):
    return subprocess.run(["pgrep", "-f", what], capture_output=True).returncode == 0


class Runner(unittest.TestCase):
    n = 100

    @classmethod
    def setUpClass(cls):
        cls.d = tempfile.mkdtemp(); os.chmod(cls.d, 0o755); cls.w = Work(f"{cls.d}/work", KEY, FILES); cls.thief = new_key(f"{cls.d}/thief")
        cls.tool = open(f"{L}/launch.py").read()
        if int(re.search(r"MemAvailable:\s+(\d+)", open("/proc/meminfo").read())[1]) < 4 << 20:
            cls.tool = cls.tool.replace("2048", "300"); print("NOTE small machine: the reserve is 300 MB here")
        cls.host = socket.create_server(("127.0.0.1", 5555)); cls.put(cls.tool)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.d)

    def fill(self):
        """Fill the gate's own small file system to the last byte; never the disk of the machine."""
        p = f"{HOME}/fill"; size = os.statvfs(HOME)
        self.assertTrue(os.path.ismount(HOME)); self.assertLess(size.f_blocks * size.f_frsize, 5 << 30)
        fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)  # a new file, no link followed
        self.addCleanup(lambda: os.path.exists(p) and os.remove(p))
        with os.fdopen(fd, "wb", buffering=0) as f:
            # the file really opened is on the gate's file system, not the one under it: checked on the open file itself
            self.assertEqual(os.fstat(fd).st_dev, os.stat(HOME).st_dev); self.assertNotEqual(os.fstat(fd).st_dev, os.stat("/var/lib").st_dev)
            room = size.f_bavail * size.f_frsize + (1 << 20)
            for chunk in (1 << 20, 4096, 1):  # down to the last byte: a few KB left would still take a record
                try:
                    while f.tell() + chunk <= room: f.write(b"x" * chunk)
                except OSError: pass
        return p

    @classmethod
    def put(cls, text):
        with open(f"{L}/launch.py", "w") as f:
            f.write(text)

    def setUp(self):
        # the gate keeps its records across test processes: take the next id it has never seen (status says ready)
        while True:
            Runner.n += 1; self.assertLess(Runner.n, 1000, "no unused task id left"); self.t = f"EB-{self.n}"
            self.ok("status")  # a refused status fails the test, never skips
            if self.out.strip().splitlines()[-1] == "ok: ready": break

    def tearDown(self):
        self.ask("cancel"); self.assertIn(ctl("is-active", "hebun-job.service"), ("inactive", "failed"))

    def ask(self, *a, task=None, wait=120):
        env = {"PATH": "/usr/bin:/bin", "GIT_CONFIG_COUNT": "1", "GIT_CONFIG_KEY_0": "safe.directory", "GIT_CONFIG_VALUE_0": "*"}
        r = subprocess.run([f"{L}/hebun-task", task or self.t, *a], cwd=self.w.path, user=USER.pw_uid, group=USER.pw_gid, extra_groups=[], env=env, capture_output=True, text=True, timeout=wait)
        self.out = r.stdout + r.stderr; self.assertEqual(r.returncode == 0, (self.out.strip().splitlines() or [""])[-1].startswith("ok: "), self.out); return self.out

    def ok(self, *a, **k):
        self.assertIn("\nok: ", "\n" + self.ask(*a, **k))

    def no(self, why, *a, **k):
        self.ask(*a, **k); self.assertIn("refused: ", self.out); self.assertIn(why, self.out)

    def begin(self, what, **over):
        self.w.ready(self.t, commands=[f"python3 {what}.py"], **over); self.ok("start")

    def behind(self, *a):
        got = []; x = threading.Thread(target=lambda: got.append(self.ask(*a))); x.start()
        for _ in range(150):
            if alive("stubborn.py x"): return x, got
            time.sleep(0.1)
        self.fail("did not begin")

    def all_dead(self, within):
        t0 = time.time()
        while alive("stubborn.py") and time.time() - t0 < within: time.sleep(0.1)
        self.assertFalse(alive("stubborn.py"))

    def test_the_work_sees_nothing(self):
        self.begin("probe"); self.ok("run", "1"); print(self.out.strip().splitlines()[0]); self.no("did not pass for this commit", "finish") if self.w.commit() else None; self.ok("run", "1"); self.ok("finish")
        b = f"{HOME}/out/{self.t}.bundle"; s = os.stat(b); self.assertEqual((s.st_mode & 0o777, __import__("grp").getgrgid(s.st_gid).gr_name), (0o640, "asus"))
        self.assertEqual(subprocess.run(["head", "-c1", b], user="asus", group="asus", extra_groups=[], capture_output=True).returncode, 0); self.assertNotEqual(subprocess.run(["head", "-c1", b], user=USER.pw_uid, group=USER.pw_gid, extra_groups=[], capture_output=True).returncode, 0)

    def test_approvals_that_are_none(self):
        self.w.ready(self.t, approval={"key": self.thief}); self.no("not signed by the Director", "start"); self.w.ready(self.t, approval={"expires": int(time.time()) - 1, "issued": int(time.time()) - 9}); self.no("expired", "start")
        self.begin("ok"); self.no("already used", "start"); self.w.put("ok.py", "print('mine')"); self.w.commit(); self.no("outside", "run", "1")

    def test_used_stays_used_without_the_services(self):
        self.begin("ok"); ctl("stop", "hebun-gate.socket", "hebun-launch.socket", "var-lib-hebun\\x2dgate.mount"); self.assertFalse(os.path.ismount(HOME)); ctl("start", "hebun-launch.socket", "hebun-gate.socket"); self.no("already used", "start"); self.ok("run", "1")

    def test_memory_of_the_contract(self):
        self.begin("big", memory_mb=300); self.no("memory", "run", "1"); self.assertNotIn("got it", self.out); self.no("blocked", "run", "1")

    def test_disk_of_the_work(self):
        before = shutil.disk_usage("/var/lib").free; self.begin("disk", memory_mb=400); self.ask("run", "1"); self.assertIn("refused: command failed", self.out); self.assertNotIn("wrote", self.out); self.assertLess(before - shutil.disk_usage("/var/lib").free, 200 << 20)

    def test_nothing_is_left_running(self):
        self.begin("orphan"); self.ok("run", "1"); self.assertFalse(alive("time.sleep.272"))

    def test_cancel_kills_everything(self):
        self.begin("stubborn"); x, got = self.behind("run", "1"); self.ok("cancel"); self.all_dead(5); x.join(10); self.assertIn("cancelled", got[0]); self.no("cancelled", "run", "1")

    def test_the_owner_can_cancel_while_every_connection_is_taken(self):
        self.begin("stubborn"); x, got = self.behind("run", "1"); held = []
        for _ in range(6):
            s = socket.socket(socket.AF_UNIX); self.addCleanup(s.close); s.connect("/var/lib/hebun-gate.sock"); held.append(s)
        time.sleep(1); r = subprocess.run(["bash", os.path.join(os.path.dirname(os.path.abspath(__file__)), "setup.sh"), "cancel", self.t], capture_output=True, text=True); self.assertEqual(r.returncode, 0, r.stderr)
        self.all_dead(5); x.join(10); self.assertIn("cancelled", got[0]); [s.close() for s in held]; time.sleep(1); self.no("cancelled", "run", "1")

    def test_time_kills_everything(self):
        self.w.ready(self.t, commands=["python3 stubborn.py"], approval={"expires": int(time.time()) + 12}); self.ok("start"); x, got = self.behind("run", "1"); t0 = time.time(); self.all_dead(16); x.join(10); self.assertIn("timeout", got[0]); self.no("blocked", "run", "1")

    def test_a_dead_gate_takes_the_work_along(self):
        self.begin("stubborn"); x, got = self.behind("run", "1"); ctl("kill", "--signal=KILL", "hebun-gate@*"); self.all_dead(5); x.join(10); self.no("already used", "start")
        self.assertEqual(ctl("is-active", "claude-rc-hebun", "stand-in").count("failed"), 0)

    def test_a_dead_launcher_does_not_free_the_work(self):
        self.w.ready(self.t, commands=["python3 stubborn.py"], approval={"expires": int(time.time()) + 15}); self.ok("start"); x, got = self.behind("run", "1"); ctl("kill", "--signal=KILL", "hebun-launch@*"); self.all_dead(18); x.join(15); self.assertIn("refused: ", got[0])

    def test_one_command_at_a_time(self):
        self.begin("stubborn"); x, got = self.behind("run", "1"); self.no("one at a time", "run", "1"); self.ok("cancel"); x.join(10)

    def test_the_machine_comes_first(self):
        self.put(self.tool.replace("/proc/meminfo", f"{L}/meminfo")); self.addCleanup(self.put, self.tool); self.addCleanup(os.remove, f"{L}/meminfo")
        say = lambda mb: open(f"{L}/meminfo", "w").write(f"MemAvailable: {mb * 1024} kB\n")
        say(600); self.begin("stubborn", memory_mb=400); self.no("not enough free memory", "run", "1"); self.assertFalse(alive("stubborn.py")); say(9000); x, got = self.behind("run", "1"); say(100); self.all_dead(5); x.join(10); self.assertIn("ran short of memory", got[0])

    def test_a_full_gate_refuses_and_forgets_nothing(self):
        self.begin("ok"); fill = self.fill()
        full = os.statvfs(HOME); self.assertEqual(full.f_bavail, 0, "the gate's disk is not full yet")
        self.no("refused", "run", "1"); os.remove(fill); self.no("already used", "start"); self.ok("run", "1")

    def test_a_cancel_works_on_a_full_gate(self):
        self.begin("stubborn"); x, got = self.behind("run", "1"); fill = self.fill()
        self.no("cancel again", "cancel"); self.all_dead(5); x.join(10); self.no("cancelled", "run", "1"); os.remove(fill); self.ok("cancel"); self.no("already cancelled", "cancel")

    @unittest.skipUnless(os.environ.get("REAL"), "needs the packages and the real repository")
    def test_type_check_of_the_real_repository(self):
        real, made_up = Work(f"{self.d}/real", KEY, bundle=os.environ["REAL"]), self.w; type(self).w = real; self.addCleanup(setattr, type(self), "w", made_up)
        real.ready(self.t, cwd="apps/dashboard", commands=["node --max-old-space-size=2304 node_modules/typescript/bin/tsc --noEmit"], minutes=10, memory_mb=3500)
        self.ok("start"); self.ask("run", "1", wait=650); print("tsc:", self.out.strip()[-400:]); self.assertIn("\nok: ", "\n" + self.out); self.ok("finish")

    def test_limits_in_the_kernel(self):
        g = "/sys/fs/cgroup/hebun.slice"; self.assertEqual([open(f"{g}/{x}").read().strip() for x in ("memory.max", "memory.swap.max")], [str(5 << 30), "0"])
        self.begin("stubborn", memory_mb=300); x, got = self.behind("run", "1"); j = f"{g}/hebun-job.service"; self.assertEqual([open(f"{j}/{x}").read().strip() for x in ("memory.max", "memory.swap.max", "pids.max")], [str(300 << 20), "0", "512"]); self.ok("cancel"); x.join(10)

    def test_the_launcher_takes_two_numbers_only(self):
        for line in [x.replace(b"S", b"0" * 32) for x in (b"", b"10\n", b"10 100\n", b"0 100 S\n", b"10 63 S\n", b"10 4097 S\n", b"14401 100 S\n", b"10 100 S -p\n", b"10 100 S;id\n", b"-1 100 S\n", b"10 100 -p\n")]:
            s = socket.socket(socket.AF_UNIX); s.connect("/var/lib/hebun-launch.sock"); s.sendall(line); s.shutdown(socket.SHUT_WR); out = b""
            while part := s.recv(999): out += part
            self.assertIn(b"only SECONDS MB", out, line)


if __name__ == "__main__":
    unittest.main(verbosity=2)
