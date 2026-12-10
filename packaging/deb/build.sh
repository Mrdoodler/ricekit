#!/usr/bin/env bash
# Builds dist/ricekit_<version>_all.deb (and a stable-named copy ricekit_all.deb for the website link).
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); cd "$ROOT"
V=$(cat VERSION); P=$(mktemp -d)/ricekit_${V}_all
make install PREFIX=/usr DESTDIR="$P" >/dev/null
mkdir -p "$P/DEBIAN" dist
cat > "$P/DEBIAN/control" <<CTRL
Package: ricekit
Version: $V
Section: utils
Priority: optional
Architecture: all
Depends: bash (>= 4.4), curl, jq, xz-utils, fontconfig
Recommends: kitty, fzf
Suggests: starship, eza, bat, zoxide, fastfetch
Maintainer: Mrdoodler <noreply@github.com>
Homepage: https://ricekit.vercel.app
Description: outfits for kitty and Claude Code
 Themes, looks, tab bars, shell prompts and full makeovers for the kitty
 terminal, plus a Claude Code plugin with layouts, palettes and a live token
 meter. Every change can be undone with 'ricekit undo'.
CTRL
dpkg-deb --root-owner-group --build "$P" "dist/ricekit_${V}_all.deb" >/dev/null
cp "dist/ricekit_${V}_all.deb" dist/ricekit_all.deb
echo "dist/ricekit_${V}_all.deb"
