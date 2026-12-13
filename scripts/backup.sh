#!/bin/sh
# Nightly snapshot of everything the admin panel writes: posts and uploads.
# Plain shell on purpose — a backup must not depend on an LLM or the gateway.
set -eu
DEST=/home/omo/backups/blog
SRC=/home/omo/github/blog/content
mkdir -p "$DEST"
STAMP=$(date +%Y%m%d-%H%M)
tar -czf "$DEST/content-$STAMP.tar.gz" -C "$(dirname "$SRC")" "$(basename "$SRC")"
# keep 30 days, drop anything older
find "$DEST" -name 'content-*.tar.gz' -mtime +30 -delete
# a zero-byte archive means tar died mid-write; keep the last good one
find "$DEST" -name 'content-*.tar.gz' -size 0 -delete
ls -1t "$DEST"/content-*.tar.gz | tail -n +31 | xargs -r rm -f
echo "backup ok: $DEST/content-$STAMP.tar.gz ($(du -h "$DEST/content-$STAMP.tar.gz" | cut -f1))"
