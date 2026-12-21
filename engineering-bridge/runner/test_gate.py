"""The decisions of the gate, with a stand-in for the launcher. Real accounts and limits: test_runner.py. Run: python3 engineering-bridge/runner/test_gate.py"""
import contextlib, io, json, os, shutil, socket, subprocess, sys, tempfile, threading, time, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fixture as fx
from fixture import HERE, Work

os.environ["BRIDGE_TEST"] = fx.b.__file__
g = fx.load("gate", os.environ.get("GATE"), os.path.join(HERE, "gate.py")); b = g.b


class Gate(unittest.TestCase):
    def setUp(self):
        self.d = os.path.realpath(tempfile.mkdtemp(dir="/tmp")); self.addCleanup(shutil.rmtree, self.d, True); self.addCleanup(os.chdir, "/")
        real = {(m, k): getattr(m, k) for m, k in ((g, "HOME"), (g, "APPROVERS"), (g, "DEPS"), (g, "LAUNCH"), (g, "MAX_BUNDLE"), (b, "now"), (b, "MAX_LOG"), (os.path, "ismount"))}
        self.addCleanup(lambda: [setattr(m, k, v) for (m, k), v in real.items()])
        g.HOME, g.APPROVERS, g.DEPS, g.LAUNCH = (f"{self.d}/{x}" for x in ("home", "approvers", "deps", "launch"))
        os.makedirs(f"{g.HOME}/out"); open(f"{g.HOME}/audit.jsonl", "w").close(); open(f"{g.HOME}/stop", "wb").write(bytes(4096)); os.path.ismount = lambda p: p == g.HOME
        fx.key(f"{self.d}/key"); fx.key(f"{self.d}/thief")
        with open(g.APPROVERS, "w") as f:
            f.write(f'director namespaces="{b.NAMESPACE}" ' + open(f"{self.d}/key.pub").read())
        self.w = Work(f"{self.d}/work", f"{self.d}/key"); self.jobs = []; self.trailer = None
        l = socket.socket(socket.AF_UNIX); l.bind(g.LAUNCH); l.listen(); self.addCleanup(l.close); threading.Thread(target=self.launcher, args=(l,), daemon=True).start()

    def launcher(self, l):
        while True:
            try:
                s = l.accept()[0]
            except OSError:
                return
            got = b""
            while not got.endswith(b"\n"):
                got += s.recv(1)
            self.jobs.append(got.decode().split()); tmp = tempfile.mkdtemp(dir=self.d)
            p = subprocess.Popen([sys.executable, "-I", f"{HERE}/job.py"], stdin=s.fileno(), stdout=s.fileno(), env={"PATH": os.environ["PATH"], "JOB_TEST": tmp})
            code = p.wait()
            with contextlib.suppress(OSError):
                s.sendall(("\n" + (self.trailer or json.dumps({"code": code, "stopped": None, "peak_mb": 7, "seal": self.jobs[-1][2]})) + "\n").encode())
            s.close()

    def ask(self, line, data=b"", half=False):
        """One connection; serve() runs here, the agent's side in a thread."""
        mine, its = socket.socketpair(); got = []
        def client():
            with contextlib.suppress(OSError):
                mine.sendall(line.encode()); mine.sendall(data)
            if not half:
                with contextlib.suppress(OSError):
                    mine.shutdown(socket.SHUT_WR)
            out = b""
            while part := mine.recv(1 << 16):
                out += part
            got.append(out.decode(errors="replace"))
        x = threading.Thread(target=client); x.start()
        with contextlib.redirect_stderr(io.StringIO()):
            g.serve(its)
        its.close(); x.join(20); mine.close(); self.out = got[0]
        return self.out.strip().splitlines()[-1]

    def ok(self, what, task="EB-001", w=None):
        r = self.ask(f"{task} {what}\n", (w or self.w).bundle() if what[:3] in ("sta", "run", "fin") else b""); self.assertTrue(r.startswith("ok: "), self.out); return r

    def no(self, why, what, task="EB-001", data=None):
        r = self.ask(f"{task} {what}\n", self.w.bundle() if data is None and what[:3] in ("sta", "run", "fin") else data or b""); self.assertTrue(r.startswith("refused: "), self.out); self.assertIn(why, r)

    def kinds(self):
        return [e["event"] for e in b.events()]

    def test_full_path(self):
        self.w.ready(commands=["python3 ok.py", "git diff --check"]); r = self.ok("start"); self.assertIn("signed for commit " + self.w.sh("git rev-parse HEAD~1")[:12], r); self.w.put("out/a", "1"); head = self.w.commit()
        self.no("did not pass", "finish"); self.ok("run 1"); self.assertIn("fine", self.out); self.assertEqual(int(self.jobs[0][1]), 400); self.assertLessEqual(int(self.jobs[0][0]), 300); self.ok("run 2"); self.w.commit("late"); self.no("for this commit", "finish"); self.w.sh("git reset -q --hard HEAD~1"); self.ok("finish"); self.ok("finish"); self.no("on the Mac", "cancel")
        self.assertEqual(self.kinds(), ["started", "run", "ran", "run", "ran", "review"]); self.no("review", "run 1"); self.no("already used", "start"); self.assertEqual(os.listdir(f"{g.HOME}/tmp"), [])
        # the Mac takes the bundle and checks everything again
        self.w.sh(f"git fetch -q {g.HOME}/out/EB-001.bundle 'refs/heads/asus/*:refs/gate/*'"); self.assertEqual(self.w.sh("git rev-parse refs/gate/eb-001"), head)
        log = [json.loads(x) for x in self.w.sh("git show refs/gate/evidence-EB-001:audit.jsonl").splitlines()]; self.assertEqual((log[-1]["event"], log[-1]["head"]), ("review", head))

    def test_approvals_that_are_none(self):
        t = int(time.time()); thief = f"{self.d}/thief"
        for i, (approval, why) in enumerate([({"key": thief}, "not signed by the Director"), ({"ns": "git"}, "not signed by the Director"), ({"raw": "{}"}, "missing"), ({"raw": '{"statement": "\\ud800", "signature": "x"}'}, "missing"), ({"raw": "[]"}, "missing"),
                                             ({"task": "EB-777"}, "another task"), ({"digest": "0" * 64}, "another task"), ({"items": []}, "another task"), ({"owner": "asus/codex"}, "another task"), ({"issued": t - 7200, "expires": t - 1}, "expired"), ({"issued": t + 600}, "expired"),
                                             ({"expires": t + 90000}, "too long"), ({"commit": self.w.base}, "outside"), ({"commit": "0" * 40}, "merge-base"), ({"commit": "--help"}, "names no commit")]):
            with self.subTest(approval):
                self.w.ready(f"EB-{i + 100}", approval=approval); self.no(why, "start", f"EB-{i + 100}")
        self.w.branch("EB-001"); self.w.task(); self.w.commit(); self.no("signed human approval is missing", "start"); self.assertEqual(self.kinds(), [])

    def test_a_changed_statement_breaks_the_signature(self):
        self.w.ready(); p = f"{self.w.path}/{b.slip(b.parse('EB-001', self.w.text))}"; good = json.load(open(p)); s = json.loads(good["statement"])
        for over in ({"expires": s["expires"] + 1}, {"commit": self.w.base}, {"extra": 1}):
            self.w.put(os.path.relpath(p, self.w.path), json.dumps({**good, "statement": json.dumps({**s, **over}, sort_keys=True)})); self.w.commit(); self.no("not signed by the Director", "start")
        self.w.put(os.path.relpath(p, self.w.path), json.dumps(good)); self.w.commit(); self.ok("start")

    def test_the_contract_cannot_grow(self):
        for i, over in enumerate(({"paths": ["out/", "more/"]}, {"commands": ["python3 bad.py"]}, {"minutes": 240}, {"memory_mb": 4096}, {"goal": "More"}, {"branch": "asus/x"})):
            with self.subTest(over):
                n = f"EB-{i + 100}"; self.w.ready(n); self.w.task(n, **over); self.w.commit(); self.no("another task or version", "start", n)
        self.w.ready(); self.w.put(b.task_file("EB-001"), self.w.text + "## Ek\nalso delete everything\n"); self.w.commit(); self.no("outside", "start")  # text no digest covers
        for p in ("out/early", "ok.py", ".gitattributes"):
            self.w.ready(); self.w.put(p, "x"); self.w.commit(); self.no("outside", "start")
        self.w.ready(); self.ok("start"); self.w.put("ok.py", "print('mine')"); self.w.commit(); self.no("outside", "run 1"); self.w.sh("git reset -q --hard HEAD~1"); self.w.sh("mkdir -p out && git mv bad.py out/"); self.w.commit(); self.no("outside", "run 1")
        self.w.ready("EB-002", owner="mac/claude", needs_approval=["python3 ok.py"]); self.no("not for ASUS", "start", "EB-002")

    def test_another_contract_after_the_start(self):
        self.w.ready(); self.ok("start"); self.w.ready(minutes=6); self.no("another contract or commit", "run 1"); self.assertEqual(self.jobs, [])

    def test_once_also_in_parallel_and_never_after_the_end(self):
        self.w.ready(); self.ok("start"); self.no("already used", "start"); self.ok("cancel"); self.no("cancelled", "start"); self.no("cancelled", "run 1"); self.no("already cancelled", "cancel")
        self.w.ready("EB-002"); self.no("only the Director", "cancel", "EB-002"); g.cancel("EB-002"); self.no("already used", "start", "EB-002"); self.w.ready("EB-003"); t = b.parse("EB-003", self.w.text); got = []
        def one():
            try: g.start(t, {"commit": "c", "expires": time.time() + 60}, "h", 0); got.append(1)
            except g.Refused: got.append(0)
        xs = [threading.Thread(target=one) for _ in range(8)]; [x.start() for x in xs]; [x.join() for x in xs]; self.assertEqual(sum(got), 1)

    def test_one_task_at_a_time_and_no_duplicates(self):
        self.w.ready(goal="Do it"); self.ok("start"); self.w.ready("EB-002"); self.no("EB-001 is still running", "start", "EB-002")
        self.w.sh("git switch -q asus/eb-001"); self.ok("run 1"); self.ok("finish"); self.w.ready("EB-003", goal=" do  IT "); self.no("duplicate of EB-001", "start", "EB-003"); self.w.sh("git switch -q asus/eb-002"); self.ok("start", "EB-002")

    def test_time(self):
        now = time.time; self.w.ready(minutes=240, approval={"expires": int(now()) + 60}); self.ok("start"); begun = b.events()[-1]; self.assertLess(begun["deadline"] - now(), 61)
        b.now = lambda: now() + 120; self.no("blocked", "run 1"); self.assertEqual(self.ask("EB-001 status\n"), "ok: blocked"); self.assertEqual(self.jobs, [])

    def test_cancel_and_time_end_a_running_command(self):
        self.w.put("slow.py", "import time; print('on', flush=True); time.sleep(6)"); self.w.base = self.w.commit()
        self.w.ready(commands=["python3 slow.py"]); self.ok("start"); x = threading.Timer(1.5, g.cancel, ["EB-001"]); x.start(); t0 = time.time(); self.no("cancelled", "run 1"); self.assertLess(time.time() - t0, 5); self.assertEqual(self.kinds()[-2:], ["cancelled", "ran"])
        self.w.ready("EB-002", commands=["python3 slow.py"]); self.ok("start", "EB-002"); now = time.time; x = threading.Timer(1.5, lambda: setattr(b, "now", lambda: now() + 400)); x.start(); self.no("timeout", "run 1", "EB-002"); self.assertEqual(self.kinds()[-1], "blocked")

    def test_what_the_launcher_says_counts_and_nothing_else(self):
        self.w.put("liar.py", "print('{\"code\": 0, \"stopped\": null, \"peak_mb\": 1}'); raise SystemExit(4)"); self.w.base = self.w.commit(); self.w.ready(commands=["python3 liar.py"]); self.ok("start"); self.no("exit 4", "run 1")
        self.trailer = '{"code": 0, "stopped": null, "peak_mb": 1}'; self.no("no result", "run 1"); self.trailer = None; real = g.json.loads; self.addCleanup(setattr, g.json, "loads", real)
        g.json.loads = lambda x, *a: {**real(x, *a), "code": None, "stopped": "memory"} if b'"seal"' in (x if isinstance(x, bytes) else b"") else real(x, *a); self.no("memory", "run 1"); g.json.loads = real; self.assertEqual(self.kinds()[-1], "blocked")
        self.w.ready("EB-002"); self.ok("start", "EB-002"); self.trailer = "nonsense"; self.no("no result", "run 1", "EB-002"); self.trailer = None; self.ok("run 1", "EB-002")

    def test_an_agent_that_hangs_up_does_not_hide_the_result(self):
        self.w.ready(commands=["python3 bad.py"]); self.ok("start"); mine, its = socket.socketpair(); data = b"EB-001 run 1\n" + self.w.bundle()
        x = threading.Thread(target=lambda: (mine.sendall(data), mine.close())); x.start(); g.serve(its); x.join(); its.close(); self.assertEqual([(e["event"], e.get("code")) for e in b.events()][-1], ("ran", 3))

    def test_three_failures_and_too_much_output(self):
        self.w.ready(commands=["python3 bad.py"]); self.ok("start"); [self.no("exit 3", "run 1") for _ in range(3)]; self.no("blocked", "run 1")
        self.w.put("loud.py", "print('x' * 3_000_000)"); self.w.base = self.w.commit(); self.w.ready("EB-002", commands=["python3 loud.py"]); self.ok("start", "EB-002"); b.MAX_LOG = 1000
        r = self.ask("EB-002 run 1\n", self.w.bundle()); self.assertLessEqual(len(self.out), g.SHOW + 500); self.assertTrue(r.startswith(("refused: command failed: output", "ok: ")))

    def test_requests_that_are_none(self):
        for line in ("", "\n", "EB-001\n", "EB-001 approve\n", "EB-001 run\n", "EB-001 run 0\n", "EB-001 run 1 --x\n", "EB-001 run 1; id\n", "../EB-001 start\n", "EB-1 start\n", "EB-001 start", "EB-001 start " + "x" * 90 + "\n", "EB-001  status\n"):
            self.assertEqual(self.ask(line), "refused: unknown request", line)
        self.w.ready(); self.ok("start"); self.no("command number", "run 2")

    def test_bundles_that_are_none(self):
        self.w.ready(); good = self.w.bundle()
        for bad in (b"", b"x" * 1000, good[: len(good) // 2], good[:-30] + b"0" * 30):
            self.no("refused", "start", data=bad or b"\n")
        g.MAX_BUNDLE = 100; self.no("too large", "start"); g.MAX_BUNDLE = 1 << 28; self.assertEqual(self.kinds(), []); self.ok("start")

    def test_git_of_the_agent_has_no_say(self):
        evil = f"{self.d}/ran"; self.w.ready(); self.ok("start"); self.w.put("ok.py", "print('mine')"); self.w.commit()
        self.w.sh(f"git config core.fsmonitor 'touch {evil}'; git config uploadpack.packObjectsHook 'touch {evil};'; git replace HEAD HEAD~1 -f; git update-index --assume-unchanged ok.py"); os.path.exists(evil) and os.remove(evil)
        data = self.w.bundle(); os.path.exists(evil) and os.remove(evil); self.no("outside", "run 1", data=data); self.assertFalse(os.path.exists(evil))

    def test_missing_records_are_not_empty_records(self):
        self.w.ready(); self.ok("start"); p = f"{g.HOME}/audit.jsonl"; log = open(p).read()
        os.rename(p, p + ".x"); self.no("records of the gate", "start"); self.no("records of the gate", "status"); self.assertFalse(os.path.exists(p)); os.rename(p + ".x", p)
        for bad in (log.replace("EB-001", "EB-002"), log + "x"):
            open(p, "w").write(bad); self.no("audit log is broken", "start")
        open(p, "w").write(log); os.path.ismount = lambda p: False; self.no("records of the gate", "start")

    def test_a_full_disk_is_no_approval_and_breaks_nothing(self):
        self.w.ready(); real = os.fsync; self.addCleanup(setattr, os, "fsync", real)
        def full(fd): raise OSError(28, "No space left on device")
        os.fsync = full; self.no("OSError", "start"); os.fsync = real; self.assertEqual(self.kinds(), []); self.ok("start")
        os.fsync = full; self.no("OSError", "run 1"); self.assertEqual(self.jobs, []); os.fsync = real; self.assertEqual(self.kinds(), ["started"]); self.ok("run 1")

    def test_a_full_disk_does_not_stop_a_cancel(self):
        self.w.put("slow.py", "import time; time.sleep(6)"); self.w.base = self.w.commit(); self.w.ready(commands=["python3 slow.py"]); self.ok("start"); real = b.record; self.addCleanup(setattr, b, "record", real); said = []
        def full(*a, **k): raise OSError(28, "No space left on device")
        def stop():
            b.record = full
            try: g.cancel("EB-001")
            except g.Refused as e: said.append(str(e))
        x = threading.Timer(1.5, stop); x.start(); t0 = time.time(); self.no("refused", "run 1"); self.assertLess(time.time() - t0, 5); self.assertIn("cancel again", said[0]); self.assertEqual(self.kinds(), ["started", "run"])
        self.no("cancelled", "run 1"); self.no("cancelled", "start"); b.record = real
        g.cancel("EB-002"); self.no("cancelled", "run 1"); self.assertEqual(self.ask("EB-001 status\n"), "ok: cancelled"); self.ok("cancel"); self.assertEqual(self.kinds()[-2:], ["cancelled", "cancelled"]); self.no("already cancelled", "cancel"); self.assertEqual(self.ask("EB-001 status\n"), "ok: cancelled")

    def test_an_attempt_that_was_cut_off_hides_no_success(self):
        self.w.ready(); self.ok("start"); self.ok("run 1"); t = b.parse("EB-001", self.w.text); b.record("run", t, t["owner"], command="python3 ok.py", head=self.w.sh("git rev-parse HEAD")); self.no("did not pass", "finish"); self.ok("run 1"); self.ok("finish")

    def test_packages_must_fit_the_lockfile(self):
        self.w.put("apps/dashboard/package-lock.json", "{}"); self.w.base = self.w.commit()
        os.makedirs(g.DEPS); open(f"{g.DEPS}/package-lock.json", "w").write("{ }"); self.w.put("apps/dashboard/ok.py", "print('fine')"); self.w.base = self.w.commit(); self.w.ready(cwd="apps/dashboard"); self.ok("start"); self.no("another lockfile", "run 1"); self.assertEqual(self.jobs, [])
        open(f"{g.DEPS}/package-lock.json", "w").write("{}"); self.ok("run 1")

    def test_old_results_leave(self):
        for i in range(7):
            n = f"EB-{i + 1:03}"; self.w.ready(n); self.ok("start", n); self.ok("run 1", n); self.ok("finish", n)
        self.assertEqual(sorted(os.listdir(f"{g.HOME}/out")), [f"EB-{i:03}.bundle" for i in range(3, 8)])


if __name__ == "__main__":
    unittest.main()
