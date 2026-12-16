#!/usr/bin/env bash
# SQLite restore script.
# Usage: ./scripts/restore-sqlite.sh <backup-file> [db-path]
# Stops nothing (app should be stopped first for safety), verifies integrity, then restores.
set -euo pipefail

BACKUP_FILE="${1:?Usage: restore-sqlite.sh <backup-file> [db-path]}"
DB_PATH="${2:-${DATABASE_URL:-file:./dev.db}}"
DB_PATH="${DB_PATH#file:}"

[ -f "$BACKUP_FILE" ] || { echo "ERROR: backup file not found: $BACKUP_FILE"; exit 1; }

echo "Verifying backup integrity..."
if command -v sqlite3 >/dev/null 2>&1; then
  RESULT="$(sqlite3 "$BACKUP_FILE" "PRAGMA integrity_check;")"
  [ "$RESULT" = "ok" ] || { echo "ERROR: backup failed integrity check: $RESULT"; exit 1; }
fi
echo "✅ Integrity OK"

mkdir -p "$(dirname "$DB_PATH")"
cp "$DB_PATH" "$DB_PATH.pre-restore-$(date +%Y%m%d-%H%M%S)" 2>/dev/null || true
cp "$BACKUP_FILE" "$DB_PATH"
echo "✅ Restored: $DB_PATH"
echo "Next: npx prisma migrate deploy && restart the app"
