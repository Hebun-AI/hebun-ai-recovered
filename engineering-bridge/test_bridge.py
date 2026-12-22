"""Real git repositories, real processes, a real terminal for the approval. Run: python3 engineering-bridge/test_bridge.py"""
import importlib.util, json, os, pty, shutil, subprocess, sys, tempfile, threading, time, unittest

sys.dont_write_bytecode = True  # the tests leave nothing in the work tree
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("bridge", os.environ.get("BRIDGE") or os.path.join(HERE, "bridge.py"))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
b.machine = lambda: "mac"  # the rules of a local task, also when this file runs on ASUS
ME, PEER, SECOND, OTHER = "mac/claude", "mac/claude-reviewer", "mac/codex", "asus"


def boot(*a):
    """The same module in a process of its own."""
    return [sys.executable, "-c", f"import importlib.util as u;s=u.spec_from_file_location('b',{b.__file__!r});m=u.module_from_spec(s);s.loader.exec_module(m);m.machine=lambda:'mac';m.SAFE={b.SAFE!r};raise SystemExit(m.main({list(a)!r}))"]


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
        self.put("big.py", "import time; x, end = bytearray(300 << 20), time.time() + 20\nwhile time.time() < end: x[::4096] = bytes([int(time.time()) % 255 + 1]) * len(x[::4096])")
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

    def approve(self, typed, i="EB-001", pw="right words"):
        pid, fd = pty.fork()
        if pid == 0:
            os._exit(b.main(["approve", i]))
        seen, sent = b"", []
        with __import__("contextlib").suppress(OSError):
            while part := os.read(fd, 1024):
                seen += part
                for ask, text in ((b"> ", typed), (b"passphrase", pw)):
                    if ask in seen and ask not in sent:
                        sent.append(ask); self.shown = seen.decode(); os.write(fd, text.encode() + b"\n")
        os.close(fd)
        return os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1])

    def judge(self, verdict):
        code = self.ok("brief", "EB-001", who=PEER).split()[-1]
        return self.ok("review", "EB-001", verdict, "--brief", code, "--report", self.report(code, verdict), who=PEER)

    def report(self, code, verdict="PASS", p0=0, p1=0, head=None, more="Read it all.", i="EB-001"):
        """A review as TASK-CONTRACT.md asks for it, kept outside the work tree."""
        d = tempfile.mkdtemp(); self.addCleanup(shutil.rmtree, d, True)
        with open(os.path.join(d, "r.md"), "w") as f:
            f.write(f"Commit: {head or b.tip(b.load(i))}\nBrief: {code}\nVerdict: {verdict}\nOpen P0: {p0}\nOpen P1: {p1}\n\n{more}\n")
        return f.name

    def in_review(self):
        self.task(); self.ok("start", "EB-001"); self.commit(); self.ok("run", "EB-001", "1"); self.ok("finish", "EB-001")
        return self.ok("brief", "EB-001", who=PEER).split()[-1]

    def test_a_pass_needs_a_report_without_open_findings(self):
        code = self.in_review(); go = lambda why, path, verdict="PASS": self.no(why, "review", "EB-001", verdict, "--brief", code, *(("--report", path) if path else ()), who=PEER)
        go("needs its written report", ""); go("cannot be read", "/nonexistent"); go("P0 or P1 is open", self.report(code, p1=1)); go("P0 or P1 is open", self.report(code, p0=1))
        go("another commit", self.report(code, head=self.base)); go("another brief", self.report("0" * 12)); go("disagree", self.report(code, "FAIL", p1=2)); go("disagree", self.report(code), "FAIL")
        go("must be numbers", self.report(code, p1="none")); [go("exactly one line", self.report(code, more=m)) for m in ("Open P1: 0", "Open P1: 2 remaining", "- Open P1: 2", "**Open P1**: 2", "open p1 = 2", "1. Open P1: 2", "Total Open P1: 2", "Open P1s: 2", "Verdict: FAIL, see below", "> Verdict: FAIL", "2) Verdict: FAIL")]; t0 = time.time(); go("too long", self.report(code, more="- \n" * 100000)); go("another commit", self.report(code, more="- \n" * 60000, head=self.base)); self.assertLess(time.time() - t0, 5); go("looks like a secret", self.report(code, more="sk-" + "ant-x"))
        self.assertEqual(b.status("EB-001", b.events())[0], "review"); self.assertFalse(os.path.exists(os.path.join(b.state_dir(), "reports")))
        self.ok("review", "EB-001", "FAIL", "--brief", code, "--report", self.report(code, "FAIL", p1=2), who=PEER); self.assertEqual(self.kinds()[-1], "blocked")

    def test_the_log_notices_a_changed_or_missing_report(self):
        code = self.in_review(); self.ok("review", "EB-001", "PASS", "--brief", code, "--report", self.report(code), who=PEER)
        kept = os.path.join(b.state_dir(), "reports", b.events()[-1]["report"] + ".md"); self.assertIn("log intact", self.ok("audit")); self.assertIn("report=", self.ok("audit"))
        self.assertEqual(self.sh("git status --porcelain"), "")  # the report is not in the branch
        with open(kept, "a") as f:
            f.write("later")
        self.no("missing or was changed", "audit"); os.remove(kept); self.no("missing or was changed", "audit")

    def test_the_reviewer_role_never_owns_and_codex_stays_possible(self):
        self.task(owner="mac/claude-reviewer", reviewer="mac/claude"); self.no("owner must be", "check", "EB-001")
        self.task(owner="mac/claude-reviewer", reviewer="mac/claude-reviewer"); self.no("owner must be", "check", "EB-001")
        self.task(reviewer="mac/claude-reviewer2"); self.no("reviewer must be", "check", "EB-001")
        for o in ("mac/claude", "asus/claude"):
            self.task(owner=o, reviewer="asus/claude-reviewer"); self.no("works on the Mac only", "check", "EB-001")
            self.task(owner=o, reviewer="mac/claude"); self.no("other agent", "check", "EB-001")
            for r in ("mac/claude-reviewer", "mac/codex"):
                self.task(owner=o, reviewer=r); self.ok("check", "EB-001")
        self.task()
        self.in_review(); self.no("only mac/claude-reviewer may", "review", "EB-001", "PASS", who=SECOND); self.no("--as", "cancel", "EB-001", who="mac/claude-reviewer2"); self.no("--as", "cancel", "EB-001", who="x" + PEER)
        self.ok("cancel", "EB-001", who="human"); self.sh("git add -A && git commit -q --allow-empty -m x")
        self.task("EB-002", base=self.sh("git rev-parse HEAD"), reviewer=SECOND); self.ok("start", "EB-002"); self.put("out/b", "2"); self.sh("git add -A && git commit -qm w2"); self.ok("run", "EB-002", "1"); self.ok("finish", "EB-002")
        code = self.ok("brief", "EB-002", who=SECOND).split()[-1]; self.no("only mac/codex may", "review", "EB-002", "PASS", "--brief", code, who=PEER)
        self.ok("review", "EB-002", "PASS", "--brief", code, "--report", self.report(code, i="EB-002"), who=SECOND); self.assertEqual(self.kinds()[-1], "done")

    def test_a_draft_for_asus_names_the_separate_claude_reviewer(self):
        with open(b.__file__) as f:
            self.assertIn("owner: asus/claude\\nreviewer: mac/claude-reviewer", f.read())

    def test_review_needs_the_contract(self):
        self.task(); self.ok("start", "EB-001"); self.commit(); self.ok("run", "EB-001", "1"); self.ok("finish", "EB-001")
        self.no("read `brief` first", "review", "EB-001", "PASS", who=PEER)
        self.no("read `brief` first", "review", "EB-001", "PASS", "--brief", "0" * 12, who=PEER)
        text = self.ok("brief", "EB-001", who=PEER)
        for part in ("THE RULES", "## Hedef", "'engineering-bridge/tasks/EB-001.md'", "out/a"):
            self.assertIn(part, text)
        self.put("engineering-bridge/TASK-CONTRACT.md", "other rules")
        self.no("read `brief` first", "review", "EB-001", "PASS", "--brief", text.split()[-1], who=PEER)
        self.put("engineering-bridge/TASK-CONTRACT.md", "THE RULES"); self.judge("PASS")

    def test_full_path(self):
        self.task(); self.ok("start", "EB-001"); self.commit(); self.ok("run", "EB-001", "1"); self.ok("finish", "EB-001")
        self.judge("PASS")
        self.assertEqual(self.kinds(), ["started", "run", "ran", "review", "done"])
        self.assertTrue(all(e["by"] and e["at"] and e["machine"] for e in b.events()))

    DRAFT = "## Hedef\nÖlç: tsc\n\n## Kabul\nSayı var\n\n## Kapsam dışı\nKod\n"
    SRC = "work-artifact/0f0e0d0c-0000-4000-8000-00000000000a@2"

    def take(self, i="EB-003", text=None, ref=None, why=None):
        import io
        self.addCleanup(setattr, sys, "stdin", sys.stdin); sys.stdin = io.StringIO(self.DRAFT if text is None else text)
        a = ("import", i, ref or self.SRC)
        return self.ok(*a, who="") if why is None else self.no(why, *a, who="")

    def fill(self, **f):
        p = "engineering-bridge/tasks/EB-003.md"; s = open(p, encoding="utf-8").read()
        for k, v in {"paths": '["out/"]', "commands": '["python3 ok.py"]', "minutes": "5", "memory_mb": "200", **f}.items():
            s = __import__("re").sub(rf"^{k}: .*$", lambda m: f"{k}: {v}", s, count=1, flags=8)
        self.put(p, s)

    def test_draft_becomes_a_task_word_for_word(self):
        self.take(); self.no("minutes must be", "check", "EB-003"); self.fill(); self.ok("check", "EB-003"); t = b.load("EB-003")
        self.assertIn(self.DRAFT.strip(), open(t["file"], encoding="utf-8").read()); self.assertEqual((t["owner"], t["branch"], t["source"].split(" ")[0]), ("asus/claude", "asus/eb-003", self.SRC))
        self.put(t["file"], open(t["file"], encoding="utf-8").read().replace("Ölç: tsc", "Sil: her şey")); self.no("not the approved draft", "check", "EB-003")
        self.take("EB-004", why="is already EB-003"); self.take(ref=self.SRC[:-1] + "3", why="exists")

    def test_drafts_that_are_not_a_task(self):
        for text in ("", "## Hedef\nx\n## Kabul\ny", self.DRAFT + "## Onay\nevet", "Merhaba\n" + self.DRAFT, "---\npaths: [\"a/\"]\n---\n" + self.DRAFT, self.DRAFT.replace("## Kabul", "### Kabul"),
                     self.DRAFT + "## Devir\nx", self.DRAFT + "# Kabul", self.DRAFT + "\x1b[2J", self.DRAFT + "sk-ant-x", self.DRAFT + "x" * 20000):
            with self.subTest(text[:40]):
                self.take(text=text, why="refused")
        for ref in ("work-artifact/x@1", self.SRC[:-2], self.SRC + " x", "https://x"):
            self.take(ref=ref, why="reference")

    def test_from_draft_to_asus_and_back(self):
        here = os.getcwd(); real = b.machine; self.addCleanup(setattr, b, "machine", real); as_ = lambda m: setattr(b, "machine", lambda: m); A, C = "asus/claude", PEER
        as_("mac"); self.take(); self.fill(); self.keys(); self.assertEqual(self.approve("onay EB-003", "EB-003"), 1); self.sh("git add engineering-bridge && git commit -qm task")
        self.assertEqual(self.approve("onay EB-003", "EB-003"), 0); [self.assertIn(x, self.shown) for x in (self.sh("git rev-parse HEAD"), "klasor .", "dal asus/eb-003", "out/", "python3 ok.py", self.SRC)]
        self.sh("git add engineering-bridge && git commit -qm approval"); self.no("this machine", "start", "EB-003", who=A)
        asus = self.dir.name + "-asus"; self.addCleanup(__import__("shutil").rmtree, asus, True)
        go = lambda src, spec, to: self.sh(f"git -C {to} fetch -q {src} '{spec}'")
        self.sh(f"git init -q -b unborn {asus} && cd {asus} && git config user.email a@a && git config user.name a && git config commit.gpgsign false"); go(here, "refs/heads/*:refs/mac/heads/*", asus)
        os.chdir(asus); as_("asus"); self.sh("git switch -qc asus/eb-003 refs/mac/heads/work"); self.no("only through the gate", "start", "EB-003", who=A)
        p = "engineering-bridge/approvals/EB-003.json"; good = open(p).read(); t = b.load("EB-003"); self.put("out/a", "1"); self.sh("git add out && git commit -qm w"); head = self.sh("git rev-parse HEAD")
        def proof(late=0, name="evidence-EB-003"):  # what the gate gives out, see runner/test_gate.py
            b.now = lambda: time.time() + late; shutil.rmtree(b.state_dir())
            with b.lock("audit.lock"):
                b.record("started", t, A, deadline=0, head=head); b.record("run", t, A, command="python3 ok.py"); b.record("ran", t, A, command="python3 ok.py", code=0, stopped=None, seconds=1, peak_mb=5); b.record("review", t, A, head=head)
            b.now = time.time; lines = open(os.path.join(b.state_dir(), "audit.jsonl")).read(); blob = subprocess.run("git hash-object -w --stdin", shell=True, input=lines, capture_output=True, text=True).stdout.strip()
            self.sh(f"git update-ref refs/heads/asus/{name} $(git commit-tree -m e $(printf '100644 blob {blob}\taudit.jsonl\n' | git mktree))")
        proof(); proof(25 * 3600, "late")
        os.chdir(here); as_("mac"); self.no("git rev-parse", "adopt", "EB-003", who=C); go(asus, "+refs/heads/asus/*:refs/gate/*", here)
        self.no("not in review", "review", "EB-003", "PASS", who=C); tip = self.sh("git rev-parse refs/gate/eb-003"); log = self.sh("git rev-parse refs/gate/evidence-EB-003")
        for swap, why in ((("print", "x"), None), (('"code": 0', '"code": 1'), "broken"), (('"event": "review"', '"event": "ran"'), "broken")):
            if why:
                blob = subprocess.run("git hash-object -w --stdin", shell=True, input=self.sh(f"git show {log}:audit.jsonl").replace(*swap) + "\n", capture_output=True, text=True).stdout.strip()
                self.sh(f"git update-ref refs/gate/evidence-EB-003 $(git commit-tree -m e $(printf '100644 blob {blob}\taudit.jsonl\n' | git mktree))"); self.no(why, "adopt", "EB-003", who=C)
        self.sh("git update-ref refs/gate/evidence-EB-003 refs/gate/late"); self.no("outside the validity", "adopt", "EB-003", who=C)
        self.sh(f"git update-ref refs/gate/evidence-EB-003 {log}"); self.sh(f"git switch -qc x {tip} && echo 2 > ok.py && git commit -qam out && git update-ref refs/gate/eb-003 x && git switch -q work"); self.no("outside", "adopt", "EB-003", who=C)
        self.sh(f"git update-ref refs/gate/eb-003 {tip}"); pub = open(b.KEY + ".pub").read(); shutil.copy(os.path.dirname(b.KEY) + "/thief.pub", b.KEY + ".pub"); self.no("not signed by the Director", "adopt", "EB-003", who=C)
        self.put(b.KEY + ".pub", pub); self.ok("adopt", "EB-003", who=C); self.no("already review", "adopt", "EB-003", who=C)
        code = self.ok("brief", "EB-003", who=C); self.assertIn("out/a", code); self.ok("review", "EB-003", "PASS", "--brief", code.split()[-1], "--report", self.report(code.split()[-1], i="EB-003"), who=C)
        r = self.ok("result", "EB-003", who=""); self.assertTrue(all(x in r for x in ("`done`", "review PASS", self.SRC, tip[:12], "çıkış 0", "İnsan onayı: var")), r); self.assertEqual(open(p).read(), good)

    def keys(self):
        """A throwaway approval key with a passphrase, and another one."""
        d = tempfile.mkdtemp(); self.addCleanup(shutil.rmtree, d, True); self.addCleanup(setattr, b, "KEY", b.KEY); b.KEY = f"{d}/key"
        self.sh(f"ssh-keygen -q -t ed25519 -N 'right words' -C '' -f {d}/key && ssh-keygen -q -t ed25519 -N '' -C '' -f {d}/thief")
        return d

    SLIP = "engineering-bridge/approvals/EB-001.json"

    def test_signing_needs_the_director(self):
        d = self.keys(); self.task(owner="asus/claude", reviewer="mac/codex"); self.sh("git add engineering-bridge && git commit -qm task")
        r = subprocess.run([b.KEYGEN, "-Y", "sign", "-f", b.KEY, "-n", b.NAMESPACE], input=b"x", capture_output=True, start_new_session=True, env={"PATH": "/usr/bin:/bin"}); self.assertNotEqual(r.returncode, 0)  # no terminal, no passphrase
        self.assertEqual(self.approve("onay EB-001", pw="wrong"), 1); self.assertFalse(os.path.exists(self.SLIP)); self.assertEqual(self.kinds(), [])
        # Touch ID cancelled: ssh-keychain.dylib answers 0 with an empty signature (r = s = 0); seen on the Director's Mac
        self.put(f"{d}/fake", "#!/bin/sh\ncase \" $* \" in *\" -Y sign \"*) cat >/dev/null; touch \"$0.ran\"; printf -- '-----BEGIN SSH SIGNATURE-----\\nU1NIU0lH\\n-----END SSH SIGNATURE-----\\n'; exit 0;; esac\nexec /usr/bin/ssh-keygen \"$@\"\n")
        os.chmod(f"{d}/fake", 0o755); self.addCleanup(setattr, b, "KEYGEN", b.KEYGEN); b.KEYGEN = f"{d}/fake"
        self.assertEqual(self.approve("onay EB-001"), 1); self.assertTrue(os.path.exists(f"{d}/fake.ran")); self.assertFalse(os.path.exists(self.SLIP)); self.assertEqual(self.kinds(), []); b.KEYGEN = "/usr/bin/ssh-keygen"
        self.sh(f"ssh-keygen -q -p -P 'right words' -N '' -f {d}/key"); self.assertEqual(self.approve("onay EB-001"), 1); self.assertFalse(os.path.exists(self.SLIP))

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
        self.task(owner=OTHER + "/claude", reviewer=SECOND); self.no("this machine", "start", "EB-001", who=OTHER + "/claude")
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
        self.task(commands=["git diff --check"]); cmd = boot("start", "EB-001", "--as", ME)
        ps = [subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for _ in range(8)]
        self.assertEqual(sorted(p.wait() for p in ps), [0] + [1] * 7); self.assertEqual(self.kinds(), ["started"])

    def test_human_approval(self):
        self.task(commands=["python3 -c 1"], needs_approval=["python3 -c 1"])
        self.no("approval is missing", "start", "EB-001")
        r = subprocess.run(boot("approve", "EB-001"), stdin=subprocess.DEVNULL, capture_output=True, text=True, start_new_session=True)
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
        p = subprocess.Popen(boot("run", "EB-001", "1", "--as", ME), stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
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
