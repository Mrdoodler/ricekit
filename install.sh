#!/usr/bin/env bash
# ricekit installer: user-local, no sudo. https://github.com/Mrdoodler/ricekit
#   curl -fsSL https://ricekit.vercel.app/install | bash
# Puts the data in ~/.local/share/ricekit and the command in ~/.local/bin/ricekit.
# Env: RICEKIT_REF (branch or tag; default: the latest release), RICEKIT_PREFIX (default ~/.local).
# Arguments are ricekit commands to run right after installing, separated by "+":
#   curl -fsSL https://ricekit.vercel.app/install | bash -s -- makeover zen + claude layout chat
set -euo pipefail
REPO=Mrdoodler/ricekit
REF=${RICEKIT_REF:-}
PREFIX=${RICEKIT_PREFIX:-$HOME/.local}
DATA=$PREFIX/share/ricekit
BIN=$PREFIX/bin

say() { printf '\033[35m›\033[0m %s\n' "$*"; }
die() { printf '\033[31m✗\033[0m %s\n' "$*" >&2; exit 1; }
command -v curl >/dev/null || die "needs curl"
command -v tar >/dev/null || die "needs tar"

tmp=$(mktemp -d); trap 'rm -rf -- "$tmp"' EXIT
if [ -z "$REF" ]; then  # the latest release, so a half-finished push to main never reaches you
  REF=$(curl -fsSLI -o /dev/null -w '%{url_effective}' "https://github.com/$REPO/releases/latest" 2>/dev/null | sed -n 's|.*/releases/tag/\(v[0-9][^/]*\)$|\1|p')
  REF=${REF:-main}
fi
say "downloading ricekit ($REF)"
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/$REF" -o "$tmp/r.tgz" || die "download failed"
mkdir "$tmp/x" && tar -xzf "$tmp/r.tgz" -C "$tmp/x" --strip-components=1
[ -x "$tmp/x/bin/ricekit" ] && [ -d "$tmp/x/share/kitty/themes" ] || die "that download doesn't look like ricekit"

mkdir -p "$PREFIX/share" "$BIN"
rm -rf -- "$DATA.new"; cp -r "$tmp/x/share" "$DATA.new"
cp "$tmp/x/bin/ricekit" "$DATA.new/ricekit"
rm -rf -- "$DATA.old"; [ -d "$DATA" ] && mv "$DATA" "$DATA.old"
mv "$DATA.new" "$DATA"; rm -rf -- "$DATA.old"
ln -sf "$DATA/ricekit" "$BIN/ricekit"
say "installed: $BIN/ricekit"

missing=()
for c in jq fc-list xz; do command -v "$c" >/dev/null || missing+=("$c"); done
if [ ${#missing[@]} -gt 0 ]; then
  if command -v pacman >/dev/null; then pkgs=$(printf '%s\n' "${missing[@]}" | sed 's/fc-list/fontconfig/' | tr '\n' ' '); hint="sudo pacman -S $pkgs"
  else pkgs=$(printf '%s\n' "${missing[@]}" | sed 's/fc-list/fontconfig/; s/^xz$/xz-utils/' | tr '\n' ' '); hint="sudo apt install $pkgs"; fi
  printf '\033[33m!\033[0m optional helpers missing: %s\n  %s\n' "${missing[*]}" "$hint"
fi
case ":$PATH:" in *":$BIN:"*) ;; *) printf '\033[33m!\033[0m %s is not on your PATH yet. open a new shell, or: export PATH="%s:$PATH"\n' "$BIN" "$BIN" ;; esac
if [ $# -gt 0 ]; then
  cmd=()
  run() { [ ${#cmd[@]} -gt 0 ] || return 0; say "ricekit ${cmd[*]}"; "$BIN/ricekit" "${cmd[@]}" || printf '\033[33m!\033[0m "ricekit %s" failed; the rest still runs\n' "${cmd[*]}"; cmd=(); }
  for a in "$@"; do if [ "$a" = + ]; then run; else cmd+=("$a"); fi; done
  run
  printf '\ndone. restart kitty and open a new shell to see everything. changed your mind? ricekit undo\n'
else
  printf '\nnext:  ricekit list makeovers\n       ricekit makeover hacker-hud\n       ricekit help\n'
fi
