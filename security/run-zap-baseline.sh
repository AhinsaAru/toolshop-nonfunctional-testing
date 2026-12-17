#!/usr/bin/env bash
# OWASP ZAP baseline (passive) scan of the Toolshop UI and API, in Docker.
# Baseline = spider + passive rules only, no attacks; safe for any environment you own.
#
#   ./security/run-zap-baseline.sh                       # UI and API on localhost
#
# The ZAP container uses host networking, so it reaches Toolshop on localhost exactly like a browser.
# Works on Linux (CI) and on Docker Desktop 4.34+ (Windows/macOS) with host networking enabled.
# Do not target host.docker.internal: Toolshop's UI dev server rejects that host name (403).
# Set ZAP_NETWORK="" to run without host networking.
#
# Exit code: 0 clean or warnings only, 1 when a FAIL rule from rules.tsv fires that is not listed
# as in progress in zap/progress.json (known, logged defects).
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ZAP_IMAGE="${ZAP_IMAGE:-ghcr.io/zaproxy/zaproxy:stable}"
UI_TARGET="${UI_TARGET:-http://localhost:4200}"
API_TARGET="${API_TARGET:-http://localhost:8091}"
SPIDER_MINUTES="${SPIDER_MINUTES:-3}"
REPORT_DIR="$SCRIPT_DIR/zap/reports"

mkdir -p "$REPORT_DIR"
cp "$SCRIPT_DIR/zap/rules.tsv" "$REPORT_DIR/rules.tsv"
# Known, logged issues: reported as FAIL-INPROG and do not fail the run. Remove an entry when it is fixed.
cp "$SCRIPT_DIR/zap/progress.json" "$REPORT_DIR/progress.json"
chmod 777 "$REPORT_DIR"   # the ZAP container runs as user zap and writes here

NETWORK_ARGS=()
ZAP_NETWORK="${ZAP_NETWORK-host}"
[ -n "$ZAP_NETWORK" ] && NETWORK_ARGS=(--network "$ZAP_NETWORK")

# Git Bash on Windows: give Docker a Windows path and stop MSYS rewriting /zap/wrk.
MOUNT_DIR="$REPORT_DIR"
if command -v cygpath >/dev/null 2>&1; then
  MOUNT_DIR="$(cygpath -w "$REPORT_DIR")"
  export MSYS_NO_PATHCONV=1
fi

scan() {
  local name="$1" target="$2"; shift 2
  echo "=== ZAP baseline: $name ($target) ==="
  docker run --rm "${NETWORK_ARGS[@]}" \
    -v "$MOUNT_DIR:/zap/wrk:rw" \
    "$ZAP_IMAGE" zap-baseline.py \
      -t "$target" \
      -c rules.tsv \
      -p progress.json \
      -m "$SPIDER_MINUTES" \
      -r "zap-$name.html" \
      -J "zap-$name.json" \
      -w "zap-$name.md" \
      -I \
      "$@"
  # -I: warnings do not fail the run; FAIL rules still return 1.
  local rc=$?
  echo "ZAP $name exit code: $rc"
  return $rc
}

status=0
# The UI is an Angular SPA: -j adds the AJAX spider so client-side routes get crawled.
scan ui "$UI_TARGET" -j || status=1
# The API root lists little; start from the product list so the spider finds linked resources.
scan api "$API_TARGET/products" || status=1

echo "Reports in $REPORT_DIR"
exit $status
