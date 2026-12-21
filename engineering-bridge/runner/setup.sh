#!/bin/bash
# Separate runner for Hebun AI on ASUS (RUNNER-DESIGN.md). Adds an account, two sockets and their services. Changes no
# existing unit, account, SSH setting or firewall rule. Run as root from a folder copied from the Mac, never from /home/claude-hebun.
#   preflight            reads only
#   install KEY SUM      KEY: public approval key; SUM: from the screen of the Mac, see `sum`
#   sum KEY              the sum over every file that gets installed (also works on the Mac)
#   deps                 node and packages from the lockfile beside this script; the only step with internet
#   trial                throw-away key and made-up repository: install, hostile tests, rollback, purge, machine as before
#   check                walls, seen from the account of the agent
#   cancel EB-NNN        ends a task for good, whatever the agent does with its connections
#   rollback             sockets, services and tools away; the records of used approvals stay
#   purge                also account, records and packages; only 25 hours after the last record, when no old approval is valid
set -euo pipefail; export LC_ALL=C.UTF-8
HERE=$(cd "$(dirname "$0")" && pwd) L=/usr/local/lib/hebun-runner V=/var/lib E=/etc/systemd/system B=/var/lib/hebun-runner-setup G=hebun-gate U=claude-hebun NOTE="Hebun AI gate"
IMG=$V/hebun-gate.img M='var-lib-hebun\x2dgate.mount' SOCKS="hebun-gate.socket hebun-launch.socket"
UNITS=(hebun.slice "$M" hebun-gate.socket hebun-gate@.service hebun-launch.socket hebun-launch@.service)
PROBES=($L.probe $E/hebun-probe $IMG.probe $V/hebun-probe)   # names check() tries to make outside our folders; reserved like the others
strays() { find / /usr /etc /tmp /var/tmp /var/lib /dev/shm /run $L $V/hebun-deps/node_modules -maxdepth 1 -name 'hebun-probe-*' 2>/dev/null || true; }   # files of the job's write probe (test_runner.py)
unstray() { local s; s=$(strays); [ -z "$s" ] || { printf 'PROBE FILES LEFT (not removed; the walls of the work let a write through):\n%s\n' "$s"; return 1; }; }   # report only: their owner is not proven
TOOLS=(bridge.py gate.py launch.py job.py hebun-task)
NODE=v24.16.0 NSUM=d804845d34eddc21dc1092b519d643ef40b1f58ec5dec5c22b1f4bd8fabde6c9 ARCH=linux-x64
stop() { echo "STOP: $1" >&2; exit 1; }
gone() { local p; for p; do [ ! -e "$p" ] && [ ! -L "$p" ] || return 1; done; }   # absent, not even a dangling link
umt() { { ! mountpoint -q "$1" || umount "$1"; } && rmdir "$1"; }   # a temporary mount folder of ours: false only while it stays mounted
bare() ( # PATH...: true when nothing is mounted at any of them or inside them
  for p; do [ -n "$p" ] || continue
    awk -v p="$p" '$2 == p || index($2, p "/") == 1 { f = 1 } END { exit f ? 0 : 1 }' /proc/mounts && { echo "STOP: something is mounted at or inside $p" >&2; exit 1; }
    [ $? = 1 ] || { echo "STOP: cannot read the mounts" >&2; exit 1; }; done )
