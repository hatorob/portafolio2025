#!/usr/bin/env bash
# Copia de seguridad del portafolio: la base de datos (pg_dump) y los archivos subidos (imágenes y CV).
#
# Se instala una vez en el servidor, propiedad de root, y lo ejecuta cron (ver docs/servidor.md):
#   sudo install -o root -g root -m 0755 scripts/respaldar-portafolio.sh /usr/local/bin/respaldar-portafolio
# Deja en /var/backups/portafolio un par de archivos por ejecución (db-AAAAMMDD-HHMMSS.dump y archivos-AAAAMMDD-HHMMSS.tar.gz),
# comprueba que se pueden leer y borra los de más de 14 días. Sale con error si algo falla.
# pg_dump y tar corren DENTRO de los contenedores: el host no lee el .env ni depende del nombre de los volúmenes.
# shortcut: las copias quedan en el mismo disco del servidor; si el disco muere, mueren con él. Copiarlas a otro disco o equipo (rsync) cuando importe.
# shortcut: nadie avisa si falla (solo queda en el log de cron); añadir un aviso cuando haya a dónde enviarlo.
set -euo pipefail

# PORTAFOLIO_DIR y BACKUP_DIR existen para probar el script; sudo/cron como root no los cambian en producción.
DIR=${PORTAFOLIO_DIR:-/srv/proyectos/portafolio}
DESTINO=${BACKUP_DIR:-/var/backups/portafolio}
DIAS=14

cd "$DIR"
# El compose se elige con COMPOSE_FILE en el .env del clon (igual que en el script de despliegue).
grep -qsE '^COMPOSE_FILE=' .env || { echo "Falta el .env con COMPOSE_FILE en $DIR" >&2; exit 2; }

exec 9>"$DIR/.respaldar.lock"
flock -n 9 || { echo "Ya hay un respaldo en curso" >&2; exit 1; }

compose() { docker compose "$@"; }

umask 077                       # solo root lee las copias: contienen el hash de la contraseña
mkdir -p "$DESTINO"
SELLO=$(date +%Y%m%d-%H%M%S)
DUMP="$DESTINO/db-$SELLO.dump"
ARCHIVOS="$DESTINO/archivos-$SELLO.tar.gz"
# Se escribe en .tmp y se renombra al final: nunca queda una copia a medias con el nombre bueno.
trap 'rm -f "$DUMP.tmp" "$ARCHIVOS.tmp"' EXIT

# Las variables POSTGRES_* ya están dentro del contenedor de la base.
compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$DUMP.tmp"
compose exec -T db pg_restore --list < "$DUMP.tmp" > /dev/null    # el volcado se puede leer
compose exec -T api tar -czf - -C /app/storage . > "$ARCHIVOS.tmp"
tar -tzf - < "$ARCHIVOS.tmp" > /dev/null                               # el comprimido se puede leer

mv "$DUMP.tmp" "$DUMP"
mv "$ARCHIVOS.tmp" "$ARCHIVOS"
find "$DESTINO" -maxdepth 1 \( -name 'db-*.dump' -o -name 'archivos-*.tar.gz' \) -mtime +"$DIAS" -delete
echo "Respaldo listo: $DUMP ($(du -h "$DUMP" | cut -f1)) y $ARCHIVOS ($(du -h "$ARCHIVOS" | cut -f1))"
