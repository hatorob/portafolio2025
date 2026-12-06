#!/usr/bin/env bash
# Prueba la migración de datos de habilidades sobre una base con un perfil con skills reales (los e2e solo ven una base
# vacía). Solo para CI: crea y borra su propia base en el PostgreSQL de DATABASE_URL (el servidor, sin el nombre de la base).
#   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/portafolio_e2e scripts/probar-migracion-habilidades.sh
set -euo pipefail

: "${DATABASE_URL:?Falta DATABASE_URL}"
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
MIGRACIONES="$RAIZ/apps/api/prisma/migrations"
BASE="portafolio_migracion"
ADMIN_URL="${DATABASE_URL%/*}/postgres"
URL="${DATABASE_URL%/*}/$BASE"

psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -q -c "DROP DATABASE IF EXISTS $BASE" -c "CREATE DATABASE $BASE"
trap 'psql "$ADMIN_URL" -q -c "DROP DATABASE IF EXISTS $BASE" >/dev/null' EXIT

sql() { psql "$URL" -v ON_ERROR_STOP=1 -q -t -A "$@"; }

# Todas las migraciones menos la de datos de habilidades.
for dir in "$MIGRACIONES"/*/; do
  nombre="$(basename "$dir")"
  [[ "$nombre" == *_rediseno_datos_habilidades ]] && continue
  sql -f "$dir/migration.sql" >/dev/null
done

# Un perfil con claves de icono (nodejs equivale a "Node.js"; react y docker ya están) y dos habilidades que no están
# en ningún grupo (una repetida con otra mayúscula), más un segundo perfil con una ya cubierta y una nueva.
sql -c "INSERT INTO profile (id, full_name, role, skills, updated_at) VALUES
  (gen_random_uuid(), 'Ada', 'Dev', ARRAY['nodejs','react','Docker','Kotlin','kotlin','Rust'], now()),
  (gen_random_uuid(), 'Bea', 'Dev', ARRAY['PHP','Go'], now())"

sql -f "$MIGRACIONES"/*_rediseno_datos_habilidades/migration.sql >/dev/null

comprobar() { # descripción, esperado, obtenido
  if [[ "$2" != "$3" ]]; then echo "FALLÓ: $1"; echo "  esperado: $2"; echo "  obtenido: $3"; exit 1; fi
  echo "ok: $1"
}

comprobar "5 grupos (4 del mockup + Otras)" "5" "$(sql -c 'SELECT count(*) FROM skill_group')"
# Se compara en minúsculas: de "Kotlin" y "kotlin" queda una, y cuál depende de la ordenación de la base.
comprobar "Otras reúne solo lo que no estaba, sin duplicados" "go,kotlin,rust" \
  "$(sql -c "SELECT lower(array_to_string(items, ',')) FROM skill_group WHERE name = 'Otras'")"
comprobar "Profile.skills intacto" "6" "$(sql -c "SELECT cardinality(skills) FROM profile WHERE full_name = 'Ada'")"

# Idempotente: una segunda ejecución no duplica ni pisa lo editado.
sql -c "UPDATE skill_group SET name = 'Editado' WHERE name = 'Backend'"
sql -f "$MIGRACIONES"/*_rediseno_datos_habilidades/migration.sql >/dev/null
comprobar "segunda ejecución no cambia nada" "5|1" "$(sql -c "SELECT count(*) || '|' || count(*) FILTER (WHERE name = 'Editado') FROM skill_group")"

# Sin perfiles: solo los 4 grupos, sin "Otras" vacío.
sql -c "TRUNCATE skill_group; TRUNCATE profile CASCADE"
sql -f "$MIGRACIONES"/*_rediseno_datos_habilidades/migration.sql >/dev/null
comprobar "sin perfiles no se crea 'Otras'" "4" "$(sql -c 'SELECT count(*) FROM skill_group')"

echo "Migración de habilidades: todo correcto"
