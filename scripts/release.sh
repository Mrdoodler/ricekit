#!/usr/bin/env bash
# Cut a release: bash scripts/release.sh 0.2.0
# Bumps the version everywhere, rebuilds the site data, commits, tags and pushes.
# GitHub Actions then builds the .deb and attaches it to the release; Vercel redeploys the site from main.
set -euo pipefail
V=${1:?usage: scripts/release.sh <version, like 0.2.0>}
[[ $V =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "version must look like 1.2.3"; exit 1; }
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "commit or stash your changes first"; exit 1; }
git rev-parse "v$V" >/dev/null 2>&1 && { echo "v$V already exists"; exit 1; }
echo "$V" > VERSION
sed -i "s/^RK_VERSION=.*/RK_VERSION=$V/" bin/ricekit
sed -i "s/^pkgver=.*/pkgver=$V/; s/^pkgrel=.*/pkgrel=1/" packaging/arch/PKGBUILD
sed -i "s/\"version\": \"[^\"]*\"/\"version\": \"$V\"/" share/claude/plugins/ricekit/.claude-plugin/plugin.json
node scripts/build-data.mjs >/dev/null
cp install.sh site/install
node tests/site-commands.mjs
git add -A && git commit -qm "release $V" && git tag "v$V"
git push -q && git push -q origin "v$V"
echo "v$V pushed. watch it: gh run list"
