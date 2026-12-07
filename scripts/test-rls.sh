#!/usr/bin/env bash
# Teste les migrations + règles RLS sur un PostgreSQL local jetable.
#   npm run test:rls
# Prérequis : PostgreSQL ≥ 15 installé (initdb / pg_ctl / psql dans le PATH ou /usr/lib/postgresql/*/bin).
# Sur un projet Supabase local (supabase start), on peut aussi lancer directement :
#   psql "$DB_URL" -f supabase/tests/rls.test.sql
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="$(dirname "$(command -v initdb 2>/dev/null || ls -d /usr/lib/postgresql/*/bin/initdb | tail -1)")"
TMP="$(mktemp -d)"
PORT="${PGPORT_TEST:-54329}"
cleanup() { "$PGBIN/pg_ctl" -D "$TMP/data" stop -m fast >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT

RUNAS=""
if [ "$(id -u)" = "0" ]; then
  id postgres >/dev/null 2>&1 || useradd -r postgres
  chown -R postgres "$TMP"; RUNAS="runuser -u postgres --"
fi
$RUNAS "$PGBIN/initdb" -D "$TMP/data" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null
$RUNAS "$PGBIN/pg_ctl" -D "$TMP/data" -o "-p $PORT -k $TMP -c listen_addresses=''" -l "$TMP/log" start >/dev/null
PSQL=(psql -h "$TMP" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)

"${PSQL[@]}" -f "$ROOT/supabase/tests/_local_stubs.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "→ migration $(basename "$f")"
  "${PSQL[@]}" -f "$f" 2>&1 | grep -v "^NOTICE" || true
  "${PSQL[@]}" -c "select 1" >/dev/null
done
echo "→ tests RLS"
"${PSQL[@]}" -f "$ROOT/supabase/tests/rls.test.sql"
echo "✓ Toutes les vérifications RLS sont passées."
