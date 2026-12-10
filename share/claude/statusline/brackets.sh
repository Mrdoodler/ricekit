#!/bin/bash
# name: Brackets
# description: [folder] [branch] [model] [ctx 42%] in plain ASCII, no special glyphs
. "$(dirname "$0")/_lib.sh"
br(){ printf '%s[%s]%s ' "$(fg "$1")" "$2" "$R"; }
s="$(br "$RK_ACCENT" "$dir_name")"
[ -n "$branch" ] && s+="$(br "$RK_GREEN" "$branch")"
[ -n "$model" ] && s+="$(br "$RK_MUTED" "$model")"
[ -n "$ctx" ] && s+="$(br "$(heat "$ctx")" "ctx ${ctx}%")"
[ -n "$tin$tout" ] && s+="$(br "$RK_MUTED" "$(k "$tin") in $(k "$tout") out")"
printf '%s' "$s"
