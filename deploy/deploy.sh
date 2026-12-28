#!/usr/bin/env bash
# Usage: deploy.sh <deploy-path> <commit-sha> <release.tar.gz>
# Layout: <deploy-path>/{current -> releases/<sha>, releases/, shared/{.env,uploads,backups,logs}}
set -Eeuo pipefail
APP=$1 SHA=$2 ARCHIVE=$3
RELEASE="$APP/releases/$SHA"
SHARED="$APP/shared"

[[ -f "$SHARED/.env" ]] || { echo "Missing $SHARED/.env"; exit 1; }
mkdir -p "$APP/releases" "$SHARED/uploads" "$SHARED/backups" "$SHARED/logs"
previous=$(readlink -f "$APP/current" || true)
[[ "$previous" == "$RELEASE" ]] && previous=""

rm -rf "$RELEASE" && mkdir -p "$RELEASE"
tar -xzf "$ARCHIVE" -C "$RELEASE" && rm -f "$ARCHIVE"
ln -sfn "$SHARED/.env" "$RELEASE/.env"
printf '%s' "$SHA" > "$RELEASE/.commit"

cd "$RELEASE"
npm ci --omit=dev --no-audit --no-fund
npm run db:generate

echo "Backing up database before migrating"
bash deploy/backup.sh "$APP"
npm run db:migrate

activate() {
  ln -sfn "$1" "$APP/current.tmp" && mv -Tf "$APP/current.tmp" "$APP/current"
  APP_DIR="$APP" APP_COMMIT="$2" pm2 startOrReload "$APP/current/deploy/ecosystem.config.cjs" --update-env
}

healthy() {
  local port
  port=$(grep -E '^PORT=' "$SHARED/.env" | cut -d= -f2)
  for _ in $(seq 1 30); do
    curl -fsS "http://127.0.0.1:${port:-4000}/api/health" 2>/dev/null | grep -q "\"commit\":\"$1\"" && return 0
    sleep 2
  done
  return 1
}

activate "$RELEASE" "$SHA"
if ! healthy "$SHA"; then
  echo "Health check FAILED for $SHA"
  if [[ -n "$previous" && -d "$previous" ]]; then
    echo "Rolling back to $(basename "$previous"). Database migrations are not reverted."
    activate "$previous" "$(cat "$previous/.commit")"
  fi
  exit 1
fi
pm2 save
ls -1dt "$APP"/releases/* | tail -n +6 | xargs -r rm -rf
echo "Deployed $SHA; health check passed."
