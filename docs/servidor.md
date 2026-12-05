# Servidor: puesta en marcha y despliegue automático

Guía para dejar el portafolio corriendo en el servidor `bastion` (Ubuntu + Docker, Caddy, red `proxy`) y que se actualice solo al hacer merge a `main`. Se hace **una vez**, en este orden, **antes** del primer merge. Esta guía no se ha ejecutado todavía: si un paso falla, es información útil para corregirla.

Cómo encaja: el CI construye y publica las imágenes en GHCR; después, un runner instalado en el servidor ejecuta `sudo desplegar-portafolio <commit>` ([script](../scripts/desplegar-portafolio.sh)), que descarga las imágenes, levanta todo y espera a que esté sano (si no lo está, vuelve a la versión anterior).

## 0. Requisitos

- Docker con el plugin Compose **2.18 o superior** (`docker compose version`; el script usa `up --wait --wait-timeout`).
- La red de Caddy: `docker network ls | grep proxy` (si no existe: `docker network create proxy`).
- Un nombre de dominio que resuelva al servidor (en red local sirve un registro en el router o en el archivo `hosts` de tus equipos).

## 1. Carpeta del despliegue

```bash
sudo mkdir -p /opt/portafolio
sudo chown root:root /opt/portafolio
```

Copia ahí [`docker-compose.server.yml`](../docker-compose.server.yml) (propiedad de root) y crea el `.env` a partir de [`.env.example`](../.env.example):

```bash
sudo install -o root -g root -m 0644 docker-compose.server.yml /opt/portafolio/
sudo install -o root -g root -m 0600 .env.example /opt/portafolio/.env
sudo nano /opt/portafolio/.env        # poner valores reales
```

Valores que hay que generar (no reutilices los de ejemplo):

```bash
openssl rand -hex 24        # POSTGRES_PASSWORD (también dentro de DATABASE_URL)
openssl rand -base64 48     # JWT_SECRET
```

- `DOMINIO`: sin `https://` ni `/` (p. ej. `portafolio.tudominio.com`). La API lo usa como origen permitido.
- `SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD`: el único administrador (contraseña de 12 caracteres o más).
- Deja `TAG=main`; el script lo reemplaza por el commit en cada despliegue.

El `.env` queda con permisos `0600` y propiedad de root: el runner no puede leerlo, solo el script (que corre con sudo).

> El `docker-compose.server.yml` de esta carpeta **no se actualiza solo**. Si cambia en el repo, vuelve a copiarlo.

## 2. El script y el permiso mínimo para el runner

```bash
sudo install -o root -g root -m 0755 scripts/desplegar-portafolio.sh /usr/local/bin/desplegar-portafolio
```

Un usuario sin privilegios para el runner. **No lo añadas al grupo `docker`** (equivale a ser root): solo podrá ejecutar este script:

```bash
sudo adduser --disabled-password --gecos "" github-runner
echo 'github-runner ALL=(root) NOPASSWD: /usr/local/bin/desplegar-portafolio' | sudo tee /etc/sudoers.d/desplegar-portafolio
sudo chmod 440 /etc/sudoers.d/desplegar-portafolio
sudo visudo -c        # debe decir "parsed OK"
```

El script valida que el argumento sea un commit de 40 caracteres hexadecimales y rechaza cualquier otra cosa.

## 3. Runner de GitHub para este repositorio

Los runners son por repositorio: el de otros proyectos (p. ej. Bastion) no sirve aquí. En el repositorio: **Settings → Actions → Runners → New self-hosted runner → Linux x64** muestra los comandos de descarga y un token de un solo uso. Como usuario `github-runner` y en su propia carpeta:

```bash
sudo -u github-runner -i
mkdir ~/actions-runner-portafolio && cd ~/actions-runner-portafolio
# descargar y descomprimir como indica GitHub, y luego:
./config.sh --url https://github.com/hatorob/portafolio2025 --token <TOKEN> --labels bastion --unattended
exit
cd /home/github-runner/actions-runner-portafolio
sudo ./svc.sh install github-runner
sudo ./svc.sh start
sudo ./svc.sh status
```

La etiqueta `bastion` es la que usa `runs-on` en el [CI](../.github/workflows/ci.yml). Si prefieres otra, cámbiala en las dos partes.

**Seguridad (el repo es público):** en **Settings → Actions → General → Fork pull request workflows**, exige aprobación para colaboradores externos. El job de despliegue ya solo corre en pushes a `main`, sin checkout, y no tiene permisos sobre el repositorio.

## 4. Caddy

Añade un bloque que apunte al alias del servicio `web` en la red `proxy` (el nombre y el estilo de TLS dependen de cómo tengas configurado Caddy):

