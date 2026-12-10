#!/usr/bin/env bash
# Runs inside a throwaway container (see tests/run.sh). Exercises every kitty-side command and undo.
set -euo pipefail
RK=${RK:-/src/bin/ricekit}
export HOME=$(mktemp -d) NO_COLOR=1
pass=0; fail() { echo "FAIL: $*"; exit 1; }
t() { echo "--- $*"; "$@" || fail "$*"; pass=$((pass+1)); }

t $RK version
t $RK list themes >/dev/null
t $RK doctor
echo 'font_size 11' > /dev/null
mkdir -p $HOME/.config/kitty && printf 'font_size 11\n' > $HOME/.config/kitty/kitty.conf
echo 'echo hi' > $HOME/.bashrc
t $RK theme tokyo-night
grep -q 'include ricekit/ricekit.conf' $HOME/.config/kitty/kitty.conf || fail "include missing"
grep -q '^background #1a1b26' $HOME/.config/kitty/ricekit/theme.conf || fail "theme not written"
t $RK theme tokyo-night   # twice: include must not duplicate
[ "$(grep -c 'include ricekit/ricekit.conf' $HOME/.config/kitty/kitty.conf)" = 1 ] || fail "include duplicated"
for id in $($RK list looks | awk '{print $1}'); do t $RK look "$id"; done
[ -f $HOME/.config/kitty/tab_bar.py ] || fail "tab bar not copied"
t $RK tabbar none
[ ! -f $HOME/.config/kitty/tab_bar.py ] || fail "tab bar not removed"
for id in $($RK list prompts | awk '{print $1}'); do t $RK prompt "$id"; done
grep -q '>>> ricekit >>>' $HOME/.bashrc || fail "shell block missing"
[ "$(grep -c '>>> ricekit >>>' $HOME/.bashrc)" = 1 ] || fail "shell block duplicated"
bash -n $HOME/.bashrc || fail "bashrc syntax"
for id in $($RK list makeovers | awk '{print $1}'); do t $RK makeover "$id"; done
bash -n $HOME/.bashrc || fail "bashrc syntax after makeovers"
grep -q 'eval "$(starship init bash)"' $HOME/.bashrc || fail "starship init missing"
# undo everything, newest first, and expect the original files back
while ls $HOME/.local/state/ricekit/backups/*/ >/dev/null 2>&1; do $RK undo >/dev/null || fail undo; done
[ "$(cat $HOME/.config/kitty/kitty.conf)" = "font_size 11" ] || fail "kitty.conf not restored: $(cat $HOME/.config/kitty/kitty.conf)"
[ "$(cat $HOME/.bashrc)" = "echo hi" ] || fail "bashrc not restored"
[ ! -e $HOME/.config/kitty/ricekit/theme.conf ] || fail "theme.conf left behind"
$RK theme nope 2>/dev/null && fail "bad id accepted"
$RK undo 2>/dev/null && fail "undo with nothing should fail"
echo "ALL PASS ($pass checks) on $(. /etc/os-release; echo $PRETTY_NAME)"
