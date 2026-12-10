# ricekit status line helpers: sourced by the status line scripts.
# Reads Claude Code's JSON on stdin once and loads the palette chosen by `ricekit claude statusline`.
RK_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=/dev/null
. "$RK_DIR/../palettes.sh"
rk_palette "${RICEKIT_PALETTE:-terminal}"

input=$(cat)
j(){ printf '%s' "$input" | jq -r "$1 // empty" 2>/dev/null; }
cwd=$(j '.workspace.current_dir // .cwd')
dir_name=$(basename "${cwd:-?}")
model=$(j '.model.display_name // .model.id')
ctx=$(j '.context_window.used_percentage'); ctx=${ctx%.*}
tin=$(j '.context_window.total_input_tokens')
tout=$(j '.context_window.total_output_tokens')
usd=$(j '.cost.total_cost_usd')
five=$(j '.rate_limits.five_hour.used_percentage'); five=${five%.*}
week=$(j '.rate_limits.seven_day.used_percentage'); week=${week%.*}
branch=""
if [ -n "$cwd" ] && git -C "$cwd" --no-optional-locks rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  branch=$(git -C "$cwd" --no-optional-locks branch --show-current 2>/dev/null)
fi

# A color is "#rrggbb" or "ansi:N".
fg(){ case $1 in ansi:*) printf '\033[38;5;%sm' "${1#ansi:}";; *) local h=${1#\#}; printf '\033[38;2;%d;%d;%dm' "0x${h:0:2}" "0x${h:2:2}" "0x${h:4:2}";; esac; }
bg(){ case $1 in ansi:*) printf '\033[48;5;%sm' "${1#ansi:}";; *) local h=${1#\#}; printf '\033[48;2;%d;%d;%dm' "0x${h:0:2}" "0x${h:2:2}" "0x${h:4:2}";; esac; }
R=$'\033[0m'; B=$'\033[1m'
k(){ awk -v n="${1:-0}" 'BEGIN{ if (n>=1e6) printf "%.1fM", n/1e6; else if (n>=1e3) printf "%.1fk", n/1e3; else printf "%d", n }'; }
heat(){ if [ "${1:-0}" -ge 85 ]; then echo "$RK_RED"; elif [ "${1:-0}" -ge 60 ]; then echo "$RK_YELLOW"; else echo "$RK_GREEN"; fi; }
meterbar(){
  local p=${1:-0} w=${2:-8} f i s=""
  f=$(( (p * w + 50) / 100 )); [ "$f" -gt "$w" ] && f=$w
  for ((i = 0; i < w; i++)); do if [ "$i" -lt "$f" ]; then s+="▰"; else s+="▱"; fi; done
  printf '%s' "$s"
}
