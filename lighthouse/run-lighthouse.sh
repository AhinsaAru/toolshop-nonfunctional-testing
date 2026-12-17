#!/usr/bin/env bash
# Lighthouse CI against a local Toolshop, with the score budgets in lighthouserc.json.
# Run from the repo root:  ./lighthouse/run-lighthouse.sh
#
# Env: UI_URL (http://localhost:4200), API_URL (http://localhost:8091), LHCI_VERSION (0.14.x)
# is-on-https, redirects-http and uses-http2 are off in the config because the local target is plain HTTP.
#
# Budgets that fail the build: accessibility >= 0.90 and best practices >= 0.90.
# Warnings only:
#   - performance score, FCP, LCP, TBT: the local UI runs on the Angular dev server (unminified,
#     uncompressed), so load-time numbers mostly measure the dev setup. Make LCP an error again
#     when testing a production build.
#   - CLS: known defect PERF-001 (docs/defects). Make it an error again once fixed.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$SCRIPT_DIR")"
UI_URL="${UI_URL:-http://localhost:4200}"
API_URL="${API_URL:-http://localhost:8091}"
LHCI_VERSION="${LHCI_VERSION:-0.14.x}"

cd "$ROOT"
mkdir -p lighthouse/reports

# Product ids are generated at seed time, so look one up for the product detail page.
PRODUCT_ID="$(node -e '
  fetch(process.argv[1] + "/products?page=1", { headers: { Accept: "application/json" } })
    .then((r) => r.json())
    .then((b) => console.log(b.data[0].id))
    .catch(() => {});
' "$API_URL" || true)"

URLS=("$UI_URL/" "$UI_URL/category/hand-tools" "$UI_URL/contact" "$UI_URL/auth/login")
if [ -n "$PRODUCT_ID" ]; then
  URLS+=("$UI_URL/product/$PRODUCT_ID")
else
  echo "Could not read a product id from $API_URL, skipping the product page" >&2
fi

URL_ARGS=()
for u in "${URLS[@]}"; do URL_ARGS+=("--collect.url=$u"); done

npx --yes "@lhci/cli@$LHCI_VERSION" autorun \
  --config=lighthouse/lighthouserc.json \
  "${URL_ARGS[@]}"
