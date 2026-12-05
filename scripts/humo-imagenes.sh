#!/usr/bin/env bash
# Prueba de humo de las imágenes de producción: db + api + web en una red de Docker, igual que el compose del servidor.
# Valida migraciones, volumen, seed, argon2 (binario nativo), login, GraphQL público y la configuración de nginx.
# Uso (lo corre CI): API_IMG=... WEB_IMG=... scripts/humo-imagenes.sh
set -euo pipefail

API_IMG=${API_IMG:-portafolio-api:humo}
WEB_IMG=${WEB_IMG:-portafolio-web:humo}
EMAIL=admin@humo.test
PASS=contrasena-de-humo-1234
RED=humo-red

limpiar() {
  local codigo=$?
  if [ "$codigo" -ne 0 ]; then
    echo "::group::logs de la api"; docker logs api 2>&1 | tail -60 || true; echo "::endgroup::"
    echo "::group::logs del web"; docker logs web 2>&1 | tail -30 || true; echo "::endgroup::"
  fi
  docker rm -f web api humo-db >/dev/null 2>&1 || true
  docker volume rm humo-files >/dev/null 2>&1 || true
  docker network rm "$RED" >/dev/null 2>&1 || true
  exit "$codigo"
}
trap limpiar EXIT

# Espera a que un comando responda (hasta 60 s).
esperar() {
  for _ in $(seq 1 30); do "$@" >/dev/null 2>&1 && return 0; sleep 2; done
  echo "Tiempo agotado esperando: $*"; return 1
}
# Falla con un mensaje claro si la condición no se cumple.
comprobar() { if ! "${@:2}"; then echo "FALLÓ: $1"; return 1; fi; echo "ok: $1"; }

docker network create "$RED" >/dev/null
docker volume create humo-files >/dev/null

docker run -d --name humo-db --network "$RED" \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=portafolio \
  postgres:18-alpine >/dev/null
esperar docker exec humo-db pg_isready -U postgres -d portafolio

# nginx.conf llega a la API por el alias `portafolio-api`, igual que en el compose del servidor.
docker run -d --name api --network "$RED" --network-alias portafolio-api -v humo-files:/app/storage \
  -e NODE_ENV=production -e PORT=3000 -e LOG_LEVEL=info \
  -e DATABASE_URL='postgresql://postgres:postgres@humo-db:5432/portafolio?schema=public' \
  -e WEB_ORIGIN=https://portafolio.humo.test \
  -e JWT_SECRET=secreto-de-humo-de-al-menos-treinta-y-dos-bytes \
  "$API_IMG" >/dev/null
# Lista = migraciones aplicadas, base respondiendo y volumen escribible.
esperar docker exec api wget -qO- http://127.0.0.1:3000/api/health/ready

docker exec -e SEED_OWNER_EMAIL="$EMAIL" -e SEED_OWNER_PASSWORD="$PASS" api node dist/scripts/seed.js

docker run -d --name web --network "$RED" -p 8080:80 "$WEB_IMG" >/dev/null
esperar curl -fsS http://localhost:8080/

# A partir de aquí todo pasa por nginx, como lo haría Caddy.
comprobar "/api/health/ready a través de nginx" curl -fsS http://localhost:8080/api/health/ready
comprobar "ruta de la SPA (/proyectos) devuelve index.html" \
  bash -c 'curl -fsS http://localhost:8080/proyectos | grep -q "id=\"root\""'
comprobar "la página lleva Content-Security-Policy" \
  bash -c 'curl -fsSI http://localhost:8080/ | grep -qi "^content-security-policy:"'
comprobar "GraphQL público responde" \
  bash -c "curl -fsS -X POST http://localhost:8080/api/graphql -H 'content-type: application/json' -d '{\"query\":\"{ projects { id } }\"}' | grep -q '\"data\"'"
comprobar "login del ADMIN sembrado deja la cookie de refresh" \
  bash -c "curl -fsS -D - -o /dev/null -X POST http://localhost:8080/api/auth/login -H 'content-type: application/json' -d '{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}' | grep -qi '^set-cookie: refresh_token='"
comprobar "login con contraseña mala responde 401" \
  bash -c "[ \"\$(curl -s -o /dev/null -w '%{http_code}' -X POST http://localhost:8080/api/auth/login -H 'content-type: application/json' -d '{\"email\":\"$EMAIL\",\"password\":\"incorrecta\"}')\" = 401 ]"
echo "Prueba de humo superada."
