#!/bin/sh
set -e

echo "[startup] Checking for legacy schema..."
node /app/server/dist/db/reset.js || true

echo "[startup] Running DB migrations..."
cd /app/server && npx drizzle-kit push

echo "[startup] Starting server..."
exec node /app/server/dist/index.js
