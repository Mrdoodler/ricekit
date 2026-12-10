#!/usr/bin/env bash
# Run the CLI tests in Debian and Arch containers: bash tests/run.sh
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
docker run --rm -v "$ROOT:/src:ro" -e RICEKIT_NO_FONTS=1 debian:stable bash -c \
  'apt-get update -qq >/dev/null && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq curl ca-certificates jq xz-utils fontconfig procps >/dev/null && bash /src/tests/cli.sh'
docker run --rm -v "$ROOT:/src:ro" -e RICEKIT_NO_FONTS=1 archlinux:latest bash -c \
  'pacman -Sy --noconfirm --needed curl jq xz fontconfig procps-ng >/dev/null 2>&1 && bash /src/tests/cli.sh'