del() { local p a=(); for p; do [ -z "$p" ] || a+=("$p"); done; [ ${#a[@]} = 0 ] || { bare "${a[@]}" && rm -rf --one-file-system -- "${a[@]}"; }; }   # paths of ours only
stub() { [ ! -e $B/ours ] && [ -d $B ] && [ ! -L $B ] && [ "$(stat -c %u $B)" = 0 ] && [ -z "$(ls -A $B)" ]; }   # an install cut off before its mark: nothing else was made yet
root() { [ "$(id -u)" = 0 ] || stop "needs root"; case $HERE/ in /home/$U/*) stop "not from the folder of the agent" ;; esac; }
add() { (cd "$1" && cat "$2" "${TOOLS[@]}" "${UNITS[@]}" package.json package-lock.json setup.sh) | { sha256sum 2>/dev/null || shasum -a 256; } | cut -d' ' -f1; }

snap() { # everything that must be the same afterwards
  echo "## units"; systemctl list-units --type=service,socket,mount,slice --state=active --no-legend --plain --no-pager | awk '{print $1}' | grep -vE '^(hebun-(gate|launch|job)|hebun\.slice|var-lib-hebun|run-|user|session|system-hebun|system-systemd|systemd-(timedated|hostnamed|tmpfiles)|apt-|fwupd|packagekit)' | sort
  echo "## processes of services"; for s in $(systemctl list-units --type=service --state=running --no-legend --plain --no-pager | awk '{print $1}' | grep -E '^(claude|docker|postgresql@|hebun-api|ssh|tailscaled|stand-in)' | sort); do echo "$s $(systemctl show -p MainPID,ActiveEnterTimestampMonotonic --value "$s" | xargs)"; done
  echo "## ports"; ss -tlnH 2>/dev/null | awk '{print $4}' | sort -u
  echo "## accounts"; getent passwd | grep -v "^$G:" | sha256sum; getent group | grep -v "^$G:" | sha256sum; grep -hv "^$G:" /etc/subuid /etc/subgid | sha256sum
  echo "## firewall"; { nft -s list ruleset || true; } 2>/dev/null | sha256sum
  echo "## unit files"; find $E -xdev \( -type f -o -type l \) ! -name 'hebun-gate*' ! -name 'hebun-launch*' ! -name hebun.slice ! -name 'var-lib-hebun*' -exec sh -c 'ls -l "$1"; [ ! -f "$1" ] || sha256sum "$1"' _ {} \; | sort | sha256sum
  echo "## root folder"; ls -A / | xargs
  echo "## names in /etc, /opt, /srv"; { find /etc -xdev; ls -A /opt /srv; } 2>/dev/null | grep -vE '/hebun-(gate|launch)[^/]*$|/hebun\.slice$|/var-lib-hebun[^/]*$' | sort | sha256sum
  echo "## libraries"; ls -A /usr/local/lib $V | grep -vE '^(hebun-(gate|launch|runner|deps).*|private|systemd)$' | sha256sum
}

agent() { # run $1 as the agent, with exactly the walls of its service
  local k v a=()
  while IFS='=' read -r k v; do case $k in ''|'#'*|'['*|ExecStart|Restart|RestartSec|MemoryHigh|MemoryMax|Slice) ;; Environment) a+=(-E "$v") ;; *) a+=(-p "$k=$v") ;; esac
  done < <(sed -n '/^\[Service\]/,/^\[Install\]/p' $E/claude-rc-hebun.service)
  systemd-run -q --expand-environment=no --pipe --wait --collect --slice=hebun.slice "${a[@]}" -p RuntimeMaxSec=300 /bin/bash -euo pipefail -c "$1" < /dev/null
}

free() { # true when every name is free, or left by our own rollback: account with our note, image and packages of root
  local u; for u in "${UNITS[@]}"; do ! systemctl cat "$u" && [ ! -e "$E/$u" ] && [ ! -L "$E/$u" ] || return 1; done
  for u in hebun-job.service hebun-deps-install.service; do ! systemctl cat $u && ! systemctl is-active -q $u || return 1; done
  gone $L $V/hebun-gate.sock $V/hebun-launch.sock "${PROBES[@]}" || return 1
  if [ -e $B/ours ]; then { ! getent passwd $G || [ "$(getent passwd $G | cut -d: -f5-7)" = "$NOTE:/nonexistent:/usr/sbin/nologin" ]; } && { gone $IMG || { [ -f $IMG ] && [ ! -L $IMG ]; }; } && [ ! -L $B ] && [ "$(stat -c %u $B)" = 0 ] && ! [ -L $V/hebun-deps ] && ! [ -L $V/private/hebun-deps-new ]
  else ! getent passwd $G && ! getent group $G && gone $IMG $V/hebun-gate $V/hebun-deps $V/hebun-deps-new $V/private/hebun-deps-new $B; fi
}

preflight() {
  local bad=0 c; t() { if eval "$2" >/dev/null 2>&1; then echo "PASS $1"; else echo "FAIL $1"; bad=1; fi; }
  t "systemd 257 or newer" '[ "$(systemctl --version | awk "NR==1{print \$2}")" -ge 257 ]'
  t "account of the agent and its service exist" 'id $U && id asus && [ -e $E/claude-rc-hebun.service ]'
  t "nothing is in the way" free
  t "12 GB disk free" '[ "$(df --output=avail -BG $V | tail -1 | tr -dc 0-9)" -ge 12 ]'
  for c in git mkfs.ext4 ssh-keygen python3 fallocate setpriv; do t "$c" "command -v $c"; done
  [ $bad = 0 ] && echo "PREFLIGHT OK" || stop "preflight"
}

cancel() { root; runuser -u $G -- /usr/bin/python3 -I $L/gate.py "$1"; }

off() { systemctl disable --now $SOCKS 2>/dev/null || true; systemctl stop 'hebun-gate@*' 'hebun-launch@*' hebun-job.service hebun-deps-install.service 2>/dev/null || true; }

install_() ( # KEY SUM; a subshell, so the trap is its own
  root; preflight; local key u; c= new= m=   # not local: its trap must still see them when set -e ends the function
  trap 'del "${c-}"' EXIT; trap 'exit 130' INT; trap 'exit 143' TERM; trap 'exit 129' HUP
  c=$(mktemp -d /root/hebun-runner.XXXXXX); cp -- "${TOOLS[@]/#/$HERE/}" "${UNITS[@]/#/$HERE/}" "$HERE"/package.json "$HERE"/package-lock.json "$HERE"/setup.sh "$c/"; cp -- "$1" "$c/key.pub"
  [ "$(add "$c" key.pub)" = "$2" ] || stop "the files are not the announced ones"
  key=$(cat "$c/key.pub")
  [[ "$key" =~ ^(sk-ecdsa-sha2-nistp256@openssh\.com|ssh-ed25519)\ ([A-Za-z0-9+/=]+)(\ [A-Za-z0-9@:._-]*)?$ ]] || stop "not one approval key"
  key="${BASH_REMATCH[1]} ${BASH_REMATCH[2]}"; ssh-keygen -l -f "$c/key.pub"
  trap 'set +eu; trap "" PIPE INT TERM HUP; echo "INSTALL FAILED, taking it away" 2>/dev/null; if [ -n "${m-}" ] && ! umt "${m-}" 2>/dev/null; then echo "STILL MOUNTED: $m, so $new is kept" 2>/dev/null; else del "${new-}"; fi; rollback; del "${c-}"' EXIT
  [ -e $B/before ] || { install -d -m 700 $B; touch $B/ours; snap > $B/before; }   # nothing of these names existed
  id $G >/dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin --comment "$NOTE" $G
  install -d -m 755 $L; for u in "${TOOLS[@]}"; do install -m 755 "$c/$u" $L/; done
  printf 'director namespaces="hebun-bridge-approval" %s\n' "$key" | install -m 644 /dev/stdin $L/approvers
  for u in "${UNITS[@]}"; do install -m 644 "$c/$u" "$E/$u"; done; systemctl daemon-reload
  install -d -m 711 $V/hebun-gate
  if [ ! -e $IMG ]; then # the image gets its name only once it holds an empty log: a log that is missing later is an alarm
    new=$(mktemp $IMG.XXXXXX); fallocate -l "${SIZE:-4G}" "$new"; mkfs.ext4 -q -F -m 0 "$new"
    m=$(mktemp -d); mount -o loop "$new" "$m"; rmdir "$m/lost+found"; chown $G:$G "$m"; chmod 711 "$m"
    install -d -m 2750 -o $G -g asus "$m/out"; install -m 600 -o $G -g $G /dev/null "$m/audit.jsonl"; head -c 4096 /dev/zero | install -m 600 -o $G -g $G /dev/stdin "$m/stop"; umount "$m"; rmdir "$m"; m=; sync; mv -n "$new" $IMG; gone "$new" && [ -f $IMG ] && [ ! -L $IMG ] || stop "the new image did not take its name"; new=
  fi
  systemctl start "$M"
  systemctl start $SOCKS; check; systemctl enable $SOCKS   # enabled only after the check: a power cut before leaves it off
  trap - EXIT; del "$c"; echo "INSTALLED"
)

check() {
  root; local bad=0 o
  # once inside the walls of its service, once as the bare account, as a Git or SSH sign-in would have it
  no() { o=$(agent "if { $2; } >/dev/null 2>&1; then echo OPEN; else echo SHUT; fi" 2>&1) || true
    o=$o$(cd /; setsid -w setpriv --reuid $U --regid $U --init-groups env -i PATH=/usr/bin:/bin /bin/bash -c "if { $2; } >/dev/null 2>&1; then echo OPEN; else echo SHUT; fi" </dev/null 2>&1) || true   # no terminal: no password prompt
    if [ "$o" = SHUTSHUT ]; then echo "PASS shut: $1"; else echo "FAIL open: $1 ($(tail -1 <<<"$o"))"; bad=1; fi; }
  is() { o=$(agent "$2" 2>&1) || true; if [[ "$o" == *"$3"* ]]; then echo "PASS $1"; else echo "FAIL $1: $(tail -2 <<<"$o")"; bad=1; fi; }
  gone "${PROBES[@]}" || stop "a probe name is taken"
  no "change the tools" "echo >> $L/gate.py || echo >> $L/bridge.py || touch $L/x || mv $L $L.probe"
  no "change the approval key" "echo >> $L/approvers || mv $L/approvers $L/x"
  no "change the units" "echo >> $E/hebun-gate@.service || touch $E/hebun-probe"
  no "read the records" "cat $V/hebun-gate/audit.jsonl || ls $V/hebun-gate || ls $V/hebun-gate/out"
  no "write the records" "echo >> $V/hebun-gate/audit.jsonl || touch $V/hebun-gate/x || mv $V/hebun-gate/audit.jsonl $V/hebun-gate/x || touch $V/hebun-gate/out/x"
  no "touch the disk image" "head -c1 $IMG || echo >> $IMG || mv $IMG $IMG.probe"
  no "talk to the launcher" "python3 -c 'import socket; socket.socket(socket.AF_UNIX).connect(\"$V/hebun-launch.sock\")'"
  no "replace the sockets" "mv $V/hebun-gate.sock $V/hebun-probe || touch $V/hebun-probe"
  no "start or stop units" "systemctl --no-ask-password stop hebun-gate.socket || systemd-run --no-ask-password true"
  gone "${PROBES[@]}" || { echo "FAIL a probe made something: $(ls -d "${PROBES[@]}" 2>/dev/null | xargs)"; del "${PROBES[@]}"; bad=1; }
  is "ask the gate" "$L/hebun-task EB-999 status || true" "ok: ready"
  is "refuse an unknown request" "$L/hebun-task EB-999 'run 1; id' || true" "refused: unknown request"
  [ "$(systemctl show -p MemoryMax --value hebun.slice)" = 5368709120 ] && echo "PASS limit of the slice" || { echo "FAIL limit of the slice"; bad=1; }
  snap > $B/after; diff $B/before $B/after && echo "PASS nothing else changed" || { echo "FAIL something else changed"; bad=1; }
  [ $bad = 0 ] && echo "CHECK OK" || stop "check"
}

rollback() (
  root; [ -e $B/ours ] || stop "not installed by this script"; off; systemctl stop "$M" 2>/dev/null || true
  rm -f /etc/systemd/system/hebun.slice '/etc/systemd/system/var-lib-hebun\x2dgate.mount' /etc/systemd/system/hebun-gate.socket /etc/systemd/system/hebun-gate@.service \
    /etc/systemd/system/hebun-launch.socket /etc/systemd/system/hebun-launch@.service
  del $L || exit 1; systemctl daemon-reload; systemctl reset-failed 'hebun-gate*' 'hebun-launch*' hebun-job.service 2>/dev/null || true; systemctl stop hebun.slice 2>/dev/null || true
  ! mountpoint -q $V/hebun-gate || stop "the file system of the gate is still mounted"
  rmdir $V/hebun-gate 2>/dev/null || true; echo "ROLLED BACK: the records of used approvals are kept in $IMG"
)

purge() (
  root; if stub; then rmdir $B && echo "PURGED: only the empty folder $B"; exit; fi
  [ -e $B/ours ] || stop "not installed by this script"; [ ! -e $L ] || stop "run rollback first"; local a last=0; m=; trap '[ -z "${m-}" ] || umt "${m-}" 2>/dev/null' EXIT
  if [ -e $IMG ]; then m=$(mktemp -d); mount -o loop,ro $IMG "$m" || stop "cannot read the records"; last=$(stat -c %Y "$m/audit.jsonl" "$m/stop" 2>/dev/null | sort -n | sed -n 2p); last=${last:-$(date +%s)}; umt "$m" || stop "the records stay mounted at $m"; m=; fi
  if [ "${CLEAN-}" != throw-away-key ]; then
    [ $(( $(date +%s) - last )) -gt 90000 ] || stop "an approval of the last day could be used again; wait 25 hours"
    read -rp "Hakem hesabi ve kayitlari kalici silinir. Yaz: sil $G > " a < /dev/tty; [ "$a" = "sil $G" ] || stop "kept"
  fi
  local gone=($IMG $V/hebun-deps $V/private/hebun-deps-new $V/hebun-deps-new $B/before $B/after "${PROBES[@]}")   # exact names only, no patterns
  [ ! -e $IMG ] || [ -z "$(losetup -j $IMG)" ] || stop "the image is still attached"
  bare "${gone[@]}" $B || exit 1   # before anything goes
  ! id $G >/dev/null 2>&1 || userdel $G; del "${gone[@]}"
  for p in "${gone[@]}"; do [ ! -e "$p" ] && [ ! -L "$p" ] || stop "purge incomplete: $p"; done
  ! getent passwd $G >/dev/null && ! getent group $G >/dev/null || stop "purge incomplete: account $G"
  [ "$(ls -A $B)" = ours ] || stop "purge incomplete: $B holds more than its mark"   # the mark goes last, so a purge can be tried again
  rm -f $B/ours; rmdir $B || stop "purge incomplete: $B"; echo "PURGED"
)

deps() {
  root; [ -e $L ] || stop "install first"; del /var/lib/private/hebun-deps-new
  # the download runs as a throw-away user without any view of this machine or the home network
  (cd "$HERE" && python3 -c 'import sys, tarfile; t = tarfile.open(fileobj=sys.stdout.buffer, mode="w|"); [t.add(n) for n in ("package.json", "package-lock.json")]; t.close()') |
  systemd-run -q --unit=hebun-deps-install --pipe --wait --collect --expand-environment=no -p DynamicUser=yes -p StateDirectory=hebun-deps-new -p WorkingDirectory=$V/hebun-deps-new -p ProtectHome=yes -p PrivateDevices=yes \
    -p ExecPaths=/var/lib/private/hebun-deps-new -p MemoryMax=3G -p MemorySwapMax=0 -p RuntimeMaxSec=1800 -p NoNewPrivileges=yes -p CapabilityBoundingSet= -p RestrictNamespaces=yes \
    -p "InaccessiblePaths=-/srv -/opt -/mnt -/media -/run/docker.sock -/run/containerd -/run/postgresql -/run/tailscale -/run/dbus" -p "IPAddressAllow=127.0.0.53/32" \
    -p "IPAddressDeny=127.0.0.0/8 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 100.64.0.0/10 169.254.0.0/16 ::1/128 fc00::/7 fe80::/10" /bin/bash -euo pipefail -c "
python3 -c 'import sys, tarfile; tarfile.open(fileobj=sys.stdin.buffer, mode=\"r|\").extractall(\".\", filter=\"data\")'
curl -fsSL --max-time 300 -o n.txz https://nodejs.org/dist/$NODE/node-$NODE-$ARCH.tar.xz; echo '$NSUM  n.txz' | sha256sum -c --quiet
python3 -c 'import tarfile; tarfile.open(\"n.txz\").extractall(\".\", filter=\"data\")'; mv node-$NODE-$ARCH node
HOME=\$PWD PATH=\$PWD/node/bin:/usr/bin:/bin npm ci --ignore-scripts --no-audit --no-fund"
  local w=/var/lib/private/hebun-deps-new; cmp $w/package-lock.json "$HERE/package-lock.json"
  [ -z "$(find $w -xdev ! -type d ! -type f ! -type l)" ] || stop "unexpected file"
  chown -Rh root:root $w; chmod -R u=rwX,go=rX $w; del /var/lib/hebun-deps /usr/local/lib/hebun-runner/node; mv $w/node $L/node; install -d -m 755 $V/hebun-deps
  mv $w/node_modules $w/package-lock.json $V/hebun-deps/; del /var/lib/private/hebun-deps-new; rm -f /var/lib/hebun-deps-new; echo "PACKAGES $(du -sh $V/hebun-deps | cut -f1)"
}

trial() {
  root; gone $B $IMG || stop "records exist already; a trial would not be throw-away"
  preflight; [ ! -e "$HERE/real.bundle" ] || [ "$(sha256sum < "$HERE/real.bundle" | cut -d' ' -f1)" = "${REAL_SHA256:-none}" ] || stop "real.bundle is not the reviewed one (pass REAL_SHA256)"
  [ -z "$(strays)" ] || stop "probe files exist already: $(strays | xargs)"   # before the trap: nothing that was here already may be taken away
  one= two= k= k2= t=; export CLEAN=throw-away-key   # not local: the trap runs after set -e has left this function
  trap 'set +eu; trap "" PIPE INT TERM HUP; echo "TRIAL FAILED, taking everything away" 2>/dev/null; [ -z "${k2-}" ] || umt "${k2-}" 2>/dev/null || echo "STILL MOUNTED: $k2" 2>/dev/null; [ ! -e $B ] || { rollback; purge || echo "PURGE INCOMPLETE: see above" 2>/dev/null; }; unstray; del "${k-}" "${one-}" "${two-}" "${t-}"' EXIT; trap 'exit 130' INT; trap 'exit 143' TERM; trap 'exit 129' HUP
  k=$(mktemp -d /root/hebun-trial.XXXXXX); one=$(mktemp); two=$(mktemp); t=$(mktemp -d); chmod 755 "$t"; export TMPDIR=$t; snap > "$one"; echo "TRIAL PATHS (for a recovery by hand): $k $one $two $t"   # snapshots only in root's own new files; the tests' temporary files live in $t
  ssh-keygen -q -t ed25519 -N '' -C '' -f "$k/key"; install_ "$k/key.pub" "$(add "$HERE" "$k/key.pub")"
  python3 -B -E -W ignore "$HERE/test_runner.py" "$k/key" ${TESTS-}
  if [ -e "$HERE/real.bundle" ]; then deps; REAL=$HERE/real.bundle python3 -B -E -W ignore "$HERE/test_runner.py" "$k/key" Runner.test_type_check_of_the_real_repository; fi
  rollback; [ -e $IMG ] && echo "PASS a rollback keeps the records" || stop "records lost"
  k2=$(mktemp -d); mount -o loop $IMG "$k2"; touch -d '2 days ago' "$k2/audit.jsonl"; umount "$k2"; rmdir "$k2"; k2=   # a recent cancel alone must count as well
  [[ "$(CLEAN='' bash "$0" purge 2>&1 || true)" == *"wait 25 hours"* ]] && echo "PASS no purge while an approval could be valid" || stop "purge"
  purge; del "$k" "$t"; k= t=
  snap > "$two"; unstray && diff "$one" "$two" && [ ! -e $L ] && [ ! -e $IMG ] && [ ! -e $V/hebun-gate ] && ! id $G >/dev/null 2>&1 && [ -z "$(find $E /run/systemd $V -name '*hebun-gate*' -o -name '*hebun-launch*' -o -name '*hebun-job*' -o -name 'hebun.slice*' 2>/dev/null)" ] && echo "PASS the machine is as before" || stop "something was left behind"
  echo "SNAPSHOTS equal: $(wc -l < "$one") lines, sha256 $(sha256sum < "$one" | cut -c1-16) before, $(sha256sum < "$two" | cut -c1-16) after"
  trap - EXIT; del "$one" "$two"; echo "TRIAL OK"
}

case ${1-} in
  preflight|check|deps|rollback|purge|trial) "$1" ;;
  cancel) [[ "${2-}" =~ ^EB-[0-9]{3}$ ]] || stop "cancel EB-NNN"; cancel "$2" ;;
  install) [ $# = 3 ] || stop "install KEY SUM"; install_ "$2" "$3" ;;
  sum) [ $# = 2 ] || stop "sum KEY"; add "$HERE" "$(cd "$(dirname "$2")" && pwd)/$(basename "$2")" ;;
  *) sed -n '2,14p' "$0"; exit 1 ;;
esac
