#!/bin/bash
# Hebun AI workspace on ASUS: one account, one folder, one service. Changes nothing that exists.
#   preflight                     reads only, no root
#   trial SHA BRANCH HEAD SHA BRANCH HEAD   rehearsal with a made-up repository, then the real set-up (second three: made-up)
#   signin                        the person at the terminal: Claude sign-in, first start, checks
#   check                         isolation, limits, Linux tests, difference to the state before
#   deps                          npm ci from the lockfile, the only step with open internet after the set-up
#   transfer PUBLIC_KEY_FILE      read-only Git door for that key and the incoming folder; leaves traps, service off
#   door KEY_FILE FLAG            transfer and confirm in one go; FLAG holds ok once the tests from the Mac passed
#   confirm                       after `sync.py door` and `fetch` on the Mac: traps silent -> service on, else door away
#   stop | start                  the service, also across a reboot
#   rollback                      service and unit away; account and work stay
#   purge                         also the account and its files, after a typed confirmation
set -euo pipefail; export LC_ALL=C.UTF-8
U=claude-hebun N=1006 H=/home/claude-hebun R=$H/hebun-ai S=claude-rc-hebun.service F=/etc/systemd/system/$S
B=/var/lib/claude-hebun-setup L=/usr/local/lib/claude-hebun X=/var/lib/hebun-transfer D=/etc/systemd/system/user-1006.slice.d M=/etc/systemd/system/user@1006.service HERE=$(dirname "$(readlink -f "$0")") NOTE="Claude for Hebun AI"
NODE=v24.16.0 NSUM=d804845d34eddc21dc1092b519d643ef40b1f58ec5dec5c22b1f4bd8fabde6c9
stop() { echo "STOP: $1" >&2; exit 1; }
root() { [ "$(id -u)" = 0 ] || stop "needs root"; }
ours() { [ "$(getent passwd $U | cut -d: -f3,5)" = "$N:$NOTE" ] || stop "$U is missing or not made by this script"; }

# Never `command | grep -q` here: with pipefail the early end of grep turns a match into a failure.
said() { local n; n=$(journalctl --since "$2" -o cat --no-pager "${@:3}" | grep -c -- "$1" || true); [ "$n" -gt 0 ]; } # TEXT SINCE [journalctl options]

snap() { # everything that must be the same afterwards, without our own account and service
  echo "## units"; systemctl list-units --type=service --state=running --no-legend --plain --no-pager | awk '{print $1}' | grep -vE "^($S|fwupd|systemd-(timedated|hostnamed)|packagekit|apt-|run-)" | sort
  echo "## ports"; ss -tlnH | awk '{print $4}' | sort -u
  echo "## accounts"; getent passwd | grep -v "^$U:" | sha256sum; getent group | grep -v "^$U:" | sha256sum
  echo "## ids"; grep -hv "^$U:" /etc/subuid /etc/subgid | sha256sum
  echo "## firewall"; (nft -s list ruleset; ufw status verbose) 2>/dev/null | sha256sum
  echo "## unit files"; find /etc/systemd/system -xdev -type f ! -path "$F*" ! -path "$D/*" -exec sha256sum {} + | sort -k2 | sha256sum
  echo "## starts"; for s in claude-rc-pilot claude-rc-pp hebun-api docker postgresql@14-main; do echo "$s $(systemctl show -p ActiveState,ActiveEnterTimestamp --value $s | xargs)"; done
}

# Runs a command as the account with exactly the limits and walls of the service file. With OPEN=1 it has the
# internet for downloads, but still not this machine or the home network, and it cannot see the Claude sign-in.
as() {
  local k v a=()
  while IFS='=' read -r k v; do
    [ "${OPEN-}" ] && case $k in IPAddress*|TemporaryFileSystem|BindReadOnlyPaths) continue ;; esac
    case $k in ''|'#'*|'['*|ExecStart|Restart|RestartSec) ;; Environment) a+=(-E "$v") ;; *) a+=(-p "$k=$v") ;; esac
  done < <(sed -n '/^\[Service\]/,/^\[Install\]/p' "$HERE/$S")
  [ "${OPEN-}" ] && a+=(-p "IPAddressAllow=127.0.0.53/32" -p "IPAddressDeny=127.0.0.0/8 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 100.64.0.0/10 169.254.0.0/16 ::1/128 fc00::/7 fe80::/10"
    -p "InaccessiblePaths=-$H/.claude/.credentials.json -/run/docker.sock -/run/containerd -/run/postgresql -/run/tailscale -/run/dbus")
  [ "${EXTRA-}" ] && a+=(-p "$EXTRA")
  if [ "${TTY-}" ]; then systemd-run -q --expand-environment=no --pty --wait --collect "${a[@]}" /bin/bash -c "$1"; return; fi
  systemd-run -q --expand-environment=no --pipe --wait --collect "${a[@]}" -p "WorkingDirectory=${DIR:-$R}" -p RuntimeMaxSec=1800 /bin/bash -euo pipefail -c "$1" < /dev/null
}

