#!/bin/bash
# name: Usage meter
# description: Token counts, a context bar, 5-hour and weekly limits, and estimated cost
. "$(dirname "$0")/_lib.sh"
sep="$(fg "$RK_MUTED") │ ${R}"
s="$(fg "$RK_ACCENT")${B}◈${R} $(fg "$RK_FG")$(k "$tin")↓ $(k "$tout")↑${R}"
[ -n "$ctx" ] && s+="${sep}$(fg "$RK_MUTED")ctx ${R}$(fg "$(heat "$ctx")")$(meterbar "$ctx") ${ctx}%${R}"
[ -n "$five" ] && s+="${sep}$(fg "$RK_MUTED")5h ${R}$(fg "$(heat "$five")")$(meterbar "$five" 6) ${five}%${R}"
[ -n "$week" ] && s+="${sep}$(fg "$RK_MUTED")7d ${R}$(fg "$(heat "$week")")$(meterbar "$week" 6) ${week}%${R}"
[ -n "$usd" ] && s+="${sep}$(fg "$RK_MUTED")~\$$(printf '%.2f' "$usd")${R}"
[ -n "$model" ] && s+="${sep}$(fg "$RK_MUTED")${model}${R}"
printf '%s' "$s"
