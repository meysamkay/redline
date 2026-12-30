#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.blood/bin:$PATH"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
if ! command -v blood >/dev/null; then
  curl -fsSL https://blood-lang.org/install.sh -o "$tmp/install.sh"
  sh "$tmp/install.sh"
fi
cd "$tmp"
blood --version
blood new hello
cd hello
blood test
blood check
blood lint
blood build
blood run
