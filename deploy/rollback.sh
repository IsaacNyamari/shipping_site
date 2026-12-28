#!/usr/bin/env bash
# Usage: rollback.sh <deploy-path> <commit-sha>. Code only; restore a backup to revert data.
set -Eeuo pipefail
APP=$1 RELEASE="$1/releases/$2"
[[ -d "$RELEASE" ]] || { echo "No such release. Available:"; ls -1t "$APP/releases"; exit 1; }
ln -sfn "$RELEASE" "$APP/current.tmp" && mv -Tf "$APP/current.tmp" "$APP/current"
APP_DIR="$APP" APP_COMMIT="$2" pm2 startOrReload "$APP/current/deploy/ecosystem.config.cjs" --update-env
pm2 save
