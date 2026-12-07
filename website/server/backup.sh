#!/bin/sh
# Nightly Postgres backup for the Supabase free tier, which has none of its own.
#
#   sh backup.sh          dump once, rotate, run the off-VM hooks, then exit
#   sh backup.sh loop     what the `backup` compose service runs: wait for
#                         BACKUP_HOUR_UTC each day and do the above
#
# It writes /data/backups/designlang-<UTC time>.dump (pg_dump custom format,
# already compressed; restore with pg_restore) and keeps the newest BACKUP_KEEP.
#
# Env (all in website/server/.env):
#   BACKUP_DATABASE_URL     required. Supabase: Project Settings > Database >
#                           Connection string > Session pooler (IPv4; the
#                           direct host is IPv6 only on the free tier).
#   BACKUP_DIR              default /data/backups
#   BACKUP_KEEP             default 14
#   BACKUP_HOUR_UTC         default 3 (loop mode)
#   BACKUP_SCHEMAS          default "public auth"
#   BACKUP_RCLONE_REMOTE    optional off-VM copy, e.g. oracle:designlang-backups.
#                           Configure the remote with RCLONE_CONFIG_<NAME>_*
#                           env vars (see README). rclone is installed on
#                           start when this is set.
#   BACKUP_REMOTE_KEEP_DAYS optional: delete remote copies older than this.
#   BACKUP_HOOK             optional shell command run with the new file as $1,
#                           for any other destination (scp, restic, a webhook).
#
# A failed dump leaves older backups alone and exits non-zero. The worker
# emails the owner when the newest backup is more than 36 hours old.

set -eu

DIR="${BACKUP_DIR:-/data/backups}"
KEEP="${BACKUP_KEEP:-14}"
HOUR="${BACKUP_HOUR_UTC:-3}"
SCHEMAS="${BACKUP_SCHEMAS:-public auth}"

log() { echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) [backup] $*"; }

backup_once() {
  if [ -z "${BACKUP_DATABASE_URL:-}" ]; then
    log "BACKUP_DATABASE_URL is not set; nothing to back up"
    return 1
  fi
  mkdir -p "$DIR"
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  file="$DIR/designlang-$stamp.dump"
  tmp="$file.partial"

  schema_args=""
  for s in $SCHEMAS; do schema_args="$schema_args --schema=$s"; done

  log "dumping to $file"
  # shellcheck disable=SC2086
  if ! pg_dump --dbname="$BACKUP_DATABASE_URL" --format=custom --compress=6 \
        --no-owner --no-privileges $schema_args --file="$tmp"; then
    rm -f "$tmp"
    log "pg_dump failed"
    return 1
  fi
  # A dump that cannot be listed cannot be restored; do not keep it.
  if [ ! -s "$tmp" ] || ! pg_restore --list "$tmp" >/dev/null 2>&1; then
    rm -f "$tmp"
    log "dump is empty or unreadable"
    return 1
  fi
  mv "$tmp" "$file"
  date -u +%Y-%m-%dT%H:%M:%SZ > "$DIR/.last-success"
  log "ok: $(du -h "$file" | cut -f1)"

  # Rotation: keep the newest $KEEP.
  ls -1t "$DIR"/designlang-*.dump 2>/dev/null | tail -n +"$((KEEP + 1))" | xargs -r rm -f --

  status=0
  if [ -n "${BACKUP_RCLONE_REMOTE:-}" ]; then
    if rclone copy "$file" "$BACKUP_RCLONE_REMOTE" >/dev/null 2>&1; then
      log "copied to $BACKUP_RCLONE_REMOTE"
      if [ -n "${BACKUP_REMOTE_KEEP_DAYS:-}" ]; then
        rclone delete "$BACKUP_RCLONE_REMOTE" --min-age "${BACKUP_REMOTE_KEEP_DAYS}d" >/dev/null 2>&1 \
          || log "remote cleanup failed"
      fi
    else
      log "rclone copy to $BACKUP_RCLONE_REMOTE failed"
      status=2
    fi
  fi
  if [ -n "${BACKUP_HOOK:-}" ]; then
    if sh -c "$BACKUP_HOOK" backup-hook "$file"; then
      log "hook ok"
    else
      log "hook failed"
      status=2
    fi
  fi
  return "$status"
}

if [ "${1:-}" = "loop" ]; then
  mkdir -p "$DIR"
  : > "$DIR/.enabled"   # tells the worker to expect fresh backups
  if [ -n "${BACKUP_RCLONE_REMOTE:-}" ] && ! command -v rclone >/dev/null 2>&1; then
    apk add --no-cache rclone >/dev/null 2>&1 && log "installed rclone" || log "could not install rclone"
  fi
  log "waiting for ${HOUR}:00 UTC each day, keeping $KEEP"
  while true; do
    today="$(date -u +%Y-%m-%d)"
    now_hour="$(date -u +%H | sed 's/^0//')"
    last="$(cat "$DIR/.last-attempt" 2>/dev/null || true)"
    if [ "$last" != "$today" ] && [ "${now_hour:-0}" -ge "$HOUR" ]; then
      echo "$today" > "$DIR/.last-attempt"
      backup_once || log "backup run failed"
    fi
    sleep 300
  done
else
  backup_once
fi
