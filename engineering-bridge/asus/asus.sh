#!/bin/bash
# Hebun AI workspace on ASUS: one account, one folder, one service. Changes nothing that exists.
#   preflight                     reads only, no root
#   install BUNDLE BRANCH HEAD    the person at the terminal: set-up, sign-in, first start, checks
#   check                         isolation, limits, Linux tests, difference to the state before
#   stop | start                  the service, also across a reboot
#   rollback                      service and unit away; account and work stay
#   purge                         also the account and its files, after a typed confirmation
set -euo pipefail; export LC_ALL=C.UTF-8
U=claude-hebun N=1006 H=/home/claude-hebun R=$H/hebun-ai S=claude-rc-hebun.service F=/etc/systemd/system/$S
B=/var/lib/claude-hebun-setup HERE=$(dirname "$(readlink -f "$0")") NOTE="Claude for Hebun AI"
NODE=v24.16.0 NSUM=d804845d34eddc21dc1092b519d643ef40b1f58ec5dec5c22b1f4bd8fabde6c9
stop() { echo "STOP: $1" >&2; exit 1; }
root() { [ "$(id -u)" = 0 ] || stop "needs root"; }
ours() { [ "$(getent passwd $U | cut -d: -f3,5)" = "$N:$NOTE" ] || stop "$U is missing or not made by this script"; }

snap() { # everything that must be the same afterwards, without our own account and service
  echo "## units"; systemctl list-units --type=service --state=running --no-legend --plain --no-pager | awk '{print $1}' | grep -vE "^($S|fwupd|systemd-(timedated|hostnamed)|packagekit|apt-|run-)" | sort
  echo "## ports"; ss -tlnH | awk '{print $4}' | sort -u
  echo "## accounts"; getent passwd | grep -v "^$U:" | sha256sum; getent group | grep -v "^$U:" | sha256sum
  echo "## unit files"; find /etc/systemd/system -xdev -type f ! -name "$S" -exec sha256sum {} + | sort -k2 | sha256sum
  echo "## starts"; for s in claude-rc-pilot claude-rc-pp hebun-api docker postgresql@14-main; do echo "$s $(systemctl show -p ActiveState,ActiveEnterTimestamp --value $s | xargs)"; done
}

# Runs a command as the account with exactly the limits and walls of the service file.
as() {
  local k v a=()
  while IFS='=' read -r k v; do
    case $k in ''|'#'*|'['*|ExecStart|Restart|RestartSec) ;; Environment) a+=(-E "$v") ;; *) a+=(-p "$k=$v") ;; esac
  done < <(sed -n '/^\[Service\]/,/^\[Install\]/p' "$HERE/$S")
  systemd-run -q --expand-environment=no --pipe --wait --collect "${a[@]}" -p "WorkingDirectory=${DIR:-$R}" -p RuntimeMaxSec=1800 /bin/bash -euo pipefail -c "$1" < /dev/null
}

preflight() {
  local bad=0 c; t() { if eval "$2" >/dev/null 2>&1; then echo "PASS $1"; else echo "FAIL $1"; bad=1; fi; }
  t "host is asus, x86_64" '[ "$(hostname)" = asus ] && [ "$(uname -m)" = x86_64 ]'
  t "account and uid are free" '! getent passwd $U && ! getent passwd $N && ! getent group $U && ! getent group $N'
  t "nothing is in the way" '[ ! -e $H ] && [ ! -e $F ] && [ ! -e $B ]'
  t "shared slice is 7/8 GB" '[ "$(systemctl show claude.slice -p MemoryHigh,MemoryMax --value | xargs)" = "7516192768 8589934592" ]'
  t "existing services run" 'systemctl is-active claude-rc-pilot claude-rc-pp hebun-api docker postgresql@14-main'
  t "20 GB disk free" '[ "$(df --output=avail -BG /home | tail -1 | tr -dc 0-9)" -ge 20 ]'
  t "6 GB memory available" '[ "$(awk "/MemAvailable/{print int(\$2/1048576)}" /proc/meminfo)" -ge 6 ]'
  t "cgroup v2" '[ -f /sys/fs/cgroup/cgroup.controllers ]'
  for c in git curl xz python3 sha256sum flock ps; do t "$c" "command -v $c"; done
  t "unit file is valid apart from the account" '! systemd-analyze verify "$HERE/$S" 2>&1 | grep -iE "unknown|failed to parse|invalid"'
  [ $bad = 0 ] && echo "PREFLIGHT OK" || stop "preflight"
}

