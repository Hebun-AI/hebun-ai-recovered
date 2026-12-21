#!/usr/bin/python3 -I
"""Inside the throw-away unit: check the commit out into /var/work and become the command. Nothing of this program is left
running beside the agent's code, so the exit code systemd sees is the command's own."""
import json, os, subprocess, sys

WORK = os.environ.get("JOB_TEST") or "/var/work"
DEPS = "/var/lib/hebun-deps/node_modules"


def main():
    head = b""
    while not head.endswith(b"\n") and len(head) < 8192:
        c = os.read(0, 1)
        if not c:
            raise SystemExit("no job")
        head += c
    j = json.loads(head)
    for d in ("home", "tmp", "repo"):
        os.makedirs(f"{WORK}/{d}", exist_ok=True)
    os.chdir(f"{WORK}/repo")
    git = lambda *a: subprocess.run(["/usr/bin/git", "-c", "core.hooksPath=/dev/null", *a], check=True, stdin=subprocess.DEVNULL)
    with open(f"{WORK}/bundle", "wb") as f:
        while part := os.read(0, 1 << 20):
            f.write(part)
    git("init", "-q", "--template=", ".")
    git("fetch", "-q", "--no-tags", f"{WORK}/bundle", "HEAD")
    os.remove(f"{WORK}/bundle")
    git("checkout", "-q", "--force", "--detach", j["commit"])
    if os.path.isdir(DEPS) and os.path.isdir("apps/dashboard") and not os.path.lexists("apps/dashboard/node_modules"):
        os.symlink(DEPS, "apps/dashboard/node_modules")
    null = os.open("/dev/null", os.O_RDONLY)
    os.dup2(null, 0)
    os.dup2(1, 2)
    os.chdir(j["cwd"])
    os.execvp(j["argv"][0], j["argv"])


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as e:
        print(f"could not start: {e!r}", flush=True)
        sys.exit(1)
