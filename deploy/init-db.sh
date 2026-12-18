#!/usr/bin/env bash
set -euo pipefail

# The PostgreSQL image runs this only when initializing a new database volume.
psql --no-psqlrc --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --set ON_ERROR_STOP=1 <<'SQL'
\getenv app_user DB_USER
\getenv app_password DB_PASSWORD
\getenv app_database POSTGRES_DB
CREATE ROLE :"app_user" WITH LOGIN PASSWORD :'app_password';
ALTER DATABASE :"app_database" OWNER TO :"app_user";
SQL