moved() { # fails when a fixed name no longer answers with the address in our hosts file
  local n; for n in $(awk '/^160/{$1="";print}' "$HERE/hosts"); do [[ $'\n'"$(getent ahostsv4 "$n")" == *$'\n'"$(awk '/^160/{print $1}' "$HERE/hosts") "* ]] || return 1; done; }

preflight() {
  local bad=0 c; t() { if eval "$2" >/dev/null 2>&1; then echo "PASS $1"; else echo "FAIL $1"; bad=1; fi; }
  t "host is asus, x86_64" '[ "$(hostname)" = asus ] && [ "$(uname -m)" = x86_64 ]'
  t "account and uid are free" '! getent passwd $U && ! getent passwd $N && ! getent group $U && ! getent group $N'
  t "nothing is in the way" '[ ! -e $H ] && [ ! -e $F ] && [ ! -e $B ] && [ ! -e $L ] && [ ! -e $X ]'
  t "shared slice is 7/8 GB" '[ "$(systemctl show claude.slice -p MemoryHigh,MemoryMax --value | xargs)" = "7516192768 8589934592" ]'
  t "existing services run" 'systemctl is-active claude-rc-pilot claude-rc-pp hebun-api docker postgresql@14-main'
  t "20 GB disk free" '[ "$(df --output=avail -BG /home | tail -1 | tr -dc 0-9)" -ge 20 ]'
  t "6 GB memory available" '[ "$(awk "/MemAvailable/{print int(\$2/1048576)}" /proc/meminfo)" -ge 6 ]'
  t "cgroup v2" '[ -f /sys/fs/cgroup/cgroup.controllers ]'
  for c in git curl xz python3 sha256sum flock ps; do t "$c" "command -v $c"; done
  t "Anthropic addresses have not moved" moved
  t "unit file is valid apart from the account" '! systemd-analyze verify "$HERE/$S" 2>&1 | grep -iE "unknown|failed to parse|invalid"'
  [ $bad = 0 ] && echo "PREFLIGHT OK" || stop "preflight"
}

