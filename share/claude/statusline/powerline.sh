#!/bin/bash
# name: Powerline
# description: Arrow segments for folder, branch, model, context and tokens
. "$(dirname "$0")/_lib.sh"
ARROW=$''; out=""; prev=""
seg(){ [ -n "$prev" ] && out+="$(fg "$prev")$(bg "$1")${ARROW}"; out+="$(bg "$1")$(fg "$2")${B} $3 ${R}"; prev=$1; }
seg "$RK_ACCENT" "$RK_BG" $' '"$dir_name"
[ -n "$branch" ] && seg "$RK_GREEN" "$RK_BG" $' '"$branch"
[ -n "$model" ] && seg "$RK_SURFACE" "$RK_FG" "$model"
[ -n "$ctx" ] && seg "$(heat "$ctx")" "$RK_BG" "ctx ${ctx}%"
[ -n "$tin$tout" ] && seg "$RK_SURFACE" "$RK_FG" "$(k "$tin")↓ $(k "$tout")↑"
out+="${R}$(fg "$prev")${ARROW}${R}"
printf '%s' "$out"
