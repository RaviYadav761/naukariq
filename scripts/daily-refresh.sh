#!/usr/bin/env bash
# Daily refresh for NaukriQ.
#
#   1. pull new launches from the public feeds into data/manual.json
#   2. rebuild the static site (sitemap lastmod moves with the build)
#   3. zip the two deploy artifacts
#   4. deploy, if a Vercel deploy hook is configured in .deploy-hook
#   5. ping IndexNow so Bing/Yandex see the changed URLs
#   6. write a machine-readable report to /downloads/naukriq-refresh-report.json
#
# Run: bash scripts/daily-refresh.sh
# Exit code is 0 only when every step that was configured succeeded.

set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

REPORT=/downloads/naukriq-refresh-report.json
STAMP=$(date -u +%Y-%m-%dT%H:%M:%SZ)
BEFORE=$(node -e "const m=require('./data/manual.json'); console.log((m.entries||[]).length)" 2>/dev/null || echo 0)

echo "[1/5] collecting new launches"
AUTO_WINDOW_HOURS=${AUTO_WINDOW_HOURS:-36} node scripts/auto-launch.mjs --write > /tmp/collect.json 2>/tmp/collect.err
COLLECT=$?
AFTER=$(node -e "const m=require('./data/manual.json'); console.log((m.entries||[]).length)" 2>/dev/null || echo 0)
ADDED=$((AFTER - BEFORE))
echo "      manual entries: $BEFORE -> $AFTER (+$ADDED)"

echo "[2/5] building"
npm run build > /tmp/build.log 2>&1
BUILD=$?
PAGES=$(grep -o '"html_pages": [0-9]*' /tmp/build.log | head -1 | grep -o '[0-9]*')
MISSING=$(grep -o '"missing_count": [0-9]*' /tmp/build.log | head -1 | grep -o '[0-9]*')
echo "      pages=$PAGES missing=$MISSING exit=$BUILD"

echo "[3/5] packaging"
rm -f /downloads/naukriq-static-out.zip /downloads/naukriq-next-deploy.zip
( cd out && zip -qr /downloads/naukriq-static-out.zip . )
zip -qr /downloads/naukriq-next-deploy.zip . -x "node_modules/*" -x ".next/*" -x "out/*"
echo "      zips written"

echo "[4/5] deploy"
DEPLOY=skipped
if [ -s .deploy-hook ]; then
  HOOK=$(tr -d '\r\n' < .deploy-hook)
  CODE=$(curl -s -o /tmp/hook.out -w '%{http_code}' -X POST "$HOOK")
  DEPLOY="hook:$CODE"
  echo "      deploy hook returned $CODE"
else
  echo "      no .deploy-hook file, deploy left to main"
fi

echo "[5/5] indexnow"
INDEXNOW=skipped
KEY=$(ls out/*.txt 2>/dev/null | head -1)
if [ -n "$KEY" ]; then
  KEYNAME=$(basename "$KEY")
  LIVE=$(curl -s -o /dev/null -w '%{http_code}' "https://naukriq.me/$KEYNAME")
  if [ "$LIVE" = "200" ]; then
    node scripts/indexnow.mjs > /tmp/indexnow.log 2>&1
    INDEXNOW=$(grep -o 'HTTP [0-9]*' /tmp/indexnow.log | head -1 | grep -o '[0-9]*')
    INDEXNOW="http:$INDEXNOW"
  else
    INDEXNOW="key-not-live:$LIVE"
  fi
  echo "      $INDEXNOW"
fi

cat > "$REPORT" <<JSON
{
  "ran_at": "$STAMP",
  "manual_before": $BEFORE,
  "manual_after": $AFTER,
  "added": $ADDED,
  "collect_exit": $COLLECT,
  "build_exit": $BUILD,
  "pages": ${PAGES:-0},
  "missing": ${MISSING:-0},
  "deploy": "$DEPLOY",
  "indexnow": "$INDEXNOW",
  "sources": $(cat /tmp/collect.json 2>/dev/null | python3 -c "import json,sys
try:
    d=json.load(sys.stdin); print(json.dumps(d.get('source_errors',[])))
except Exception:
    print('[]')")
}
JSON
echo "report: $REPORT"
cat "$REPORT"

[ "$BUILD" = "0" ] && [ "${MISSING:-1}" = "0" ] && exit 0
exit 1
