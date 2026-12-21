#!/usr/bin/python3 -I
"""The launcher on ASUS, as root, reachable only for hebun-gate. Reads two numbers, `SECONDS MB` and a seal, and starts the fixed unit
hebun-job with them; the rest of the stream goes unread to the job. Kills the unit when the gate closes the socket, or when
the machine runs short of memory. Last line: what systemd says about the end."""
import contextlib, fcntl, json, os, re, select, signal, socket, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
UNIT, SPARE_MB = "hebun-job.service", 2048
# Every mount point lies in a folder that exists or inside /var above: systemd would create a missing one on the machine itself.
PROPS = f"""DynamicUser=yes
KillSignal=SIGKILL
TimeoutStopSec=5
MemorySwapMax=0
TasksMax=512
LimitCORE=0
LimitFSIZE=2G
OOMPolicy=kill
OOMScoreAdjust=900
CPUWeight=50
IOWeight=50
UMask=0077
NoNewPrivileges=yes
CapabilityBoundingSet=
PrivateNetwork=yes
PrivateIPC=yes
PrivateDevices=yes
ProtectSystem=strict
ProtectHome=yes
ProtectProc=invisible
ProtectKernelModules=yes
ProtectKernelTunables=yes
ProtectKernelLogs=yes
ProtectControlGroups=yes
ProtectClock=yes
ProtectHostname=yes
RestrictNamespaces=yes
RestrictRealtime=yes
RestrictSUIDSGID=yes
LockPersonality=yes
SystemCallArchitectures=native
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6 AF_NETLINK
TemporaryFileSystem=/var:ro /var/work:size=2G,nr_inodes=400k,mode=1777 /run:ro
ReadOnlyPaths=/var/tmp
InaccessiblePaths=/tmp -/srv -/opt -/mnt -/media -/dev/shm -/dev/mqueue
BindReadOnlyPaths=-/var/lib/hebun-deps
Environment=PATH={HERE}/node/bin:/usr/bin:/bin HOME=/var/work/home TMPDIR=/var/work/tmp LANG=C.UTF-8 NEXT_TELEMETRY_DISABLED=1"""


def free_mb():
    with open("/proc/meminfo") as f:
        return int(re.search(r"MemAvailable:\s+(\d+)", f.read())[1]) // 1024


def ctl(*a):
    return subprocess.run(["/usr/bin/systemctl", *a], capture_output=True, text=True).stdout


def main():
    s, got = socket.socket(fileno=os.dup(0)), b""
    s.settimeout(30)
    while not got.endswith(b"\n") and len(got) < 48:
        c = s.recv(1)
        if not c:
            break
        got += c
    s.setblocking(True)  # the job shares this socket and expects to wait on it
    m = re.fullmatch(rb"([1-9]\d{0,4}) ([1-9]\d{1,3}) ([0-9a-f]{32})\n", got)
    if not m or int(m[1]) > 14400 or not 64 <= int(m[2]) <= 4096:
        return None, "the launcher knows only SECONDS MB", 0, ""
    seconds, mb, seal = int(m[1]), int(m[2]), m[3].decode()
    lock = open(os.path.abspath(__file__))  # this program's own file, so no other name is needed
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        return None, "another job is running", 0, seal
    if ctl("is-active", UNIT).strip() in ("active", "activating", "deactivating"):
        return None, "another job is running", 0, seal
    if free_mb() < mb + SPARE_MB:
        return None, "not enough free memory on the machine", 0, seal
    ctl("reset-failed", UNIT)
    props = [x for line in [*PROPS.splitlines(), f"RuntimeMaxSec={seconds}", f"MemoryMax={mb}M"] for x in ("-p", line)]
    p = subprocess.Popen(["/usr/bin/systemd-run", "--quiet", "--pipe", "--wait", "--expand-environment=no", "--slice=hebun.slice", f"--unit={UNIT}", "-p", "RemainAfterExit=no", *props,
                          "/usr/bin/python3", "-I", os.path.join(HERE, "job.py")], stdin=s.fileno(), stdout=s.fileno(), stderr=subprocess.DEVNULL)
    poll, why, peak = select.poll(), None, 0
    poll.register(s, 0)  # only POLLHUP: the gate closed both directions, on purpose or because it died
    cg = f"/sys/fs/cgroup/hebun.slice/{UNIT}"
    while p.poll() is None:
        with contextlib.suppress(OSError, ValueError):
            with open(f"{cg}/memory.peak") as f:
                peak = max(peak, int(f.read()))
            with open(f"{cg}/memory.events") as f:
                why = why or ("memory" if re.search(r"^oom_kill [1-9]", f.read(), re.M) else None)
        if any(e & select.POLLHUP for _, e in poll.poll(0)):
            why = "the gate closed the connection"
        elif free_mb() < SPARE_MB:
            why = "the machine ran short of memory"
        if why:
            ctl("kill", "--signal=KILL", UNIT)
        time.sleep(0.1)
    show = dict(x.split("=", 1) for x in ctl("show", UNIT, "-p", "Result,ExecMainStatus,ExecMainCode,MemoryPeak").splitlines() if "=" in x)
    why = why or {"oom-kill": "memory", "timeout": "timeout"}.get(show.get("Result"))
    with contextlib.suppress(KeyError, ValueError):
        peak = max(peak, int(show["MemoryPeak"]))  # for a command that ended between two looks; not always there any more
    ctl("stop", UNIT)
    ctl("reset-failed", UNIT)
    return (p.returncode if not why else None), why, peak >> 20, seal


if __name__ == "__main__":
    code, why, peak, seal = main()
    with contextlib.suppress(OSError):
        os.write(0, ("\n" + json.dumps({"code": code, "stopped": why, "peak_mb": peak, "seal": seal}) + "\n").encode())
