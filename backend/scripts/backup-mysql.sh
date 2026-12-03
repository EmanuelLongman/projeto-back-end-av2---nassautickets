#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ ! -f "$DIR/.env" ]]; then
  echo "Arquivo backend/.env não encontrado." >&2
  exit 1
fi
set -a
# shellcheck disable=SC1091
source "$DIR/.env"
set +a

: "${DB_HOST:=localhost}"
: "${DB_PORT:=3306}"
: "${DB_USER:?DB_USER não configurado}"
: "${DB_PASSWORD:?DB_PASSWORD não configurado}"
: "${DB_NAME:=nassautickets}"
BACKUP_DIR="${BACKUP_DIR:-$DIR/backups}"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
ARQUIVO="$BACKUP_DIR/${DB_NAME}-$(date +%Y%m%d-%H%M%S).sql.gz"

MYSQL_PWD="$DB_PASSWORD" mysqldump \
  --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
  --single-transaction --routines --triggers --hex-blob "$DB_NAME" | gzip > "$ARQUIVO"
chmod 600 "$ARQUIVO"
echo "Backup criado: $ARQUIVO"
