#!/usr/bin/env bash
# Usage: backup.sh <deploy-path>. Dumps the database and uploads; keeps 14 days.
set -Eeuo pipefail
umask 077
SHARED="$1/shared"
OUT="$SHARED/backups"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$OUT"
source "$(dirname "${BASH_SOURCE[0]}")/db-env.sh"
mysqldump --defaults-extra-file="$DB_OPTIONS" --single-transaction --no-tablespaces --routines "$DB_NAME" | gzip > "$OUT/db-$STAMP.sql.gz"
tar -czf "$OUT/uploads-$STAMP.tar.gz" -C "$SHARED" uploads
find "$OUT" -type f -mtime +14 -delete
echo "Backup written: $STAMP"
