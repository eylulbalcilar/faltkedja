#!/bin/bash
# Shows the platform to someone remote without deploying it: starts the relayer and a
# production build of the web app on this machine if they are not running, then opens a
# public address to the web app with ngrok, on the account's fixed free domain, so the
# link stays the same from one run to the next. It lives as long as this script runs and
# the laptop is awake. Test network only.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOGS="$ROOT/deploy/logs"; mkdir -p "$LOGS"

listening() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }

if ! listening 4000; then
  echo "starting the relayer on port 4000"
  (cd "$ROOT/packages/relayer" && nohup corepack pnpm dev > "$LOGS/relayer.log" 2>&1 &)
  sleep 4
fi

if ! listening 3200; then
  echo "building and starting the web app on port 3200"
  (cd "$ROOT/apps/web" && corepack pnpm exec next build > "$LOGS/web-build.log" 2>&1)
  (cd "$ROOT/apps/web" && nohup corepack pnpm exec next start -p 3200 > "$LOGS/web.log" 2>&1 &)
  sleep 4
fi

curl -sf http://localhost:3200/ > /dev/null && echo "web app is up" || { echo "web app did not start, see deploy/logs/web.log"; exit 1; }
curl -sf http://localhost:4000/health > /dev/null && echo "relayer is up" || { echo "relayer did not start, see deploy/logs/relayer.log"; exit 1; }

echo "keeping the laptop awake while the tunnel runs"
caffeinate -dims -w $$ &

DOMAIN="${DEMO_DOMAIN:-lactational-contrasty-debora.ngrok-free.dev}"
# The free domain can be served by one agent at a time, so an earlier agent is stopped first.
if pgrep -x ngrok > /dev/null; then echo "stopping the ngrok agent already running"; pkill -x ngrok; sleep 2; fi
echo "opening https://$DOMAIN (first visit shows a one-click ngrok notice)"
exec ngrok http --url="$DOMAIN" 3200
