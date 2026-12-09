#!/bin/sh
# A real PostgreSQL for development, with no root and no apt install.
#
# The Ubuntu 14 package is downloaded from a public mirror, unpacked with
# dpkg-deb into a prefix, and initialised as the current user. The server then
# runs on 127.0.0.1:5433 with trust auth, which is fine for a throwaway
# development cluster and nothing else.
#
#   server/scripts/local-postgres.sh start     # download if needed, init, start
#   server/scripts/local-postgres.sh stop
#   server/scripts/local-postgres.sh status
#   server/scripts/local-postgres.sh psql      # interactive shell
#
# Then:
#   export DATABASE_URL="postgresql://sakinah@127.0.0.1:5433/sakinah?schema=public"
set -e

VERSION=14.24-0ubuntu0.22.04.1
PREFIX=${PG_PREFIX:-/tmp/sakinah-pg}
PORT=${PG_PORT:-5433}
MIRROR=${PG_MIRROR:-https://mirrors.edge.kernel.org/ubuntu}
DB=sakinah
BIN=$PREFIX/root/usr/lib/postgresql/14/bin
DATA=$PREFIX/data

start() {
  if [ ! -x "$BIN/postgres" ] || [ ! -x "$BIN/psql" ]; then
    echo "downloading postgresql-14 and postgresql-client-14 $VERSION"
    mkdir -p "$PREFIX/deb" "$PREFIX/root"
    ( cd "$PREFIX/deb" &&
      for pkg in postgresql-14 postgresql-client-14; do
        deb="${pkg}_${VERSION}_amd64.deb"
        # A package left half-downloaded by an interrupted run must not be
        # unpacked, so the file is only kept once dpkg-deb can read it, and the
        # download resumes rather than starting again from nothing.
        if ! dpkg-deb -I "$deb" >/dev/null 2>&1; then
          echo "downloading $deb (about 18 MB in total, this can take a few minutes)"
          # The mirror answers quickly and then sometimes stalls mid-transfer,
          # so a transfer that drops under 2 KB/s for 25 s is abandoned and
          # retried rather than held open for the whole ten minutes.
          if ! curl -f -sS --retry 3 --retry-delay 3 --max-time 600 \
               --connect-timeout 20 --speed-limit 2048 --speed-time 25 \
               -o "$deb.part" "$MIRROR/pool/main/p/postgresql-14/$deb"; then
            echo "could not download $deb from $MIRROR" >&2
            echo "set PG_MIRROR to a mirror that carries postgresql-14, for example" >&2
            echo "  PG_MIRROR=https://archive.ubuntu.com/ubuntu $0 start" >&2
            exit 1
          fi
          mv "$deb.part" "$deb"
        fi
        dpkg-deb -x "$deb" "$PREFIX/root"
      done )
  fi
  if [ ! -d "$DATA" ]; then
    echo "initialising a cluster in $DATA"
    "$BIN/initdb" -D "$DATA" -U sakinah --auth=trust -E UTF8 >/dev/null
  fi
  if "$BIN/pg_ctl" -D "$DATA" status >/dev/null 2>&1; then
    echo "already running"
  else
    "$BIN/pg_ctl" -D "$DATA" -l "$PREFIX/server.log" \
      -o "-p $PORT -k /tmp -c listen_addresses=127.0.0.1" start
  fi
  # createdb is idempotent enough: it only runs when the database is missing.
  if ! "$BIN/psql" -h 127.0.0.1 -p "$PORT" -U sakinah -d postgres -tAc \
      "select 1 from pg_database where datname = '$DB'" | grep -q 1; then
    "$BIN/createdb" -h 127.0.0.1 -p "$PORT" -U sakinah "$DB"
    echo "created database $DB"
  fi
  echo "DATABASE_URL=\"postgresql://sakinah@127.0.0.1:$PORT/$DB?schema=public\""
}

case "${1:-start}" in
  start) start ;;
  stop) "$BIN/pg_ctl" -D "$DATA" stop -m fast ;;
  status) "$BIN/pg_ctl" -D "$DATA" status ;;
  psql) "$BIN/psql" -h 127.0.0.1 -p "$PORT" -U sakinah -d "$DB" ;;
  *) echo "usage: $0 [start|stop|status|psql]" >&2; exit 2 ;;
esac
