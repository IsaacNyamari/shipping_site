#!/usr/bin/env bash
# Usage: restore.sh <deploy-path> <db.sql.gz> [uploads.tar.gz]
set -Eeuo pipefail
SHARED="$1/shared"
source "$(dirname "${BASH_SOURCE[0]}")/db-env.sh"
read -r -p "This REPLACES tables in '$DB_NAME'. Type RESTORE to continue: " answer
[[ "$answer" == "RESTORE" ]] || exit 1
pm2 stop eg-agri
gunzip -c "$2" | mysql --defaults-extra-file="$DB_OPTIONS" "$DB_NAME"
if [[ -n "${3:-}" ]]; then tar -xzf "$3" -C "$SHARED"; fi
pm2 start eg-agri
