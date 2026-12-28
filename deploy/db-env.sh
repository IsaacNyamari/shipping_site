# Sourced by backup.sh and restore.sh. Writes a private MySQL options file from DATABASE_URL,
# so the password never appears in the process list. Sets DB_NAME and DB_OPTIONS.
url=$(grep -E '^DATABASE_URL=' "$SHARED/.env" | cut -d= -f2- | tr -d '"')
DB_OPTIONS=$(mktemp)
chmod 600 "$DB_OPTIONS"
trap 'rm -f "$DB_OPTIONS"' EXIT
DB_NAME=$(DATABASE_URL="$url" DB_OPTIONS="$DB_OPTIONS" node -e '
const u = new URL(process.env.DATABASE_URL);
const d = decodeURIComponent;
require("fs").writeFileSync(process.env.DB_OPTIONS,
  `[client]\nhost=${u.hostname}\nport=${u.port || 3306}\nuser=${d(u.username)}\npassword="${d(u.password).replace(/["\\]/g, "\\$&")}"\n`);
process.stdout.write(d(u.pathname.slice(1)));
')
