#!/bin/bash
# On ASUS, inside the service: bring the tools of the Mac into asus/base. update.sh BUNDLE FULL_COMMIT [rehearse-failure]
# The new version is tried on a detached HEAD; asus/base moves forward only after every test passed there.
set -euo pipefail; export LC_ALL=C.UTF-8 PYTHONDONTWRITEBYTECODE=1
BUNDLE=$1 WANT=$2 REF=refs/mac/heads/feat/engineering-bridge; cd "$(git rev-parse --show-toplevel)"
stop() { echo "STOP: $1"; exit 1; }
exec 9> "$(git rev-parse --git-common-dir)/bridge-update.lock"; flock -n 9 || stop "another update runs"
# the two locks of bridge.py: no task can start or run while the tools change
G=$(git rev-parse --git-common-dir)/engineering-bridge; mkdir -p "$G"; exec 7>> "$G/run.lock" 8>> "$G/audit.lock"; flock -n 7 && flock -n 8 || stop "a task command runs"
for t in engineering-bridge/tasks/EB-*.md; do
  s=$(python3 engineering-bridge/bridge.py status "$(basename "$t" .md)" --as human 2>&1) || stop "$(basename "$t" .md): $s"; case $s in ready|done|blocked|cancelled) ;; *) stop "$(basename "$t" .md): $s" ;; esac
done; echo "PASS no active task"
[ ! -d engineering-bridge/__pycache__ ] || rm -r engineering-bridge/__pycache__   # left by an older test run
[ -z "$(git status --porcelain)" ] || stop "the work tree has changes"
WAS=$(git symbolic-ref --short HEAD) OLD=$(git rev-parse HEAD) BASE=$(git rev-parse asus/base)
case $WAS in asus/*) ;; *) stop "on $WAS" ;; esac
back() { git switch -q "$WAS"; [ "$(git rev-parse HEAD) $(git rev-parse asus/base) $(git status --porcelain)" = "$OLD $BASE " ] && echo "ROLLED BACK to $WAS ${OLD:0:8}, asus/base ${BASE:0:8}" || echo "ROLLBACK INCOMPLETE"; }
git bundle verify -q "$BUNDLE"; git -c transfer.fsckObjects=true fetch -q --no-tags --no-write-fetch-head --atomic "$BUNDLE" "refs/heads/*:refs/mac/heads/*"
[ "$(git rev-parse $REF)" = "$WANT" ] && echo "PASS commit ${WANT:0:8} arrived whole" || stop "other commit"
git merge-base --is-ancestor "$BASE" "$WANT" || stop "asus/base would not move forward"
trap back EXIT; git switch -q --detach "$WANT"; git fsck --strict --no-dangling "$WANT"
[ "${3-}" != rehearse-failure ] || stop "failure on purpose"
for t in test_bridge test_sync; do o=$(python3 -W ignore engineering-bridge/$t.py 2>&1) && echo "PASS $t: $(grep -E '^Ran' <<<"$o")" || { tail -15 <<<"$o"; stop "$t"; }; done
[ "$(BRIDGE_BOX=$(dirname "$BUNDLE") python3 engineering-bridge/sync.py take)" = "nothing new" ] && echo "PASS the same bundle again brings nothing" || stop "second take"
[ -z "$(git status --porcelain)" ] || stop "the tests left files"
trap - EXIT; git switch -q asus/base; git merge -q --ff-only "$WANT"; echo "UPDATED asus/base ${BASE:0:8} -> $(git rev-parse --short=8 HEAD)"
