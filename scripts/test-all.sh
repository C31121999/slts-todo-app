#!/usr/bin/env bash
# Runs the backend (PHPUnit) and frontend (Vitest) suites inside Docker.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Backend tests (PHPUnit)"
docker compose run --rm --no-deps backend php artisan test

echo "==> Frontend tests (Vitest)"
docker compose --profile test run --rm frontend-tests