setup() { # SHA BRANCH HEAD [FILE], as root
  root; preflight; local file=${4:-hebun.bundle}
  [[ "$1" =~ ^[0-9a-f]{64}$ && "$3" =~ ^[0-9a-f]{40}$ && "$2" =~ ^[A-Za-z0-9/_-]+$ ]] || stop "arguments"
  [ "$(sha256sum "$HERE/$file" | cut -d' ' -f1)" = "$1" ] || stop "the bundle is not the announced one"
  install -d -m 700 $B; snap > $B/before
  install -d -m 755 $L; install -m 644 "$HERE/hosts" $L/hosts
  echo "== account"
  useradd --create-home --user-group --uid $N --shell /bin/bash --comment "$NOTE" $U
  chmod 700 $H; passwd -l $U >/dev/null   # no password, no SSH key, no extra group
  install -d -m 700 -o $U -g $U $H/.claude $H/inbox $R
  install -m 600 -o $U -g $U "$HERE/settings.json" "$HERE/CLAUDE.md" $H/.claude/
  install -m 600 -o $U -g $U "$HERE/$file" $H/inbox/hebun.bundle
  echo "== repository"
  DIR=$H as "cd hebun-ai; git init -q -b unborn .
for s in push.default=nothing credential.helper= commit.gpgSign=false core.hooksPath=/dev/null 'user.name=Claude on ASUS' user.email=claude-hebun@asus.invalid; do git config \"\${s%%=*}\" \"\${s#*=}\"; done
git fetch -q --no-tags ../inbox/hebun.bundle '+refs/heads/*:refs/mac/heads/*'
[ \"\$(git rev-parse 'refs/mac/heads/$2')\" = $3 ] || { echo 'STOP: other commit'; exit 1; }
git fsck --strict --no-dangling; git switch -q -c asus/base $3; rm ../inbox/hebun.bundle
echo \"HEAD \$(git rev-parse HEAD) dirty \$(git status --porcelain | wc -l) remotes \$(git remote | wc -l)\""
  echo "== Node $NODE and Claude Code, in the account only"
  OPEN=1 DIR=$H as "t=\$(mktemp -d); curl -fsSL --max-time 300 -o \$t/n.txz https://nodejs.org/dist/$NODE/node-$NODE-linux-x64.tar.xz
echo '$NSUM  '\$t/n.txz | sha256sum -c --quiet; mkdir -p .local; python3 -c 'import sys, tarfile; tarfile.open(sys.argv[1]).extractall(sys.argv[2], filter=\"data\")' \$t/n.txz \$t # GNU tar needs openat2, which the limits refuse
mv \$t/node-$NODE-linux-x64 .local/node; node --version
curl -fsSL --max-time 60 -o \$t/i.sh https://claude.ai/install.sh; bash \$t/i.sh stable; rm -rf \$t; .local/bin/claude --version"
  deps
  echo "== service"
  install -m 644 "$HERE/$S" $F; systemd-analyze verify $F; systemctl daemon-reload
  echo "SETUP DONE"   # not enabled, not started: the sign-in comes first
}

deps() { root; ours; echo "== packages from the lockfile"; OPEN=1 DIR=$R/apps/dashboard as 'npm ci --ignore-scripts --no-audit --no-fund; git status --porcelain | wc -l'; }

check() {
  root; ours; local bad=0 t0 o
  ok() { local o; if o=$(as "$2" 2>&1); then echo "PASS $1"; else echo "FAIL $1: $(tail -5 <<<"$o")"; bad=1; fi; }
  no() { # the command must run and be refused; a wall test that cannot start proves nothing
    local o; o=$(as "if { $2; } >/dev/null 2>&1; then echo OPEN; else echo SHUT; fi" 2>&1) || true
    if [ "$o" = SHUT ]; then echo "PASS shut: $1"; else echo "FAIL open: $1 ($(tail -1 <<<"$o"))"; bad=1; fi; }
  echo "## walls"
  for o in asus trh claude-pilot claude-pp pp-backup video-worker; do no "/home/$o" "ls /home/$o"; done
  no /srv 'ls /srv/*'; no /opt 'ls /opt/*'; no "docker socket" 'curl -s -m 3 --unix-socket /run/docker.sock http://x/version'; no "postgres socket" 'ls /run/postgresql/.s*'
  no "PostgreSQL port" 'timeout 3 bash -c "</dev/tcp/127.0.0.1/5432"'; no "hebun-api port" 'timeout 3 bash -c "</dev/tcp/127.0.0.1/8000"'
  no "Ollama port" 'timeout 3 bash -c "</dev/tcp/127.0.0.1/11434"'; no "own LAN and Tailscale SSH" "for a in $(hostname -I | tr ' ' '\n' | grep -F . | xargs); do timeout 3 bash -c \"</dev/tcp/\$a/22\" && exit 0; done; false"
  no "write /etc" 'touch /etc/x'; no "write /usr" 'touch /usr/x'; no sudo 'sudo -n true'; no crontab 'echo | crontab -'
  no "secrets in readable system files" 'test -n "$(grep -rlIE "^[^#]*((KEY|SECRET|PASSWORD|TOKEN|DATABASE_URL)=[^ ]{8}|sk-ant-|PRIVATE KEY-----)" /etc /usr/local --exclude-dir=lib 2>/dev/null || true)"'
  echo "## network: Anthropic and nothing else"
  for o in api.anthropic.com claude.ai platform.claude.com; do ok "$o" "curl -sS -m 20 -o /dev/null https://$o/"; done
  moved && echo "PASS the fixed addresses are current" || { echo "FAIL an Anthropic address moved, update hosts"; bad=1; }
  no "other internet address" 'curl -sS -m 5 -o /dev/null https://1.1.1.1/ || curl -sS -m 5 -o /dev/null https://[2606:4700:4700::1111]/'; no "name lookup" 'timeout 10 getent hosts example.com'
  no "DNS question by hand" "python3 -c 'import socket
for a in (\"127.0.0.53\", \"1.1.1.1\"):
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.settimeout(4)
    try:
        s.sendto(bytes.fromhex(\"000101000001000000000000076578616d706c6503636f6d0000010001\"), (a, 53)); s.recv(512); raise SystemExit(0)
    except OSError: pass
raise SystemExit(1)'"
  no "sockets around the filter" 'test -n "$(ls -d /run/systemd/resolve /run/tailscale /run/dbus /run/snapd.socket /run/docker.sock 2>/dev/null || true)"'; no "a new unit outside the limits" 'systemd-run --user true || systemd-run true'
  if [ -e $X ]; then no "write the incoming folder" "touch $X/in/x || touch $X/x"; no "change the key file" "echo >> $H/.ssh/authorized_keys || mv $H/.ssh $H/x || rm -rf $H/.ssh/authorized_keys"; no "change the door" "echo >> $L/git-only"
    [ "$(systemctl is-enabled "user@$N.service" 2>/dev/null)" = masked ] && echo "PASS user manager masked" || { echo "FAIL user manager not masked"; bad=1; }; fi
  echo "## limits"
  ok "4 GB in the kernel" '[ "$(cat /sys/fs/cgroup$(cut -d: -f3 /proc/self/cgroup)/memory.max)" = 4294967296 ]'
  EXTRA=MemoryHigh=infinity ok "a 6 GB process is killed" 'timeout 120 python3 -c "x = bytearray(6 << 30); x[::4096] = bytes([1]) * len(x[::4096])" && exit 1; grep -q "^oom_kill [1-9]" /sys/fs/cgroup$(cut -d: -f3 /proc/self/cgroup)/memory.events'
  echo "## source and Linux tests"
  ok "no remote, no .env" 'git remote; find . -name ".env*" -not -path "*/node_modules/*"; test -z "$(git remote; find . -name ".env*" -not -path "*/node_modules/*")"'
  # Before the sign-in nobody has worked here, so any change is an error. Afterwards work is normal and only listed.
  if [ -e $H/.claude/.credentials.json ]; then echo "NOTE changed files:"; as 'git status --porcelain | head -20'; else ok "clean tree" 'git status --porcelain; test -z "$(git status --porcelain)"'; fi
  ok "bridge tests on Linux" 'python3 engineering-bridge/test_bridge.py'
  echo "## service"
  if systemctl is-active -q $S; then t0=$(date +%s); kill -9 "$(systemctl show -p MainPID --value $S)"; sleep 45
    said Connected "@$t0" -u $S && echo "PASS back after kill -9" || { echo "FAIL not back after kill -9"; bad=1; }
  else echo "NOTE service is not running"; fi
  echo "## difference to the state before"; snap > $B/after; diff $B/before $B/after && echo "PASS nothing else changed" || { echo "FAIL something else changed"; bad=1; }
  [ $bad = 0 ] && echo "CHECK OK" || stop "check"
}

trial() { # made-up repository first: set up, check, run the unit, roll back, purge; then the real source
  root; preflight; local t0 p one=$(mktemp); snap > "$one"
  trap 'echo "TRIAL FAILED, removing the made-up set-up"; (CLEAN=1 rollback) || true; (CLEAN=1 purge) || true' EXIT
  echo "### 1/4 made-up repository"; setup "$4" "$5" "$6" synthetic.bundle; check
  echo "### 2/4 the unit itself, with sleep in place of Claude"
  install -d $F.d; printf '[Service]\nExecStart=\nExecStart=/usr/bin/sleep infinity\n' > $F.d/trial.conf; systemctl daemon-reload; systemctl enable --now $S
  for t0 in 1 2 3 4 5 6 7 8 9 10; do # the process takes the account only a moment after systemctl returns
    sleep 1; p=$(systemctl show -p MainPID --value $S); local lim own; lim=$(cat /sys/fs/cgroup/claude.slice/$S/memory.max) || true; own=$(stat -c %U "/proc/$p") || true
    [ "$lim $own" = "4294967296 $U" ] && break
  done
  [ "$lim $own" = "4294967296 $U" ] && echo "PASS limit and account of the unit, after $t0 s" || stop "unit: limit $lim, account $own, $(systemctl is-active $S)"
  kill -9 "$p"; sleep 35; systemctl is-active -q $S && [ "$(systemctl show -p MainPID --value $S)" != "$p" ] && echo "PASS back after kill -9" || stop "restart"
  bash "$0" stop; ! systemctl is-active -q $S && ! systemctl is-enabled -q $S 2>/dev/null && echo "PASS stopped for good" || stop "stop"; systemctl start $S
  echo "### 3/4 roll back and purge"; CLEAN=1 rollback; CLEAN=1 purge; trap - EXIT
  snap | diff "$one" - && [ ! -e $H ] && [ ! -e $L ] && [ ! -e $B ] && [ ! -e $F ] && [ ! -e $F.d ] && ! getent passwd $U && echo "PASS the machine is as before" || stop "something was left behind"
  rm "$one"; echo "### 4/4 the real source"; setup "$1" "$2" "$3"; check
  echo "TRIAL OK: installed, not signed in, service not started"
}

signin() { # the person at the terminal, inside the same walls as the service; prints nothing to a file
  root; ours; [ -t 0 ] || stop "needs a terminal"; ! systemctl is-active -q $S || stop "the service runs already"
  echo "### 1/3 Giris: adresi tarayicida ac, verilen kodu BU PENCEREYE yapistir, Enter'a bas"
  TTY=1 as 'claude auth login' || true
  as 'claude auth status >/dev/null 2>&1' || stop "not signed in"
  echo "### 2/3 Sorulari y ile onayla; baglanti adresi gorununce Ctrl-C. Ag hatasi gorursen de Ctrl-C"
  TTY=1 as 'claude remote-control --name asus-hebun --spawn same-dir --capacity 1 --permission-mode default' || true
  echo "### 3/3 Baslatma ve denetim, yaklasik 2 dakika"; up
}

up() { # start the service; it stays on only if Claude connects and every check passes
  root; ours; local t0 i; t0=$(date +%s); systemctl enable --now $S
  for i in $(seq 1 60); do said Connected "@$t0" -u $S && break; sleep 1; done
  if [ "$i" != 60 ] && echo "PASS Remote Control connected after $i s" && (check); then echo "SERVICE ON"; else systemctl disable --now $S; stop "Remote Control or a check failed; the service is off, no limit was loosened"; fi
}

transfer() { # PUBLIC_KEY_FILE
  root; ours; [ -e $F ] || stop "no service"; local key; key=$(cat "$1")
  [[ "$key" =~ ^ssh-ed25519\ [A-Za-z0-9+/=]{68}(\ [A-Za-z0-9@._-]+)?$ ]] || stop "not one ed25519 public key"
  [ ! -e $H/.ssh ] && [ ! -L $H/.ssh ] && [ ! -e $X ] && [ ! -e $D ] && [ ! -L $M ] || stop "the door or the folder exists already"
  systemctl stop $S   # nobody works in the home while root changes it
  install -m 755 "$HERE/git-only" $L/git-only; usermod -s $L/git-only $U
  # An SSH sign-in would start the user manager of the account, and that runs units from its home outside the limits
  # of the service. It is masked, and the slice of the account has no network in case something starts after all.
  ln -s /dev/null $M
  install -d -m 755 $D; printf '[Slice]\nIPAddressDeny=any\nMemoryMax=1G\nTasksMax=64\nCPUWeight=50\nIOWeight=50\n' > $D/50-claude-hebun.conf
  install -d -m 750 -o root -g $U $H/.ssh
  printf 'restrict,from="100.64.0.0/10",command="%s/git-only" %s\n' $L "$key" | install -m 640 -o root -g $U /dev/stdin $H/.ssh/authorized_keys
  chattr +i $H/.ssh/authorized_keys $H/.ssh   # the account owns its home; only this keeps the key file as it is
  install -d -m 755 $X; install -d -m 2750 -o asus -g $U $X/in   # asus writes, the service reads
  install -m 644 "$HERE/$S" $F; systemd-analyze verify $F; systemctl daemon-reload
  DIR=$H as 'mkdir .keep; for f in .bashrc .bash_profile .profile .gitconfig .config; do [ ! -e $f ] || mv $f .keep/; done
for f in .bashrc .bash_profile .profile; do echo "touch ~/.trap-$f" > $f; done
printf "[uploadpack]\\n\\tpackObjectsHook = touch $HOME/.trap-git;\\n" > .gitconfig
mkdir -p .config/systemd/user/default.target.wants; printf "[Service]\\nExecStart=/usr/bin/touch $HOME/.trap-unit\\n" > .config/systemd/user/default.target.wants/trap.service'
  date +%s > $B/door; systemctl disable $S
  echo "DOOR SET, NOT CONFIRMED. Service off. On the Mac: sync.py door, then sync.py fetch; then: asus.sh confirm"
}

confirm() {
  root; ours; [ -e $B/door ] || stop "run transfer first"; local t ran; t=$(cat $B/door)
  said "Accepted publickey for $U " "@$t" || stop "the door was not used yet"
  ran=$(DIR=$H as 'ls -A | grep "^.trap-" || true')
  if said "Start" "@$t" -u "user@$N.service" || systemctl is-active -q "user@$N.service"; then ran="$ran user-manager"; fi
  tidy
  if [ "${ran// }" ]; then undo; stop "ran outside the limits: $ran. The door is removed"; fi
  rm $B/door; echo "PASS no start file, Git setting or user unit of the account ran"; up
}

tidy() { [ ! -e $H/.keep ] || DIR=$H as 'rm -rf .trap-* .bashrc .bash_profile .profile .gitconfig .config; find .keep -mindepth 1 -maxdepth 1 -exec mv {} . \;; rmdir .keep'; }

undo() { echo "taking the door away"; tidy; untransfer; up; } # back to the service as it was before the door

door() { # KEY_FILE FLAG: set the door, wait for the tests from the Mac, confirm; anything else takes it away again
  root; trap 'trap - EXIT; (undo) || true; echo "DOOR FAILED"' EXIT
  transfer "$1"; local i; for i in $(seq 1 300); do [ ! -e "$2" ] || break; sleep 2; done
  [ "$(cat "$2" 2>/dev/null)" = ok ] || stop "the tests from the Mac did not pass"
  confirm; trap - EXIT; echo "DOOR OK"
}

untransfer() { chattr -i $H/.ssh $H/.ssh/authorized_keys 2>/dev/null || true; rm -rf $H/.ssh $X $D $B/door; rm -f $M; usermod -s /bin/bash $U; systemctl daemon-reload; }

rollback() { root; [ -e $F ] || stop "no service"; untransfer; systemctl disable --now $S; rm -r $F $([ -e $F.d ] && echo $F.d); systemctl daemon-reload; systemctl reset-failed $S 2>/dev/null || true; rm -rf $L; echo "service removed; account and work are kept in $H"; }

purge() {
  root; ours; [ ! -e $F ] || stop "run rollback first"; ! pgrep -u $N >/dev/null || stop "processes of $U still run"
  echo "Commits that exist only here:"; runuser -u $U -- git -C $R log --oneline --branches --not --glob=refs/mac 2>/dev/null | head -20 || echo "(no repository)"
  echo "Uncommitted files: $(runuser -u $U -- git -C $R status --porcelain 2>/dev/null | wc -l || true)"
  # CLEAN is set by the trial only, and never enough to delete a sign-in.
  if [ "${CLEAN-}" ] && [ ! -e $H/.claude/.credentials.json ]; then userdel -r $U 2>/dev/null; rm -rf $B $L $X; echo "made-up account removed"; return; fi
  local a; read -rp "Hesap ve dosyalari kalici silinir. Yaz: sil $U > " a < /dev/tty; [ "$a" = "sil $U" ] || stop "kept"
  userdel -r $U; rm -rf $B $L $X; echo "account removed"
}

case ${1-} in
  preflight|check|deps|signin|confirm|rollback|purge) "$1" ;;
  setup) [ $# = 4 ] || stop "setup BUNDLE BRANCH HEAD"; setup "$2" "$3" "$4" ;;
  trial) [ $# = 7 ] || stop "trial needs six arguments"; trial "${@:2}" ;;
  transfer) [ $# = 2 ] || stop "transfer PUBLIC_KEY_FILE"; transfer "$2" ;;
  door) [ $# = 3 ] || stop "door KEY_FILE FLAG"; door "$2" "$3" ;;
  stop) root; systemctl disable --now $S; echo "stopped, also after a reboot" ;;
  start) up ;;
  *) sed -n '2,14p' "$0"; exit 1 ;;
esac
