#!/bin/sh
# Builds the game into ../blizzard/ (the folder GitHub Pages serves at /Snowball/blizzard/).
# Needs: rustup target add wasm32-unknown-unknown; cargo install wasm-bindgen-cli --version 0.2.130
# Optional (smaller file): binaryen's wasm-opt on your PATH.
set -e
cd "$(dirname "$0")"
cargo build --release --target wasm32-unknown-unknown
wasm-bindgen --target web --no-typescript --out-dir ../blizzard --out-name blizzard \
  target/wasm32-unknown-unknown/release/blizzard.wasm
if command -v wasm-opt >/dev/null; then
  wasm-opt --strip-debug --strip-producers ../blizzard/blizzard_bg.wasm -o ../blizzard/blizzard_bg.wasm
fi
echo "Built. Bump BUILD in ../blizzard/index.html and the cache name in ../blizzard/sw.js before publishing."
