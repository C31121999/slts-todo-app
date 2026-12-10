#!/usr/bin/env bash
set -euo pipefail

# Generate an app key if the environment did not supply one.
if [ -z "${APP_KEY:-}" ]; then
    export APP_KEY="$(php artisan key:generate --show)"
fi

if [ "${1:-}" = "serve" ]; then
    echo "Waiting for the database and running migrations..."
    for attempt in $(seq 1 30); do
        if php artisan migrate --force --no-interaction; then
            break
        fi
        if [ "$attempt" -eq 30 ]; then
            echo "Database never became ready." >&2
            exit 1
        fi
        sleep 2
    done
    exec php artisan serve --host=0.0.0.0 --port=8000
fi

# Any other command (e.g. `php artisan test`) runs as-is.
exec "$@"