setup() { # BUNDLE BRANCH HEAD, as root
  root; preflight
  [[ "$1" =~ ^[0-9a-f]{64}$ && "$3" =~ ^[0-9a-f]{40}$ && "$2" =~ ^[A-Za-z0-9/_-]+$ ]] || stop "arguments"
  [ "$(sha256sum "$HERE/hebun.bundle" | cut -d' ' -f1)" = "$1" ] || stop "the bundle is not the announced one"
  install -d -m 700 $B; snap > $B/before
  echo "== account"
  useradd --create-home --user-group --uid $N --shell /bin/bash --comment "$NOTE" $U
  chmod 700 $H; passwd -l $U >/dev/null   # no password, no SSH key, no extra group
  install -d -m 700 -o $U -g $U $H/.claude $H/inbox $R
  install -m 600 -o $U -g $U "$HERE/settings.json" "$HERE/CLAUDE.md" $H/.claude/
  install -m 600 -o $U -g $U "$HERE/hebun.bundle" $H/inbox/
  echo "== repository"
  DIR=$H as "cd hebun-ai; git init -q -b unborn .
for s in push.default=nothing credential.helper= commit.gpgSign=false core.hooksPath=/dev/null 'user.name=Claude on ASUS' user.email=claude-hebun@asus.invalid; do git config \"\${s%%=*}\" \"\${s#*=}\"; done
git fetch -q --no-tags ../inbox/hebun.bundle '+refs/heads/*:refs/mac/heads/*'
[ \"\$(git rev-parse 'refs/mac/heads/$2')\" = $3 ] || { echo 'STOP: other commit'; exit 1; }
git fsck --strict --no-dangling; git switch -q -c asus/base $3; rm ../inbox/hebun.bundle
echo \"HEAD \$(git rev-parse HEAD) dirty \$(git status --porcelain | wc -l) remotes \$(git remote | wc -l)\""
  echo "== Node $NODE and Claude Code, in the account only"
  DIR=$H as "t=\$(mktemp -d); curl -fsSL --max-time 300 -o \$t/n.txz https://nodejs.org/dist/$NODE/node-$NODE-linux-x64.tar.xz
echo '$NSUM  '\$t/n.txz | sha256sum -c --quiet; mkdir -p .local/node; tar -xJf \$t/n.txz -C .local/node --strip-components=1 --no-same-owner; node --version
curl -fsSL --max-time 60 -o \$t/i.sh https://claude.ai/install.sh; bash \$t/i.sh stable; rm -rf \$t; .local/bin/claude --version"
  echo "== service"
  install -m 644 "$HERE/$S" $F; systemd-analyze verify $F; systemctl daemon-reload
  echo "SETUP DONE"   # not enabled, not started: the sign-in comes first
}

check() {
  root; ours; local bad=0 t0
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
  no "readable Hebun settings in /etc" 'find /etc /usr/local -iname "*hebun*" -type f -readable 2>/dev/null | grep -v claude-rc-hebun | grep -q .'
  ok "internet" 'curl -fsS -m 20 -o /dev/null https://registry.npmjs.org/'
  echo "## limits"
  ok "4 GB in the kernel" '[ "$(cat /sys/fs/cgroup$(cut -d: -f3 /proc/self/cgroup)/memory.max)" = 4294967296 ]'
  ok "a 6 GB process is killed" 'timeout 120 python3 -c "x = bytearray(6 << 30); x[::4096] = bytes([1]) * len(x[::4096])" && exit 1; grep -q "^oom_kill [1-9]" /sys/fs/cgroup$(cut -d: -f3 /proc/self/cgroup)/memory.events'
  echo "## source and Linux tests"
  ok "clean tree, no remote, no .env" 'test -z "$(git status --porcelain)" && test -z "$(git remote)" && ! find . -name ".env*" -not -path "*/node_modules/*" | grep -q .'
  ok "bridge tests on Linux" 'python3 engineering-bridge/test_bridge.py'
  echo "## service"
  if systemctl is-active -q $S; then t0=$(date +%s); kill -9 "$(systemctl show -p MainPID --value $S)"; sleep 45
    journalctl -u $S --since "@$t0" -o cat --no-pager | grep -q Connected && echo "PASS back after kill -9" || { echo "FAIL not back after kill -9"; bad=1; }
  else echo "NOTE service is not running"; fi
  echo "## difference to the state before"; snap > $B/after; diff $B/before $B/after && echo "PASS nothing else changed" || { echo "FAIL something else changed"; bad=1; }
  [ $bad = 0 ] && echo "CHECK OK" || stop "check"
}

install_all() {
  [ -t 0 ] && [ "$(id -un)" = asus ] || stop "run it as asus in a terminal"
  # sign-in and consent run before the service exists, as the same account
  local A=(sudo -u $U -H env -C $R PATH=$H/.local/bin:/usr/bin:/bin ENABLE_CLAUDEAI_MCP_SERVERS=false)
  echo "### 1/4 Kurulum (sudo parolasi sorulabilir)"; sudo bash "$0" setup "$@"
  echo "### 2/4 Giris: adresi tarayicida ac, verilen kodu BU PENCEREYE yapistir"; "${A[@]}" claude auth login
  echo "### 3/4 Sorulari y ile onayla; baglanti adresi gorununce Ctrl-C"; trap : INT
  "${A[@]}" claude remote-control --name asus-hebun --spawn same-dir --capacity 1 --permission-mode default || true; trap - INT
  echo "### 4/4 Baslatma ve denetim"; sudo bash "$0" start; sleep 20; sudo bash "$0" check
}

rollback() { root; [ -e $F ] || stop "no service"; systemctl disable --now $S; rm $F; systemctl daemon-reload; systemctl reset-failed $S 2>/dev/null || true; echo "service removed; account and work are kept in $H"; }

purge() {
  root; ours; [ ! -e $F ] || stop "run rollback first"; ! pgrep -u $N >/dev/null || stop "processes of $U still run"
  echo "Commits that exist only here:"; runuser -u $U -- git -C $R log --oneline --branches --not --glob=refs/mac 2>/dev/null | head -20 || echo "(no repository)"
  echo "Uncommitted files: $(runuser -u $U -- git -C $R status --porcelain 2>/dev/null | wc -l || true)"
  local a; read -rp "Hesap ve dosyalari kalici silinir. Yaz: sil $U > " a < /dev/tty; [ "$a" = "sil $U" ] || stop "kept"
  userdel -r $U; rm -r $B; echo "account removed"
}

case ${1-} in
  preflight|check|rollback|purge) "$1" ;;
  setup) [ $# = 4 ] || stop "setup BUNDLE BRANCH HEAD"; setup "$2" "$3" "$4" ;;
  install) [ $# = 4 ] || stop "install BUNDLE BRANCH HEAD"; install_all "$2" "$3" "$4" ;;
  stop) root; systemctl disable --now $S; echo "stopped, also after a reboot" ;;
  start) root; ours; systemctl enable --now $S ;;
  *) sed -n '2,9p' "$0"; exit 1 ;;
esac
