"""Two real clones and a stand-in for ssh: commands for the asus account run here, the rest goes through the real door script. Run: python3 engineering-bridge/test_sync.py"""
import os, shutil, subprocess, sys, tempfile, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SYNC = os.environ.get("SYNC") or os.path.join(HERE, "sync.py")


class Sync(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory(); self.addCleanup(d.cleanup); self.d = d.name
        self.mac, self.asus, self.box = (os.path.join(self.d, x) for x in ("mac", "asus", "box"))
        with open(f"{HERE}/asus/git-only") as f:
            door = f.read().replace("/home/claude-hebun/hebun-ai", self.asus).replace("timeout 600 ", "").replace("PATH=/usr/bin:/bin", f"PATH={os.path.dirname(shutil.which('git'))}:/usr/bin:/bin")
        with open(os.path.join(self.d, "door"), "w") as f:
            f.write(door)
        os.chmod(f.name, 0o755)
        for p in ("bin", "box", "origin"):
            os.makedirs(os.path.join(self.d, p))
        with open(os.path.join(self.d, "bin/ssh"), "w") as f:
            f.write(f'#!/bin/bash\ncase "$*" in *claude-hebun@asus-ai*) HOME="${{DOORHOME-}}" SSH_ORIGINAL_COMMAND="${{@: -1}}" exec {self.d}/door -c x ;; *) exec bash -c "${{@: -1}}" ;; esac\n')
        os.chmod(f.name, 0o755)
        self.tool = f"{self.d}/Developer/.hebun-tools/public-guard/outgoing.mjs"; os.makedirs(os.path.dirname(self.tool)); open(self.tool, "w").close()
        with open(os.path.join(self.d, "bin/node"), "w") as f:  # a stand-in: the real guard exists only on the Mac and has its own test
            f.write(f'#!/bin/bash\necho "$*" >> {self.d}/asked; [ ! -e {self.d}/broken ] || exit 2; [ ! -e {self.d}/silent ] || exit 0; [ ! -e {self.d}/move ] || git commit -q --allow-empty -m moved; shift 2\nfor c in $(git rev-list "$@"); do ! git grep -q WALRUS $c || {{ echo "found" >&2; exit 1; }}; done; echo "outgoing: 1 new commit(s) clean" >&2\n')
        os.chmod(f.name, 0o755)
        self.env = {**os.environ, "PATH": os.path.join(self.d, "bin") + ":" + os.environ["PATH"], "HOME": self.d, "BRIDGE_BOX": self.box, "GIT_CONFIG_GLOBAL": "/dev/null",
                    "GIT_CONFIG_COUNT": "1", "GIT_CONFIG_KEY_0": "maintenance.auto", "GIT_CONFIG_VALUE_0": "false",  # its background work outlives the test folder
                    "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}
        self.sh(self.d, "git init -q -b main mac && git init -q --bare origin")
        os.makedirs(f"{self.mac}/engineering-bridge/asus")
        with open(SYNC) as f, open(f"{self.mac}/engineering-bridge/sync.py", "w") as g:
            g.write(f.read().replace('"/home/claude-hebun/hebun-ai"', repr(self.asus)))
        shutil.copy(f"{HERE}/asus/pack.py", f"{self.mac}/engineering-bridge/asus/")
        self.sh(self.mac, "git add . && git commit -qm one && git remote add origin ../origin && git push -q origin main && git switch -qc feat/x && echo 1 > a && git add a && git commit -qm two")
        self.run_("send"); self.sh(self.d, "git init -q -b unborn asus")
        self.sh(self.asus, f"git fetch -q {self.box}/mac.bundle 'refs/heads/*:refs/mac/heads/*' && git switch -qc asus/base refs/mac/heads/feat/x")

    def sh(self, cwd, c):
        r = subprocess.run(c, shell=True, cwd=cwd, env=self.env, capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr); return r.stdout.strip()

    def run_(self, what, why=None):
        cwd = self.mac if what in ("send", "fetch", "result") else self.asus
        r = subprocess.run([sys.executable, "engineering-bridge/sync.py", what], cwd=cwd, env=self.env, capture_output=True, text=True)
        out = r.stdout + r.stderr
        self.assertEqual(r.returncode != 0, why is not None, out)
        self.assertIn(why or "", out); return out

    def work(self, name="w", text="x", branch="asus/job"):
        self.sh(self.asus, f"git switch -q {branch} 2>/dev/null || git switch -qc {branch}; printf '%s' '{text}' > {name}; git add {name}; git commit -qm {name}")

    def test_there_and_back(self):
        self.work(); self.run_("fetch"); want = self.sh(self.asus, "git rev-parse asus/job")
        self.assertEqual(self.sh(self.mac, "git rev-parse refs/asus/job"), want); self.assertEqual(self.sh(self.mac, "git status -sb --porcelain"), "## feat/x")
        self.sh(self.mac, "git merge -q --ff-only refs/asus/job"); self.run_("send"); self.run_("take")
        self.assertEqual(self.sh(self.asus, "git rev-parse refs/mac/heads/feat/x"), want); self.assertEqual(self.sh(self.asus, "git status -sb --porcelain"), "## asus/job")

    def test_the_same_transfer_twice(self):
        self.assertIn("already sent", self.run_("send")); self.assertIn("nothing new", self.run_("take")); self.work(); self.run_("fetch"); self.assertIn("nothing new", self.run_("fetch"))
        import fcntl
        with open(f"{self.mac}/.git/bridge-sync.lock", "w") as f:
            fcntl.flock(f, fcntl.LOCK_EX); self.run_("fetch", "another transfer")

    def test_only_asus_branches_come_back(self):
        self.work(branch="other"); self.sh(self.asus, "git branch asus/ok && git branch main && git tag v1"); self.run_("fetch")
        self.assertEqual(self.sh(self.mac, "git for-each-ref --format='%(refname)' refs/asus refs/tags refs/heads"), "refs/asus/base\nrefs/asus/ok\nrefs/heads/feat/x\nrefs/heads/main")
        self.sh(self.mac, "git switch -qc asus/x"); self.run_("send", "belong to ASUS")

    def test_rewritten_branches_are_refused(self):
        self.work(); self.run_("fetch"); old = self.sh(self.mac, "git rev-parse refs/asus/job")
        self.sh(self.asus, "git commit -q --amend -m again"); self.run_("fetch", "refused"); self.assertEqual(self.sh(self.mac, "git rev-parse refs/asus/job"), old)
        self.sh(self.mac, "git commit -q --amend -m again"); self.run_("send"); self.run_("take", "refused")

    def test_damaged_bundle_is_refused(self):
        self.sh(self.mac, "git commit -q --allow-empty -m three"); self.run_("send"); p = f"{self.box}/mac.bundle"; was = self.sh(self.asus, "git for-each-ref refs/mac")
        with open(p, "rb") as f:
            data = f.read()
        for bad in (data[: len(data) // 2], data[:-30] + b"0" * 30, b""):
            with open(p, "wb") as f:
                f.write(bad)
            self.run_("take", "refused")
        self.assertEqual(self.sh(self.asus, "git for-each-ref refs/mac"), was)

    def test_results_come_only_from_the_gate(self):
        out = self.env["BRIDGE_OUT"] = f"{self.d}/out"; os.mkdir(out); self.work(branch="asus/eb-001"); self.run_("fetch"); self.sh(self.asus, f"git branch asus/evidence-EB-001 && git bundle create -q {out}/EB-001.bundle asus/eb-001 asus/evidence-EB-001 main 2>/dev/null || git bundle create -q {out}/EB-001.bundle asus/eb-001 asus/evidence-EB-001")
        shutil.copy(f"{out}/EB-001.bundle", f"{out}/.part"); shutil.copy(f"{out}/EB-001.bundle", f"{out}/x;id.bundle"); self.run_("result"); self.assertIn("nothing new", self.run_("result"))
        self.assertEqual(self.sh(self.mac, "git for-each-ref --format='%(refname)' refs/gate"), "refs/gate/eb-001\nrefs/gate/evidence-EB-001")
        self.work("k", "sk-ant-api03-" + "a" * 30, "asus/eb-002"); self.sh(self.asus, f"git bundle create -q {out}/EB-002.bundle asus/eb-002"); self.run_("result", "secret"); self.assertNotIn("eb-002", self.sh(self.mac, "git for-each-ref refs/gate"))

    def test_secret_from_asus_is_dropped(self):
        self.work(); self.run_("fetch"); old = self.sh(self.mac, "git rev-parse refs/asus/job"); self.work("k", "sk-ant-api03-" + "a" * 30); self.run_("fetch", "secret")
        self.assertEqual(self.sh(self.mac, "git rev-parse refs/asus/job"), old)

    def test_the_door_reads_one_repository_and_runs_nothing_of_the_account(self):
        home = f"{self.d}/home"; os.mkdir(home); evil = f"touch {self.d}/ran"
        for n, text in {".bashrc": evil, ".bash_profile": evil, ".gitconfig": f"[uploadpack]\n\tpackObjectsHook = {evil};\n[core]\n\tfsmonitor = {evil}\n"}.items():
            with open(f"{home}/{n}", "w") as f:
                f.write(text)
        self.sh(self.asus, f"git config uploadpack.packObjectsHook '{evil};'; git config core.fsmonitor '{evil}'; git config core.alternateRefsCommand '{evil}'")
        self.work(); self.env["HOME"], self.env["BASH_ENV"] = home, f"{home}/.bashrc"; del self.env["GIT_CONFIG_GLOBAL"]
        if os.path.exists(f"{self.d}/ran"): os.remove(f"{self.d}/ran")
        door = {**self.env, "SSH_CLIENT": "1 2 3"}
        for cmd in (None, "", "id", f"git-receive-pack '{self.asus}'", f"git-upload-pack '{self.mac}'", f"git-upload-pack '{self.asus}'; id", f"git-upload-pack '{self.asus}' ", f"git-upload-pack {self.asus}", "git-upload-archive x"):
            r = subprocess.run([f"{self.d}/door", "-c", "bash"], env={**door, **({} if cmd is None else {"SSH_ORIGINAL_COMMAND": cmd})}, capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=20)
            self.assertEqual((r.returncode, r.stdout), (1, ""), cmd); self.assertIn("refused", r.stderr)
        r = subprocess.run([f"{self.d}/door", "-c", "x"], env={**door, "SSH_ORIGINAL_COMMAND": f"git-upload-pack '{self.asus}'"}, input=b"0000", capture_output=True)
        self.assertEqual(r.returncode, 0); self.assertIn(b"refs/heads/asus/job", r.stdout)
        self.assertFalse(os.path.exists(f"{self.d}/ran"))  # by the door itself
        self.env["HOME"], self.env["DOORHOME"] = self.d, home; del self.env["BASH_ENV"]  # that one would also reach the stand-in for ssh
        self.run_("fetch"); self.assertFalse(os.path.exists(f"{self.d}/ran"))

    def test_private_content_is_not_sent(self):
        was = self.sh(self.d, "cat box/mac.head; shasum box/mac.bundle")
        self.sh(self.mac, "echo WALRUS > p && git add p && git commit -qm p && git rm -q p && git commit -qm removed"); self.run_("send", "nothing was sent")
        self.sh(self.mac, "git reset -q --hard HEAD~2 && git commit -q --allow-empty -m three")
        for x in ("broken", "silent"):
            open(f"{self.d}/{x}", "w").close(); self.run_("send", "could not check"); os.remove(f"{self.d}/{x}")
        open(f"{self.d}/move", "w").close(); self.run_("send", "moved during the check"); os.remove(f"{self.d}/move")
        os.rename(self.tool, self.tool + "x"); self.run_("send", "not available"); os.rename(self.tool + "x", self.tool)
        self.assertEqual(self.sh(self.d, "cat box/mac.head; shasum box/mac.bundle"), was); self.run_("send")
        with open(f"{self.d}/asked") as f:
            self.assertIn(f"outgoing.mjs --name=feat/x {self.sh(self.mac, 'git rev-parse HEAD')} --not refs/remotes/origin/main", f.read())

    def test_every_new_branch_from_asus_is_judged(self):
        self.work(); self.run_("fetch"); was = self.sh(self.mac, "git for-each-ref refs/asus")
        self.work("k", "WALRUS", "asus/job"); self.sh(self.asus, "git switch -q asus/base"); self.work("p", "WALRUS", "asus/zz"); self.sh(self.asus, "git switch -q asus/base"); self.work("ok", "fine", "asus/ok")
        for _ in range(2):  # the second time they must not pass as known
            out = self.run_("fetch", "must not be kept"); self.assertIn("refs/asus/job", out); self.assertIn("refs/asus/zz", out)
            self.assertEqual(self.sh(self.mac, "git for-each-ref refs/asus | grep -v asus/ok"), was)
        self.assertIn("refs/asus/ok", self.sh(self.mac, "git for-each-ref refs/asus"))
        self.sh(self.asus, "git branch -D asus/zz && git branch -f asus/job refs/heads/asus/job~1 && git switch -q asus/ok"); self.work("ok2", "fine", "asus/ok"); was = self.sh(self.mac, "git for-each-ref refs/asus")
        open(f"{self.d}/broken", "w").close(); self.run_("fetch", "could not check"); self.assertEqual(self.sh(self.mac, "git for-each-ref refs/asus"), was)
        self.assertEqual(self.sh(self.mac, "git for-each-ref refs/incoming"), ""); os.remove(f"{self.d}/broken")
        self.sh(self.mac, f"git fetch -q {self.asus} refs/heads/asus/ok:refs/incoming/ok"); open(f"{self.d}/asked", "w").close()  # as a killed run leaves it
        self.run_("fetch"); self.assertNotEqual(self.sh(self.mac, "git for-each-ref refs/asus"), was); self.assertEqual(self.sh(self.mac, "git for-each-ref refs/incoming"), "")
        with open(f"{self.d}/asked") as f:
            self.assertIn("--name=refs/asus/ok", f.read())

    def test_send_stops(self):
        self.sh(self.mac, "git commit -q --allow-empty -m three && echo 2 > a"); self.run_("send", "uncommitted"); self.sh(self.mac, "git checkout -q a")
        self.sh(self.mac, "git switch -q main && git commit -q --allow-empty -m moved && git push -q origin main && git switch -q feat/x"); self.run_("send", "is not in this branch")

    def test_repository_hooks_do_not_run(self):
        self.work(); self.sh(self.mac, "git commit -q --allow-empty -m three"); self.run_("send")
        for r in (self.mac, self.asus):
            with open(f"{r}/.git/hooks/reference-transaction", "w") as f:
                f.write(f"#!/bin/sh\ntouch {self.d}/ran\n")
            os.chmod(f.name, 0o755)
        self.run_("fetch"); self.run_("take"); self.assertFalse(os.path.exists(f"{self.d}/ran"))


if __name__ == "__main__":
    unittest.main()
