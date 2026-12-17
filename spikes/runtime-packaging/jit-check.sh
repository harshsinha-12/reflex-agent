#!/bin/bash
# Shows whether a compiled Bun binary still has its JIT under each code signature.
set -euo pipefail
export LC_ALL=C

src=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d /tmp/reflex-jit.XXXXXXXX)
trap 'rm -rf "$work"' EXIT
cd "$work"

bun_version=1.4.5
npm install --cache "$work/npm-cache" --prefix "$work/tools" --registry https://registry.npmjs.org \
  --no-save --no-package-lock --ignore-scripts --no-audit --no-fund \
  "@oven/bun-darwin-aarch64@$bun_version" >/dev/null
"$work/tools/node_modules/@oven/bun-darwin-aarch64/bin/bun" build "$src/jit-loop.ts" --compile \
  --outfile loop >/dev/null

cat > allow-jit.plist <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>com.apple.security.cs.allow-jit</key><true/></dict></plist>
PLIST

cp loop adhoc && codesign --force --sign - adhoc 2>/dev/null
cp loop hardened && codesign --force --sign - --options runtime hardened 2>/dev/null
cp loop allow-jit && codesign --force --sign - --options runtime --entitlements allow-jit.plist \
  allow-jit 2>/dev/null

for round in 1 2 3; do
  for variant in adhoc hardened allow-jit; do
    printf 'round %s  %-10s ' "$round" "$variant"
    "./$variant"
  done
done
