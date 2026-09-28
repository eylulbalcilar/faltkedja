#!/bin/bash
# Starts the relayer on a local port and the web app on the public port. The web app
# reaches the relayer through RELAYER_URL, so only the web port is exposed. Data files
# live under /data so they survive restarts when the host mounts a volume there.
set -e
mkdir -p /data/relayer /data/web

export RELAYER_URL="http://127.0.0.1:4000"
export WEB_DATA_DIR="/data/web"
export DEPLOYMENT_FILE="/app/packages/contracts/deployments/base-sepolia.json"
export MESSAGE_INDEX_FILE="/data/relayer/messages.json"
export CASH_INDEX_FILE="/data/relayer/cash.json"
export SUPPLY_INDEX_FILE="/data/relayer/supply.json"
export WHITEFLAG_INDEX_FILE="/data/relayer/whiteflag.json"
export FOOTPRINT_FILE="/data/relayer/footprint.json"
export IDENTITY_PROVIDER="${IDENTITY_PROVIDER:-mock}"
export AI_PROVIDER="${AI_PROVIDER:-mock}"

cd /app/packages/relayer
PORT=4000 corepack pnpm exec tsx src/index.ts &
RELAYER_PID=$!

cd /app/apps/web
corepack pnpm exec next start -p "${PORT:-8080}" &
WEB_PID=$!

# If either server stops, stop the container so the host restarts it.
trap 'kill $RELAYER_PID $WEB_PID 2>/dev/null' TERM INT
wait -n $RELAYER_PID $WEB_PID
kill $RELAYER_PID $WEB_PID 2>/dev/null
exit 1
