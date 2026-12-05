#!/usr/bin/env bash
# Despliega en el servidor el commit que el CI acaba de publicar en GHCR.
#
# Se instala UNA vez en el servidor, propiedad de root, y el runner de GitHub lo ejecuta con sudo (ver docs/servidor.md):
#   sudo install -o root -g root -m 0755 scripts/desplegar-portafolio.sh /usr/local/bin/desplegar-portafolio
# Uso: sudo /usr/local/bin/desplegar-portafolio <sha-del-commit-de-40-caracteres>
#
# Hace: pull de las imágenes -> up --wait (db, api y web sanos) -> apunta TAG en el .env.
# Si no quedan sanos, vuelve al TAG anterior. Las imágenes son públicas: no necesita token ni login.
# shortcut: el docker-compose.server.yml del servidor se copia a mano; si cambia en el repo hay que copiarlo de nuevo.
# shortcut: volver al TAG anterior no deshace migraciones de la base; una migración destructiva exige restaurar la copia de seguridad.
set -euo pipefail

# PORTAFOLIO_DIR solo existe para probar el script; sudo borra las variables del entorno (env_reset), así que en producción no se puede cambiar.
DIR=${PORTAFOLIO_DIR:-/opt/portafolio}
SHA=${1:-}

# Entrada que llega de un job de CI: se valida antes de usarla en cualquier comando o en el sed.
if ! [[ "$SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Uso: $0 <sha de 40 caracteres hexadecimales>" >&2
  exit 2
fi

cd "$DIR"
[ -f docker-compose.server.yml ] && [ -f .env ] || { echo "Faltan docker-compose.server.yml o .env en $DIR" >&2; exit 2; }

# Un solo despliegue a la vez.
exec 9>"$DIR/.desplegar.lock"
flock -n 9 || { echo "Ya hay un despliegue en curso" >&2; exit 1; }

compose() { docker compose -f docker-compose.server.yml "$@"; }
# El valor de TAG en el entorno manda sobre el del .env.
con_tag() { local tag=$1; shift; TAG=$tag compose "$@"; }

ANTERIOR=$(grep -E '^TAG=' .env | tail -n1 | cut -d= -f2- || true)

echo "Desplegando $SHA (antes: ${ANTERIOR:-ninguno})"
con_tag "$SHA" pull api web

if con_tag "$SHA" up -d --wait --wait-timeout 240; then
  if grep -qE '^TAG=' .env; then sed -i "s/^TAG=.*/TAG=$SHA/" .env; else echo "TAG=$SHA" >> .env; fi
  # Solo imágenes sin etiqueta (las versiones reemplazadas); no toca volúmenes.
  docker image prune -f >/dev/null
  echo "Desplegado $SHA"
  exit 0
fi

echo "El despliegue de $SHA no quedó sano. Últimos logs:" >&2
compose logs --tail 40 api web >&2 || true
if [ -n "$ANTERIOR" ] && [ "$ANTERIOR" != "$SHA" ]; then
  echo "Volviendo a $ANTERIOR" >&2
  con_tag "$ANTERIOR" up -d --wait --wait-timeout 240 || echo "ATENCIÓN: tampoco $ANTERIOR quedó sano" >&2
fi
exit 1
