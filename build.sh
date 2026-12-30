#!/bin/sh
set -eu
cd "$(dirname "$0")/engine"
blood test
blood check
blood lint
blood build --target wasm32-unknown-unknown --emit cdylib --opt 1 -o ../engine.wasm
