#!/usr/bin/env bash
# Clone (if needed), start, seed and wait for a local Toolshop.
# Used by the GitHub workflows and handy locally.
set -euo pipefail

TOOLSHOP_DIR="${TOOLSHOP_DIR:-.toolshop}"
TOOLSHOP_REPO="${TOOLSHOP_REPO:-https://github.com/testsmith-io/practice-software-testing.git}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
API_URL="${API_URL:-http://localhost:8091}"
UI_URL="${UI_URL:-http://localhost:4200}"
TIMEOUT_S="${TIMEOUT_S:-300}"

if [ ! -d "$TOOLSHOP_DIR/.git" ]; then
  git clone --depth 1 "$TOOLSHOP_REPO" "$TOOLSHOP_DIR"
fi

cd "$TOOLSHOP_DIR"
docker compose -f "$COMPOSE_FILE" up --pull missing -d

wait_for() {
  local url="$1" waited=0
  echo "Waiting for $url ..."
  until curl -fsS -o /dev/null "$url"; do
    sleep 5
    waited=$((waited + 5))
    if [ "$waited" -ge "$TIMEOUT_S" ]; then
      echo "Timed out after ${TIMEOUT_S}s waiting for $url" >&2
      docker compose -f "$COMPOSE_FILE" ps
      docker compose -f "$COMPOSE_FILE" logs --tail 100
      exit 1
    fi
  done
  echo "$url is up"
}

# The API needs the database before seeding; retry the seed until MySQL accepts it.
for i in $(seq 1 30); do
  if docker compose -f "$COMPOSE_FILE" exec -T laravel-api php artisan migrate:fresh --seed --force; then
    # The API caches product responses for 5 minutes; stale entries would point at old product IDs.
    docker compose -f "$COMPOSE_FILE" exec -T laravel-api php artisan cache:clear
    break
  fi
  echo "Seed attempt $i failed, retrying in 5s"
  sleep 5
done

wait_for "$API_URL/products"
wait_for "$UI_URL"
