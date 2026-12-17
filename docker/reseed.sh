#!/usr/bin/env bash
# Reset Toolshop's database to the seeded state AND clear the API cache.
#
# Clearing the cache is required: the API caches product list, detail and search
# responses for 5 minutes (ProductService::CACHE_TTL). After a reseed every product
# gets a new ID, so without cache:clear the API keeps returning old IDs that now 404.
#
#   ./docker/reseed.sh
#   API_CONTAINER=other-laravel-api-1 ./docker/reseed.sh
set -euo pipefail

API_CONTAINER="${API_CONTAINER:-toolshop-laravel-api-1}"

docker exec "$API_CONTAINER" php artisan migrate:fresh --seed --force
docker exec "$API_CONTAINER" php artisan cache:clear
echo "Reseeded and cleared cache in $API_CONTAINER"
