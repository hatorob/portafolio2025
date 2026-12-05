#!/usr/bin/env bash
# Despliega en el servidor el commit que el CI acaba de publicar en GHCR. Mismo flujo que desplegar-tickets (Bastion).
#
# Se instala UNA vez en el servidor, propiedad de root, y el runner de GitHub lo ejecuta con sudo (ver docs/servidor.md):
#   sudo install -o root -g root -m 0755 scripts/desplegar-portafolio.sh /usr/local/bin/desplegar-portafolio
# Uso: sudo /usr/local/bin/desplegar-portafolio <sha-del-commit-de-40-caracteres>
#
# Hace, en orden: valida el sha -> actualiza el clon (git, como el dueño de la carpeta) -> apunta el TAG en el .env
# -> pull y up --wait (db, api y web sanos) -> si no quedan sanos, vuelve al TAG anterior.
# Las imágenes de GHCR y el repo son públicos: sin token, sin docker login, sin deploy key.
# El compose se elige con COMPOSE_FILE en el .env (docker-compose.server.yml), así que aquí no hay -f.
# shortcut: volver al TAG anterior no deshace migraciones de la base; una migración destructiva exige restaurar la copia de seguridad.
set -euo pipefail

# PORTAFOLIO_DIR y PORTAFOLIO_USUARIO solo existen para probar el script; sudo borra las variables del entorno (env_reset),
# así que en producción no se pueden cambiar.
DIR=${PORTAFOLIO_DIR:-/srv/proyectos/portafolio}
USUARIO=${PORTAFOLIO_USUARIO:-devhector}
SHA=${1:-}

# Entrada que llega de un job de CI: se valida antes de usarla en cualquier comando o en el sed.
if ! [[ "$SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Uso: $0 <sha de 40 caracteres hexadecimales>" >&2
  exit 2
fi

cd "$DIR"
[ -f .env ] || { echo "Falta el .env en $DIR" >&2; exit 2; }
grep -qE '^COMPOSE_FILE=' .env || { echo "Falta COMPOSE_FILE=docker-compose.server.yml en el .env" >&2; exit 2; }

# Un solo despliegue a la vez.
exec 9>"$DIR/.desplegar.lock"
flock -n 9 || { echo "Ya hay un despliegue en curso" >&2; exit 1; }

# El clon es del dueño: git corre como él (como root, git se negaría por "dubious ownership").
echo "Actualizando el clon a $SHA"
sudo -u "$USUARIO" -H git fetch --quiet origin main
sudo -u "$USUARIO" -H git merge --ff-only --quiet "$SHA"

ANTERIOR=$(grep -E '^TAG=' .env | tail -n1 | cut -d= -f2- || true)

# Cambia el TAG y deja el .env como lo exige el resto del servidor: del dueño y con permisos 600.
poner_tag() {
  if grep -qE '^TAG=' .env; then sed -i "s/^TAG=.*/TAG=$1/" .env; else echo "TAG=$1" >> .env; fi
  chown "$USUARIO:$USUARIO" .env
  chmod 600 .env
}

echo "Desplegando $SHA (antes: ${ANTERIOR:-ninguno})"
poner_tag "$SHA"

if docker compose pull --quiet api web && docker compose up -d --no-build --wait --wait-timeout 180; then
  # Solo imágenes sin usar y de más de 7 días; no toca volúmenes.
  docker image prune -af --filter "until=168h" >/dev/null
  docker compose ps
  echo "Desplegado $SHA"
  exit 0
fi

echo "El despliegue de $SHA no quedó sano. Últimos logs de la API:" >&2
docker compose logs --tail 60 api >&2 || true
# Con `main` como TAG anterior no hay versión fija a la que volver: main ya apunta a lo nuevo.
if [ -n "$ANTERIOR" ] && [ "$ANTERIOR" != main ] && [ "$ANTERIOR" != "$SHA" ]; then
  echo "Volviendo a $ANTERIOR" >&2
  poner_tag "$ANTERIOR"
  docker compose up -d --no-build --wait --wait-timeout 180 || echo "ATENCIÓN: tampoco $ANTERIOR quedó sano" >&2
else
  echo "No hay un TAG anterior fijo al que volver (era '${ANTERIOR:-vacío}'); el TAG queda en $SHA" >&2
fi
exit 1
