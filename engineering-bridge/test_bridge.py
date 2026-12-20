"""Real git repositories, real processes, a real terminal for the approval. Run: python3 engineering-bridge/test_bridge.py"""
import importlib.util, json, os, pty, subprocess, sys, tempfile, threading, time, unittest

sys.dont_write_bytecode = True  # the tests leave nothing in the work tree
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("bridge", os.environ.get("BRIDGE") or os.path.join(HERE, "bridge.py"))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
ME, PEER = b.machine() + "/claude", b.machine() + "/codex"
OTHER = "asus" if b.machine() == "mac" else "mac"


class Bridge(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.addCleanup(os.chdir, os.getcwd())
        self.addCleanup(setattr, b, "now", b.now)
        self.addCleanup(setattr, b, "SAFE", b.SAFE)
        b.SAFE = ("git diff --check", "python3 ok.py", "python3 bad.py", "python3 big.py", "python3 slow.py", "python3 loud.py", "npx --no-install eslint ")
        os.chdir(self.dir.name)
        self.sh("git init -q -b work . && git config user.email t@t && git config user.name t && git config commit.gpgsign false")
        self.put("ok.py", "print(1)"); self.put("bad.py", "raise SystemExit(3)")
        self.put("big.py", "import time; x = bytearray(300 * 1024 * 1024); time.sleep(20)")
        self.put("slow.py", "import subprocess, sys; subprocess.run([sys.executable, '-c', 'import os, time; open(\"pid\", \"w\").write(str(os.getpid())); time.sleep(30)'])")
        self.put(".gitignore", "pid\n")
        self.put("engineering-bridge/TASK-CONTRACT.md", "THE RULES")
        self.sh("git add . && git commit -qm base")
        self.base = self.sh("git rev-parse HEAD")

    def sh(self, c):
        return subprocess.run(c, shell=True, check=True, capture_output=True, text=True).stdout.strip()

    def put(self, p, s):
        os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
        with open(p, "w") as f:
            f.write(s)

    def task(self, i="EB-001", goal="Do it", drop=(), **over):
        t = {"id": i, "owner": ME, "reviewer": PEER, "branch": "work", "base": self.base, "paths": ["out/"], "cwd": ".",
             "commands": ["python3 ok.py"], "minutes": 5, "memory_mb": 200, "needs_approval": [], **over}
        head = "\n".join(f"{k}: {json.dumps(v) if isinstance(v, (list, int)) else v}" for k, v in t.items() if k not in drop)
        self.put(f"engineering-bridge/tasks/{i}.md", f"---\n{head}\n---\n## Hedef\n{goal}\n## Kabul\nx\n## Kapsam dışı\ny\n## Devir\n\n## İnceleme\n")

    def ok(self, *a, who=ME):
        return self.call(a, who, 0)

    def no(self, why, *a, who=ME):
        self.assertIn(why, self.call(a, who, 1))

    def call(self, a, who, rc):
        import contextlib, io
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            got = b.main([*a, "--as", who])
        self.assertEqual(got, rc, out.getvalue())
        return out.getvalue()

    def kinds(self):
        return [e["event"] for e in b.events()]

    def commit(self):
        self.put("out/a", "1"); self.sh("git add out engineering-bridge && git commit -qm w")

    def approve(self, typed, i="EB-001"):
        pid, fd = pty.fork()
        if pid == 0:
            os._exit(b.main(["approve", i]))
        seen = b""
        while b"> " not in seen:
            seen += os.read(fd, 1024)
        os.write(fd, typed.encode() + b"\n")
        with __import__("contextlib").suppress(OSError):
            while os.read(fd, 1024):
                pass
        os.close(fd)
        return os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1])

    def judge(self, verdict):
        code = self.ok("brief", "EB-001", who=PEER).split()[-1]
        return self.ok("review", "EB-001", verdict, "--brief", code, who=PEER)

    def test_review_needs_the_contract(self):
        self.task(); self.ok("start", "EB-001"); self.commit(); self.ok("run", "EB-001", "1"); self.ok("finish", "EB-001")
        self.no("read `brief` first", "review", "EB-001", "PASS", who=PEER)
        self.no("read `brief` first", "review", "EB-001", "PASS", "--brief", "0" * 12, who=PEER)
        text = self.ok("brief", "EB-001", who=PEER)
        for part in ("THE RULES", "## Hedef", "'engineering-bridge/tasks/EB-001.md']", "out/a"):
            self.assertIn(part, text)
        self.put("engineering-bridge/TASK-CONTRACT.md", "other rules")
        self.no("read `brief` first", "review", "EB-001", "PASS", "--brief", text.split()[-1], who=PEER)
        self.put("engineering-bridge/TASK-CONTRACT.md", "THE RULES"); self.judge("PASS")

    def test_full_path(self):
        self.task(); self.ok("start", "EB-001"); self.commit(); self.ok("run", "EB-001", "1"); self.ok("finish", "EB-001")
        self.judge("PASS")
        self.assertEqual(self.kinds(), ["started", "run", "ran", "review", "done"])
        self.assertTrue(all(e["by"] and e["at"] and e["machine"] for e in b.events()))

    def test_contract_refusals(self):
        for why, over in [("never main", {"branch": "main"}), ("other agent", {"reviewer": ME}), ("minutes", {"minutes": 241}),
                          ("memory_mb", {"memory_mb": 8192}), ("full commit", {"base": "abc"}), ("path not allowed", {"paths": ["../x"]}),
                          ("path not allowed", {"paths": ["/etc/"]}), ("whole repository", {"paths": ["."]}), ("must not be empty", {"paths": []}),
                          ("protected", {"paths": [".github/"]}), ("protected", {"paths": ["engineering-bridge/"]}), ("protected", {"paths": ["apps/"]}),
                          ("safe list", {"commands": ["npm ci"]}), ("safe list", {"commands": ["npx --no-install eslint -o out.txt ."]}),
                          ("safe list", {"commands": ["npx --no-install eslint . --fix"]}), ("shell syntax", {"commands": ["python3 ok.py; id"]}),
                          ("missing fields", {"drop": ["memory_mb"]}), ("unknown", {"extra": "1"}), ("secret", {"goal": "use sk-ant-abc"}),
                          ("missing or empty", {"goal": ""})]:
            with self.subTest(over):
                self.task(**over); self.no(why, "check", "EB-001")
        self.no("task id", "check", "../../x")

    def test_never_even_if_approved(self):
        for c in ["git push origin work", "gh pr merge 1", "vercel deploy", "sudo ls", "npm run platform:migrate", "ssh asus-ai ls", "cat .env.local",
                  "systemctl restart x", "service nginx restart", "apt-get install x", "npx drizzle-kit up"]:
            with self.subTest(c):
                self.task(commands=[c], needs_approval=[c]); self.no("never allowed", "check", "EB-001")

    def test_authorization(self):
        self.task(); self.no("only", "start", "EB-001", who=PEER); self.no("--as", "start", "EB-001", who="root"); self.no("--as", "start", "EB-001", who="human")
        self.task(owner=OTHER + "/claude"); self.no("this machine", "start", "EB-001", who=OTHER + "/claude")
        self.task(); self.ok("start", "EB-001")
        self.no("belongs to", "run", "EB-001", "1", who=PEER); self.no("not in review", "review", "EB-001", "PASS", who=PEER)
        self.no("command number", "run", "EB-001", "2"); self.commit(); self.ok("run", "EB-001", "1"); self.ok("finish", "EB-001")
        self.no("only", "review", "EB-001", "PASS")

    def test_duplicates(self):
        self.task(); self.ok("start", "EB-001"); self.no("already used", "start", "EB-001")
        self.sh("git add engineering-bridge && git commit -qm t"); self.base = self.sh("git rev-parse HEAD")
        self.task("EB-002", goal="Other"); self.no("on this branch", "start", "EB-002")
        self.sh("git add engineering-bridge && git commit -qm u"); self.base = self.sh("git rev-parse HEAD")
        self.sh("git switch -qc two"); self.task("EB-003", goal=" do  IT ", branch="two"); self.no("duplicate of EB-001", "start", "EB-003")
        self.ok("cancel", "EB-001"); self.ok("start", "EB-003")

    def test_parallel_start_has_one_winner(self):
        self.task(commands=["git diff --check"]); cmd = [sys.executable, b.__file__, "start", "EB-001", "--as", ME]
        ps = [subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for _ in range(8)]
        self.assertEqual(sorted(p.wait() for p in ps), [0] + [1] * 7); self.assertEqual(self.kinds(), ["started"])

    def test_human_approval(self):
        self.task(commands=["python3 -c 1"], needs_approval=["python3 -c 1"])
        self.no("approval is missing", "start", "EB-001")
        r = subprocess.run([sys.executable, b.__file__, "approve", "EB-001"], stdin=subprocess.DEVNULL, capture_output=True, text=True, start_new_session=True)
        self.assertEqual(r.returncode, 1); self.assertIn("person at a terminal", r.stderr)
        self.assertEqual(self.approve("yes"), 1); self.no("approval is missing", "start", "EB-001")
        self.assertEqual(self.approve("onay EB-001"), 0)
        self.task(commands=["python3 -c 1"], needs_approval=["python3 -c 1"], minutes=200); self.no("another version", "start", "EB-001")
        self.task(commands=["python3 -c 1"], needs_approval=["python3 -c 1"])
        real = time.time; b.now = lambda: real() + 25 * 3600; self.no("expired", "start", "EB-001")
        b.now = real; self.ok("start", "EB-001"); self.ok("run", "EB-001", "1")

    def gone(self):
        pid = int(open("pid").read())
        for _ in range(50):
            if subprocess.run(["ps", "-p", str(pid)], capture_output=True).returncode:
                return True
            time.sleep(0.1)
        return False

    def test_timeout_kills_the_whole_group(self):
        self.task(commands=["python3 slow.py"], minutes=1); real = time.time
        b.now = lambda: real() - 57; self.ok("start", "EB-001"); b.now = real
        self.no("timeout", "run", "EB-001", "1"); self.assertTrue(self.gone()); self.assertEqual(self.kinds()[-1], "blocked")

    def test_expired_task_frees_the_branch_after_a_crash(self):
        self.task(minutes=1); real = time.time; b.now = lambda: real() - 61; self.ok("start", "EB-001"); b.now = real
        self.no("blocked", "run", "EB-001", "1"); self.no("blocked", "finish", "EB-001")
        self.sh("git add engineering-bridge && git commit -qm t"); self.base = self.sh("git rev-parse HEAD")
        self.task("EB-002"); self.ok("start", "EB-002")

    def test_memory_limit(self):
        self.task(commands=["python3 big.py"], memory_mb=100); self.ok("start", "EB-001")
        self.no("memory", "run", "EB-001", "1"); self.assertEqual(self.kinds()[-1], "blocked")

    def test_three_failures_block(self):
        self.task(commands=["python3 bad.py"]); self.ok("start", "EB-001")
        for _ in range(3):
            self.no("exit 3", "run", "EB-001", "1")
        self.no("blocked", "run", "EB-001", "1")

    def test_cancel_stops_a_running_command_and_only_one_runs(self):
        self.task(commands=["python3 slow.py"]); self.ok("start", "EB-001")
        p = subprocess.Popen([sys.executable, "-c", f"import importlib.util as u;s=u.spec_from_file_location('b',{b.__file__!r});m=u.module_from_spec(s);s.loader.exec_module(m);m.SAFE=('python3 slow.py',);raise SystemExit(m.main(['run','EB-001','1','--as',{ME!r}]))"],
                             stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
        for _ in range(100):
            if os.path.exists("pid") and os.path.getsize("pid"):
                break
            time.sleep(0.1)
        self.no("one at a time", "run", "EB-001", "1"); self.ok("cancel", "EB-001", who="human")
        self.assertIn("cancelled", p.communicate(timeout=15)[1]); self.assertTrue(self.gone())
        self.no("already cancelled", "cancel", "EB-001"); self.no("cancelled", "finish", "EB-001")
        self.assertNotIn("blocked", self.kinds())

    def test_damaged_file_can_still_be_cancelled(self):
        self.task(); self.ok("start", "EB-001"); self.task(minutes=999); self.no("minutes", "run", "EB-001", "1")
        self.ok("status", "EB-001"); self.ok("cancel", "EB-001", who="human"); self.assertEqual(self.kinds()[-1], "cancelled")

    def test_machine_is_checked_after_the_start(self):
        self.addCleanup(setattr, b, "machine", b.machine)
        self.task(commands=["python3 -c 1"], needs_approval=["python3 -c 1"]); real = b.machine
        self.assertEqual(self.approve("onay EB-001"), 0); b.machine = lambda: OTHER
        self.assertFalse(b.approved(b.load("EB-001"), b.events())); b.machine = real
        self.ok("start", "EB-001"); b.machine = lambda: OTHER; self.no("this machine", "run", "EB-001", "1"); self.no("this machine", "finish", "EB-001")

    def test_finish_waits_for_no_running_command_and_final_states_stand(self):
        self.task(); self.ok("start", "EB-001"); self.commit(); self.ok("run", "EB-001", "1")
        with b.lock("run.lock"):
            self.no("one at a time", "finish", "EB-001")
        self.ok("finish", "EB-001"); self.judge("PASS")
        with b.lock("audit.lock"):
            b.record("blocked", b.load("EB-001"), ME)
        self.assertIn("done", self.ok("status", "EB-001"))

    def test_output_limit_also_after_a_fast_exit(self):
        self.addCleanup(setattr, b, "MAX_LOG", b.MAX_LOG); b.MAX_LOG = 1000
        self.addCleanup(setattr, b, "usage_mb", b.usage_mb); b.usage_mb = lambda g: 0  # ends between two polls
        self.put("loud.py", "import time; time.sleep(0.05); print('x' * 5000)"); self.sh("git add . && git commit -qm l"); self.base = self.sh("git rev-parse HEAD")
        self.task(commands=["python3 loud.py"]); self.ok("start", "EB-001"); self.no("output", "run", "EB-001", "1")

    def test_scope(self):
        self.task(); self.ok("start", "EB-001"); os.symlink("ok.py", "AGENTS.md"); self.commit(); self.ok("run", "EB-001", "1"); self.ok("status", "EB-001")
        self.put("ok.py", "print(2)"); self.no("outside", "run", "EB-001", "1"); self.sh("git checkout -q ok.py")
        self.put("stray", ""); self.no("outside", "finish", "EB-001"); os.remove("stray")
        self.sh("git mv bad.py out/bad.py"); self.no("outside", "finish", "EB-001"); self.sh("git mv out/bad.py bad.py")
        self.sh("git add AGENTS.md"); self.no("AGENTS.md", "finish", "EB-001"); self.sh("git rm -q --cached AGENTS.md")
        self.put("out/b", ""); self.no("commit the work", "finish", "EB-001"); os.remove("out/b"); self.ok("finish", "EB-001")

    def test_contract_is_frozen_and_tests_are_required(self):
        self.task(); self.ok("start", "EB-001"); self.commit(); self.no("did not pass", "finish", "EB-001")
        self.task(paths=["out/", "more/"]); self.no("contract changed", "run", "EB-001", "1")

    def test_review_is_bound_to_the_commit(self):
        self.task(); self.ok("start", "EB-001"); self.commit(); self.ok("run", "EB-001", "1"); self.ok("finish", "EB-001")
        self.put("out/c", ""); self.sh("git add out && git commit -qm late"); self.no("HEAD moved", "review", "EB-001", "PASS", who=PEER)
        self.sh("git reset -q --hard HEAD~1"); self.judge("FAIL"); self.assertEqual(self.kinds()[-1], "blocked")

    def test_audit_tampering_stops_everything(self):
        self.task(); self.ok("start", "EB-001"); self.ok("run", "EB-001", "1"); p = os.path.join(b.state_dir(), "audit.jsonl")
        lines = open(p).read().splitlines(True)
        for bad in ["".join(lines).replace('"code": 0', '"code": 1'), "".join(lines[1:]), "".join(lines) + "x\n"]:
            self.put(p, bad); self.no("audit log is broken", "audit"); self.no("audit log is broken", "run", "EB-001", "1")
        self.put(p, "".join(lines)); self.ok("audit")

    def test_environment_is_not_passed_on(self):
        os.environ["DATABASE_URL"] = "x"; self.addCleanup(os.environ.pop, "DATABASE_URL")
        self.put("ok.py", "import os; raise SystemExit('DATABASE_URL' in os.environ)"); self.sh("git add . && git commit -qm e"); self.base = self.sh("git rev-parse HEAD")
        self.task(); self.ok("start", "EB-001"); self.ok("run", "EB-001", "1")


if __name__ == "__main__":
    unittest.main()
