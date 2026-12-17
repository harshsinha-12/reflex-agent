#!/bin/bash
set -euo pipefail
export LC_ALL=C

src=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d /tmp/reflex-spike.XXXXXXXX)
fixture_pid=
cleanup() {
  if [[ -n "$fixture_pid" ]]; then
    kill "$fixture_pid" 2>/dev/null || true
    wait "$fixture_pid" 2>/dev/null || true
  fi
  rm -rf "$work"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
cd "$work"

if [[ "$(uname -sm)" != "Darwin arm64" ]]; then
  printf '%s\n' 'This spike requires arm64 macOS.' >&2
  exit 1
fi

node_version=22.23.2
bun_version=1.4.5
node_archive="node-v$node_version-darwin-arm64"
curl --fail --location --silent --show-error --retry 2 --max-time 120 \
  "https://nodejs.org/dist/v$node_version/$node_archive.tar.gz" -o node.tar.gz
printf '%s  %s\n' 61130f394c1630d211dd50aecc4353d379480f36d3ac913cd85dbba1aed585c6 node.tar.gz |
  shasum -a 256 -c
tar -xzf node.tar.gz --strip-components=2 "$node_archive/bin/node"
npm install --cache "$work/npm-cache" --prefix "$work/tools" --registry https://registry.npmjs.org \
  --no-save --no-package-lock --ignore-scripts --no-audit --no-fund \
  "@oven/bun-darwin-aarch64@$bun_version" postject@1.0.0-alpha.6
bun="$work/tools/node_modules/@oven/bun-darwin-aarch64/bin/bun"

sw_vers
uname -m
sysctl -n machdep.cpu.brand_string hw.memsize
swift --version
printf 'Node %s; Bun %s\n' "$(./node --version)" "$("$bun" --version)"

"$bun" build "$src/bun.ts" --compile --outfile "$work/bun-runtime"
"$bun" build "$src/node.ts" --target=node --format=cjs --outfile node.cjs
cat > sea.json <<'JSON'
{"main":"node.cjs","output":"sea.blob","disableExperimentalSEAWarning":true}
JSON
./node --experimental-sea-config sea.json
cp node node-runtime
codesign --remove-signature node-runtime
./node "$work/tools/node_modules/postject/dist/cli.js" node-runtime NODE_SEA_BLOB sea.blob \
  --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2 --macho-segment-name NODE_SEA
"$bun" build "$src/bridge.ts" --target=browser --format=iife --outfile bridge.js
printf 'let embeddedScript = "%s"\n' "$(base64 -i bridge.js | tr -d '\n')" > EmbeddedScript.swift
swiftc -O -module-cache-path "$work/swift-cache" "$src/Bench.swift" -o swift-client
cp "$src/Bench.swift" main.swift
swiftc -O -module-cache-path "$work/swift-cache" -D EMBED_JSC main.swift EmbeddedScript.swift -o jsc-host

for artifact in bun-runtime node-runtime jsc-host; do
  codesign --force --sign - "$artifact"
  codesign --verify --strict "$artifact"
  stat -f '%N logical_bytes=%z allocated_512B_blocks=%b' "$artifact"
  otool -L "$artifact"
done

run_harness() {
  local mode=$1 artifact=$2
  if [[ "$artifact" == jsc-host* ]]; then
    "./$artifact" "$mode"
  else
    ./swift-client "$mode" "$work/$artifact" "$work/runtime.sock"
  fi
}

# Measure once all artifacts are built. Run the other probes afterward.
for order in 'bun-runtime node-runtime jsc-host' 'node-runtime jsc-host bun-runtime' \
  'jsc-host bun-runtime node-runtime'; do
  for artifact in $order; do
    printf '\n%s cold\n' "$artifact"
    run_harness cold "$artifact"
    printf '%s steady\n' "$artifact"
    run_harness steady "$artifact"
  done
done

cat > fixture.cnf <<'TLS'
[req]
prompt = no
distinguished_name = name
x509_extensions = extensions
[name]
CN = Reflex local HTTPS fixture
[extensions]
subjectAltName = IP:127.0.0.1
basicConstraints = critical, CA:TRUE
keyUsage = critical, digitalSignature, keyEncipherment, keyCertSign
TLS
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -config fixture.cnf \
  -keyout fixture.key -out fixture.crt 2>openssl.log || { cat openssl.log >&2; exit 1; }
./node "$src/https-fixture.mjs" fixture.key fixture.crt fixture-port &
fixture_pid=$!
for ((attempt = 0; attempt < 100; attempt++)); do
  [[ -s fixture-port ]] && break
  sleep 0.05
done
origin="https://127.0.0.1:$(cat fixture-port)"

probe() {
  local artifact=$1
  if [[ "$artifact" == jsc-host* ]]; then
    "./$artifact" capabilities
  else
    NODE_EXTRA_CA_CERTS="$work/fixture.crt" "./$artifact" probe "$origin" "$work/$artifact.sqlite"
  fi
}

cat > allow-jit.plist <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.cs.allow-jit</key>
  <true/>
</dict>
</plist>
PLIST

smoke_and_probe() {
  local artifact=$1 failed=0
  if run_harness smoke "$artifact"; then
    printf '%s ping and echo: PASS\n' "$artifact"
  else
    printf '%s ping and echo: FAIL\n' "$artifact"
    failed=1
  fi
  if ! probe "$artifact"; then
    printf '%s capability probe: FAIL\n' "$artifact"
    failed=1
  fi
  return "$failed"
}

for artifact in bun-runtime node-runtime jsc-host; do
  printf '\n%s baseline\n' "$artifact"
  smoke_and_probe "$artifact"

  printf '%s hardened without entitlements\n' "$artifact"
  cp "$artifact" "$artifact-hardened"
  codesign --force --sign - --options runtime "$artifact-hardened"
  codesign --verify --strict "$artifact-hardened"
  codesign -dv "$artifact-hardened" 2>&1 | sed -n '/^CodeDirectory/p'
  smoke_and_probe "$artifact-hardened" || true

  printf '%s hardened with allow-jit\n' "$artifact"
  cp "$artifact" "$artifact-jit"
  codesign --force --sign - --options runtime --entitlements allow-jit.plist "$artifact-jit"
  codesign --verify --strict "$artifact-jit"
  smoke_and_probe "$artifact-jit"
done
