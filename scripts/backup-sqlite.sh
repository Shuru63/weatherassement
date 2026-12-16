#!/usr/bin/env bash
# SQLite backup script — safe online backup (WAL-aware via sqlite3 .backup).
# Usage: ./scripts/backup-sqlite.sh [db-path] [backup-dir]
set -euo pipefail

DB_PATH="${1:-${DATABASE_URL:-file:./dev.db}}"
DB_PATH="${DB_PATH#file:}"
BACKUP_DIR="${2:-./backups}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$DB_PATH" ".backup '$BACKUP_DIR/weather-intelligence-$TIMESTAMP.db'"
  echo "✅ Backup created: $BACKUP_DIR/weather-intelligence-$TIMESTAMP.db"
else
  cp "$DB_PATH" "$BACKUP_DIR/weather-intelligence-$TIMESTAMP.db"
  echo "✅ Backup created (file copy): $BACKUP_DIR/weather-intelligence-$TIMESTAMP.db"
fi

# Keep only the last 14 backups
ls -1t "$BACKUP_DIR"/weather-intelligence-*.db 2>/dev/null | tail -n +15 | xargs -r rm --
echo "✅ Old backups pruned (retention: 14)"
