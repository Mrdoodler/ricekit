#!/bin/bash
# name: HUD
# description: Powerline on the left, a token and limit meter on the right
. "$(dirname "$0")/_lib.sh"
ARROW=$''; out=""; prev=""
seg(){ [ -n "$prev" ] && out+="$(fg "$prev")$(bg "$1")${ARROW}"; out+="$(bg "$1")$(fg "$2")${B} $3 ${R}"; prev=$1; }
seg "$RK_ACCENT" "$RK_BG" $' '"$dir_name"
[ -n "$branch" ] && seg "$RK_GREEN" "$RK_BG" $' '"$branch"
[ -n "$model" ] && seg "$RK_SURFACE" "$RK_FG" "$model"
out+="${R}$(fg "$prev")${ARROW}${R}"
m="  $(fg "$RK_ACCENT")◈${R} $(fg "$RK_FG")$(k "$tin")↓ $(k "$tout")↑${R}"
[ -n "$ctx" ] && m+="  $(fg "$(heat "$ctx")")ctx $(meterbar "$ctx" 6)${R}"
[ -n "$five" ] && m+="  $(fg "$(heat "$five")")5h ${five}%${R}"
printf '%s%s' "$out" "$m"
