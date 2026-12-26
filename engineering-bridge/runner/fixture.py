"""A made-up repository with tasks for ASUS and a signer that can also sign nonsense. For test_gate.py and test_runner.py."""
import hashlib, importlib.util, json, os, subprocess, sys, time

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))


def load(name, *paths):
    path = next(p for p in paths if p and os.path.exists(p))
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


b = load("bridge", os.environ.get("BRIDGE"), os.path.join(HERE, "bridge.py"), os.path.join(HERE, "../bridge.py"))


class Work:
    """One clone, as the agent would have it: it can commit whatever it likes."""

    def __init__(self, path, key, files=(), bundle=None):
        self.path, self.key = path, key
        os.makedirs(path)
        if bundle:  # the real repository instead of a made-up one
            self.sh(f"git init -q -b unborn . && git config user.email t@t && git config user.name t && git fetch -q {bundle} HEAD && git switch -q -c asus/work FETCH_HEAD")
            self.base = self.sh("git rev-parse HEAD")
            return
        self.sh("git init -q -b asus/work . && git config user.email t@t && git config user.name t && git config commit.gpgsign false && git config maintenance.auto false")
        self.put("ok.py", "print('fine')"); self.put("bad.py", "raise SystemExit(3)")
        for n, text in dict(files).items():
            self.put(n, text)
        self.base = self.commit("base")

    def sh(self, c):
        r = subprocess.run(c, shell=True, cwd=self.path, capture_output=True, text=True, env={**os.environ, "GIT_CONFIG_GLOBAL": "/dev/null"})
        assert r.returncode == 0, c + r.stderr
        return r.stdout.strip()

    def put(self, p, text):
        p = os.path.join(self.path, p)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w") as f:
            f.write(text)

    def commit(self, m="w"):
        self.sh(f"git add -A && git commit -q --allow-empty -m {m}")
        return self.sh("git rev-parse HEAD")

    def branch(self, task, at=None):
        self.sh(f"git switch -q -C asus/{task.lower()} {at or self.base}")

    def task(self, task="EB-001", goal=None, extra="", **over):
        t = {"id": task, "owner": "asus/claude", "reviewer": "mac/claude-reviewer", "branch": f"asus/{task.lower()}", "base": self.base, "paths": ["out/"], "cwd": ".",
             "commands": ["python3 ok.py"], "minutes": 5, "memory_mb": 400, **over}
        t["needs_approval"] = over.get("needs_approval", [c for c in t["commands"] if not c.startswith("git diff")])
        self.text = "---\n" + "\n".join(f"{k}: {json.dumps(v) if isinstance(v, (list, int)) else v}" for k, v in t.items()) + f"\n---\n## Hedef\n{goal or task}\n## Kabul\nx\n## Kapsam dışı\ny\n{extra}"
        self.put(b.task_file(task), self.text)

    def approve(self, n="EB-001", key=None, ns=None, raw=None, **over):
        """What the Director's Mac does, plus any field one might want to get wrong."""
        t, at = b.parse(n, self.text), int(time.time())
        s = {"task": n, "owner": t["owner"], "digest": t["digest"], "items": b.asks(t), "commit": self.sh("git rev-parse HEAD"), "issued": at, "expires": at + 3600, **over}
        text = json.dumps(s, sort_keys=True)
        sig = subprocess.run([b.KEYGEN, "-q", "-Y", "sign", "-f", key or self.key, "-n", ns or b.NAMESPACE], input=text.encode(), capture_output=True, check=True).stdout.decode()
        self.put(b.slip(t), raw if raw is not None else json.dumps({"statement": text, "signature": sig}))
        return self.commit("approval")

    def ready(self, task="EB-001", approval={}, **over):
        """A task the Director signed, on its own branch, ready to start."""
        self.branch(task); self.task(task, **over); self.commit("task"); self.approve(task, **approval)
        return self

    def bundle(self):
        return subprocess.run(["git", "bundle", "create", "-q", "-", "HEAD"], cwd=self.path, capture_output=True, check=True).stdout


def key(path):
    subprocess.run([b.KEYGEN, "-q", "-t", "ed25519", "-N", "", "-C", "", "-f", path], check=True, stdin=subprocess.DEVNULL)
    return path