```caddyfile
portafolio.tudominio.com {
    reverse_proxy portafolio-web:80
}
```

Para un nombre solo local (como `*.bastion.internal`), añade `tls internal` dentro del bloque. Solo `web` se conecta a esa red: la API y la base de datos no son alcanzables desde Caddy. Recarga Caddy como lo hagas habitualmente.

Importante para el límite de intentos de login: nginx del `web` pasa `X-Forwarded-For` tal como lo arma Caddy. Si pones otro proxy delante (Cloudflare Tunnel), revisa esa cadena antes de abrir el sitio al público.

## 5. Paquetes públicos en GHCR

Las imágenes se publican en el primer merge a `main` y **nacen privadas**. Después de ese primer CI: perfil de GitHub → **Packages** → `portafolio2025/api` → **Package settings → Change visibility → Public**. Repite con `portafolio2025/web`. Sin esto, el `docker pull` del servidor falla.

## 6. Primer despliegue

1. Haz el merge a `main`. El CI corre las pruebas, publica las imágenes y lanza `desplegar`.
2. Es normal que ese **primer** `desplegar` falle en el `pull` si los paquetes aún eran privados: pasa a públicos (paso 5) y usa **Re-run failed jobs** en la ejecución de Actions.
3. Cuando termine bien, crea el administrador (una sola vez):

   ```bash
   cd /opt/portafolio
   sudo docker compose -f docker-compose.server.yml exec api node dist/scripts/seed.js
   ```

4. Quita `SEED_OWNER_EMAIL` y `SEED_OWNER_PASSWORD` del `.env` y recrea la API: `sudo docker compose -f docker-compose.server.yml up -d` (toma el `TAG` del `.env`).
5. Comprueba: `https://<tu dominio>/` carga, `https://<tu dominio>/api/health/ready` responde `ok`, y puedes entrar en `/login` con el administrador. Carga el contenido real desde el panel.

## 7. Día a día

- **Actualizar:** hacer merge a `main`. Nada más.
- **Ver estado:** `sudo docker compose -f /opt/portafolio/docker-compose.server.yml ps` y `... logs --tail 100 api web`.
- **Volver a una versión anterior** (el commit tiene que seguir en GHCR; se conservan las últimas 15 versiones): `sudo /usr/local/bin/desplegar-portafolio <commit de 40 caracteres>`.
- **Si el despliegue no queda sano**, el script vuelve solo a la versión anterior y el job de Actions queda en rojo con los últimos logs.

Volver a una versión anterior **no deshace migraciones** de la base de datos. Una migración destructiva exige restaurar una copia de seguridad (sección 8).

## 8. Copias de seguridad

El [script](../scripts/respaldar-portafolio.sh) guarda la base de datos (`pg_dump`) y los archivos subidos (imágenes y CV) en `/var/backups/portafolio`, comprueba que ambas copias se pueden leer y borra las de más de 14 días. Sin esto, un fallo del disco o una migración mala pierde todo el contenido.

```bash
sudo install -o root -g root -m 0755 scripts/respaldar-portafolio.sh /usr/local/bin/respaldar-portafolio
sudo /usr/local/bin/respaldar-portafolio        # probarlo una vez a mano
echo '30 3 * * * root /usr/local/bin/respaldar-portafolio >> /var/log/portafolio-respaldo.log 2>&1' | sudo tee /etc/cron.d/portafolio-respaldo
```

Se ejecuta cada día a las 3:30. Si falla, solo queda escrito en `/var/log/portafolio-respaldo.log`: **mira ese log de vez en cuando**. Las copias están en el mismo disco del servidor; para que sirvan ante un fallo del disco, cópialas también a otro disco o equipo (p. ej. `rsync`).

### Restaurar (y probarlo una vez, antes de necesitarlo)

Un respaldo que nunca se ha restaurado no se sabe si sirve. Prueba el procedimiento cuando el sitio ya tenga contenido, y mejor en una ventana tranquila: reemplaza los datos actuales.

```bash
cd /opt/portafolio
C="sudo docker compose -f docker-compose.server.yml"
$C stop web api                                   # nadie escribe mientras se restaura
# base de datos (elige el archivo db-AAAAMMDD-HHMMSS.dump)
$C exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < /var/backups/portafolio/db-XXXX.dump
# archivos subidos
$C run --rm --no-deps -T api sh -c 'rm -rf /app/storage/* && tar -xzf - -C /app/storage' < /var/backups/portafolio/archivos-XXXX.tar.gz
$C up -d
```

Después comprueba que el sitio carga, que puedes entrar al panel y que las imágenes se ven.
