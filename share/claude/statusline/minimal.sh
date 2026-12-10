#!/bin/bash
# name: Minimal
# description: folder · branch · model in plain colored text, nothing else
. "$(dirname "$0")/_lib.sh"
s="$(fg "$RK_ACCENT")${dir_name}${R}"
[ -n "$branch" ] && s+="$(fg "$RK_MUTED") · ${R}$(fg "$RK_GREEN")${branch}${R}"
[ -n "$model" ] && s+="$(fg "$RK_MUTED") · ${model}${R}"
printf '%s' "$s"
