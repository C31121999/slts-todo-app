#!/usr/bin/env bash
# End-to-end tests against the running Docker stack (http://localhost:3000).
set -euo pipefail
cd "$(dirname "$0")/.."

docker compose up --build -d
echo "Waiting for the app..."
for _ in $(seq 1 60); do
  if curl -fsS http://localhost:3000/api/health >/dev/null 2>&1; then break; fi
  sleep 2
done

cd e2e
npm ci
npx playwright install --with-deps chromium
npx playwright test
