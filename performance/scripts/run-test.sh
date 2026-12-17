#!/usr/bin/env bash
# Run one JMeter plan in non-GUI mode, build the HTML dashboard, then check thresholds.
#
#   ./performance/scripts/run-test.sh load
#   ./performance/scripts/run-test.sh load -Jusers=5 -Jduration=60        # smoke
#   ./performance/scripts/run-test.sh stress -Jstep_users=30
#   ./performance/scripts/run-test.sh spike -Jspike_users=200
#
# Env: JMETER (default: jmeter on PATH), RESULTS_DIR (default: performance/results),
#      SKIP_THRESHOLDS=1 to skip the gate.
set -euo pipefail

TYPE="${1:-}"
case "$TYPE" in
  load|stress|spike) shift ;;
  *) echo "Usage: $0 load|stress|spike [-Jprop=value ...]" >&2; exit 2 ;;
esac

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PERF_DIR="$(dirname "$SCRIPT_DIR")"
PLAN="$PERF_DIR/plans/${TYPE}-test.jmx"
JMETER="${JMETER:-jmeter}"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="${RESULTS_DIR:-$PERF_DIR/results}/${TYPE}-${STAMP}"

mkdir -p "$OUT"
echo "Plan:    $PLAN"
echo "Results: $OUT"

# CSV JTL with a header line, so check-thresholds.py can read it.
"$JMETER" -n \
  -t "$PLAN" \
  -l "$OUT/results.jtl" \
  -j "$OUT/jmeter.log" \
  -e -o "$OUT/dashboard" \
  -Jjmeter.save.saveservice.output_format=csv \
  -Jjmeter.save.saveservice.print_field_names=true \
  -Jusers_csv="$PERF_DIR/data/users.csv" \
  "$@"

# Plain path for the latest run, for CI artifacts and quick local access.
rm -rf "${RESULTS_DIR:-$PERF_DIR/results}/latest"
cp -r "$OUT" "${RESULTS_DIR:-$PERF_DIR/results}/latest"

if [ "${SKIP_THRESHOLDS:-0}" = "1" ]; then
  echo "SKIP_THRESHOLDS=1, not checking thresholds"
  exit 0
fi

# Pick a Python that actually runs (on Windows, python3 can be a Microsoft Store stub).
PY=""
for candidate in python3 python py; do
  if "$candidate" -c "import sys; sys.exit(sys.version_info < (3, 8))" >/dev/null 2>&1; then PY="$candidate"; break; fi
done
[ -n "$PY" ] || { echo "Python 3.8+ is needed for check-thresholds.py" >&2; exit 2; }
case "$TYPE" in
  # A stress run is meant to break the SLA: report where it broke, do not fail.
  stress) "$PY" "$SCRIPT_DIR/check-thresholds.py" "$OUT/results.jtl" --timeline 60 --report-only ;;
  # A spike run breaks the SLA during the burst by design; judge recovery from the 30 s timeline.
  spike)  "$PY" "$SCRIPT_DIR/check-thresholds.py" "$OUT/results.jtl" --timeline 30 --report-only ;;
  *)      "$PY" "$SCRIPT_DIR/check-thresholds.py" "$OUT/results.jtl" ;;
esac
