#!/usr/bin/env bash
# OWASP ZAP baseline (passive) scan of the Toolshop UI and API, in Docker.
# Baseline = spider + passive rules only, no attacks; safe for any environment you own.
#
#   ./security/run-zap-baseline.sh                       # UI and API on localhost
#   UI_TARGET=http://host.docker.internal:4200 API_TARGET=http://host.docker.internal:8091 ./security/run-zap-baseline.sh
#
# Linux uses --network host so the container sees localhost. On Docker Desktop (Windows/macOS)
# use host.docker.internal as shown above.
#
# Exit code: 0 clean or warnings only, 1 when any FAIL rule from rules.tsv fires.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ZAP_IMAGE="${ZAP_IMAGE:-ghcr.io/zaproxy/zaproxy:stable}"
UI_TARGET="${UI_TARGET:-http://localhost:4200}"
API_TARGET="${API_TARGET:-http://localhost:8091}"
SPIDER_MINUTES="${SPIDER_MINUTES:-3}"
REPORT_DIR="$SCRIPT_DIR/zap/reports"

mkdir -p "$REPORT_DIR"
cp "$SCRIPT_DIR/zap/rules.tsv" "$REPORT_DIR/rules.tsv"
chmod 777 "$REPORT_DIR"   # the ZAP container runs as user zap and writes here

NETWORK_ARGS=()
if [ "$(uname -s)" = "Linux" ]; then NETWORK_ARGS=(--network host); fi

scan() {
  local name="$1" target="$2"; shift 2
  echo "=== ZAP baseline: $name ($target) ==="
  docker run --rm "${NETWORK_ARGS[@]}" \
    -v "$REPORT_DIR:/zap/wrk:rw" \
    "$ZAP_IMAGE" zap-baseline.py \
      -t "$target" \
      -c rules.tsv \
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
