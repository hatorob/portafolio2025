# Servidor: puesta en marcha y despliegue automático

Guía para dejar el portafolio corriendo en `bastion`, montado igual que Bastion Tickets, y que se actualice solo al hacer merge a `main`. Se hace **una vez**. Esta guía no se ha ejecutado todavía: si un paso falla, es información útil para corregirla.

## Cómo está montado el servidor

| Qué | Dónde |
|---|---|
| Proyectos | `/srv/proyectos/<nombre>`: un **clon** del repo, propiedad de `devhector`, con su `.env` (de `devhector`, permisos 600). Este: `/srv/proyectos/portafolio` |
| Caddy y CoreDNS | `/srv/proxy/` (compose propio). El Caddyfile tiene `local_certs` e importa `/etc/caddy/sitios/*.caddy`, montado desde `/srv/proxy/sitios/`: un archivo por sitio |
| Runner de GitHub | usuario `gha-runner`; uno por repositorio, cada uno en `/opt/actions-runner*`, todos con la etiqueta `bastion` |
| Script de despliegue | `/usr/local/bin/desplegar-<proyecto>` (root, 755), que el runner ejecuta con `sudo` |

Cómo encaja: el CI construye y publica las imágenes en GHCR; después, el runner del servidor ejecuta `sudo desplegar-portafolio <commit>` ([script](../scripts/desplegar-portafolio.sh)). El script actualiza el clon (`git fetch` y `git merge --ff-only` como `devhector`, así el compose del servidor se actualiza solo), apunta el `TAG` en el `.env`, descarga las imágenes, levanta todo y espera a que esté sano; si no lo está, vuelve al `TAG` anterior. Las imágenes y el repo son públicos: no hay token, `docker login` ni deploy key.

## 1. El clon y el `.env` (como `devhector`)

```bash
cd /srv/proyectos
git clone https://github.com/hatorob/portafolio2025.git portafolio
cd portafolio
cp .env.example .env
chmod 600 .env
nano .env
```

Valores que hay que poner en el `.env`:

```bash
openssl rand -hex 24        # POSTGRES_PASSWORD (también dentro de DATABASE_URL)
openssl rand -base64 48     # JWT_SECRET
```

- `DOMINIO=portafolio.bastion.internal` (sin `https://` ni `/`; la API lo usa como origen permitido).
- `POSTGRES_*` y `DATABASE_URL`: usuario, contraseña y base deben coincidir en los dos sitios.
- `SEED_OWNER_EMAIL` y `SEED_OWNER_PASSWORD` (12 caracteres o más): el único administrador.
- `COMPOSE_FILE=docker-compose.server.yml` ya viene en el ejemplo: con él, `docker compose` funciona sin `-f` dentro de la carpeta. No lo quites.
- Deja `TAG=main`: el script lo reemplaza por el commit en cada despliegue.

El clon tiene que estar en `main` (es lo que trae `git clone`); el script solo avanza en línea recta (`--ff-only`), así que **no hagas commits ni cambios a mano en ese clon**.

## 2. El script de despliegue (root)

Desde el clon:

```bash
sudo install -o root -g root -m 0755 scripts/desplegar-portafolio.sh /usr/local/bin/desplegar-portafolio
```

La copia de `/usr/local/bin` **no se actualiza sola** (a propósito: lo que corre como root no cambia por un merge). Si el script cambia en el repo, vuelve a ejecutar este `install`.

## 3. sudoers

El `gha-runner` ya existe y tiene permiso para `desplegar-tickets`. Añade el nuevo script en la misma línea:

```bash
sudo visudo -f /etc/sudoers.d/gha-runner
```

Debe quedar:

```
gha-runner ALL=(root) NOPASSWD: /usr/local/bin/desplegar-tickets, /usr/local/bin/desplegar-portafolio
```

Y comprueba: `sudo visudo -c` (debe decir `parsed OK`). El script valida que el argumento sea un commit de 40 caracteres hexadecimales y rechaza cualquier otra cosa.

## 4. Segundo runner, para este repositorio

Los runners son por repositorio: el de Bastion no recibe los trabajos de este. Se instala otro, con el **mismo usuario** `gha-runner`, en su propia carpeta y con la misma etiqueta. En el repositorio: **Settings → Actions → Runners → New self-hosted runner → Linux x64** muestra los comandos de descarga y un token de un solo uso.

```bash
sudo mkdir /opt/actions-runner-portafolio
sudo chown gha-runner:gha-runner /opt/actions-runner-portafolio
sudo -u gha-runner -i
cd /opt/actions-runner-portafolio
# descargar y descomprimir como indica GitHub, y luego:
./config.sh --url https://github.com/hatorob/portafolio2025 --token <TOKEN> --name bastion --labels bastion --unattended
exit
cd /opt/actions-runner-portafolio
sudo ./svc.sh install gha-runner
sudo ./svc.sh start
sudo ./svc.sh status
```

El servicio se llamará `actions.runner.hatorob-portafolio2025.bastion`. La etiqueta `bastion` es la que usa `runs-on` en el [CI](../.github/workflows/ci.yml).

**Seguridad (el repo es público):** en **Settings → Actions → General → Fork pull request workflows**, exige aprobación para colaboradores externos. El job de despliegue ya solo corre en pushes a `main`, sin checkout, sin token y sin permisos sobre el repositorio.

## 5. Caddy

Un archivo por sitio, en `/srv/proxy/sitios/portafolio.caddy`:

```caddyfile
portafolio.bastion.internal {
    reverse_proxy portafolio-web:80
}
```

No hace falta `tls internal`: el Caddyfile ya tiene `local_certs`. Recarga:

```bash
docker exec caddy caddy reload --config /etc/caddy/Caddyfile
```

`portafolio-web` es el alias del servicio `web` en la red `proxy`. Solo `web` está en esa red: la API y la base de datos no son alcanzables desde Caddy.

Si algún día pones otro proxy delante (un túnel público), revisa antes la cadena de `X-Forwarded-For`: nginx del `web` la pasa tal como la arma Caddy y la API limita los intentos de login por IP.

## 6. DNS

El CoreDNS de `/srv/proxy/Corefile` sirve `*.bastion.internal`. Revisa si el nombre ya resuelve desde un equipo de la red (`nslookup portafolio.bastion.internal`). Si el Corefile resuelve cualquier subdominio, no hay nada que hacer; si lista nombres uno a uno, añade `portafolio.bastion.internal` ahí y reinicia CoreDNS como lo hagas habitualmente.

## 7. Primer despliegue, en este orden

1. **Merge a `main`.** El CI corre, publica las imágenes y el job `desplegar` queda **en cola esperando al runner**. Es normal.
2. **Paquetes de GHCR a Public.** Nacen privados. Perfil de GitHub → **Packages** → `portafolio2025/api` → **Package settings → Change visibility → Public**; igual con `portafolio2025/web`.
3. **Preparar el servidor:** secciones 1 a 6 (clon, `.env`, script, sudoers, runner y Caddy). Al conectarse el runner, toma el trabajo en cola. Si el job ya había fallado (por ejemplo, el `pull` con los paquetes aún privados), usa **Re-run failed jobs** en la ejecución de Actions.
4. **Seed del administrador** (una sola vez), cuando el despliegue haya terminado bien:

   ```bash
   cd /srv/proyectos/portafolio
   docker compose -f docker-compose.server.yml exec api node dist/scripts/seed.js
   ```

   Después borra `SEED_OWNER_EMAIL` y `SEED_OWNER_PASSWORD` del `.env` y recrea la API con `docker compose up -d`.
5. **Comprueba:** `https://portafolio.bastion.internal/` carga, `https://portafolio.bastion.internal/api/health/ready` responde `ok` y puedes entrar en `/login` con el administrador. Carga el contenido real desde el panel.

## 8. Día a día

- **Actualizar:** hacer merge a `main`. Nada más. El compose también se actualiza solo (viene en el clon). Excepción: si cambia `scripts/desplegar-portafolio.sh` o `scripts/respaldar-portafolio.sh`, hay que reinstalarlos con `sudo install` (secciones 2 y 9).
- **Ver estado:** `cd /srv/proyectos/portafolio && sudo docker compose ps` y `sudo docker compose logs --tail 100 api web`.
- **Volver a una versión anterior** (el commit tiene que seguir en GHCR; se conservan las últimas 15 versiones): `sudo /usr/local/bin/desplegar-portafolio <commit de 40 caracteres>`.
- **Si el despliegue no queda sano**, el script vuelve solo al `TAG` anterior y el job de Actions queda en rojo con los últimos logs de la API. Si el `TAG` anterior era `main`, no hay versión fija a la que volver y el `TAG` queda en el commit nuevo: revisa los logs.

- **`/api/...` responde `Cannot POST ...` o 404 a ratos:** el nombre de un servicio puede existir en otro proyecto de la red `proxy`. Por eso nginx llega a la API por el alias único `portafolio-api` y no por `api`. Para comprobarlo: `sudo docker compose exec web nslookup portafolio-api` debe dar una sola dirección (la de esta API). Regla para cualquier servicio nuevo que esté en `proxy`: nombre o alias con prefijo `portafolio-`.

Volver a una versión anterior **no deshace migraciones** de la base de datos. Una migración destructiva exige restaurar una copia de seguridad (sección 9).

## 9. Copias de seguridad

El [script](../scripts/respaldar-portafolio.sh) guarda la base de datos (`pg_dump`) y los archivos subidos (imágenes y CV) en `/var/backups/portafolio`, comprueba que ambas copias se pueden leer y borra las de más de 14 días. Sin esto, un fallo del disco o una migración mala pierde todo el contenido.

```bash
cd /srv/proyectos/portafolio
sudo install -o root -g root -m 0755 scripts/respaldar-portafolio.sh /usr/local/bin/respaldar-portafolio
sudo /usr/local/bin/respaldar-portafolio        # probarlo una vez a mano
echo '30 3 * * * root /usr/local/bin/respaldar-portafolio >> /var/log/portafolio-respaldo.log 2>&1' | sudo tee /etc/cron.d/portafolio-respaldo
```

Se ejecuta cada día a las 3:30. Si falla, solo queda escrito en `/var/log/portafolio-respaldo.log`: **mira ese log de vez en cuando**. Las copias están en el mismo disco del servidor; para que sirvan ante un fallo del disco, cópialas también a otro disco o equipo (p. ej. `rsync`).

### Restaurar (y probarlo una vez, antes de necesitarlo)

Un respaldo que nunca se ha restaurado no se sabe si sirve. Prueba el procedimiento cuando el sitio ya tenga contenido, y mejor en una ventana tranquila: reemplaza los datos actuales.

```bash
cd /srv/proyectos/portafolio
C="sudo docker compose"
$C stop web api                                   # nadie escribe mientras se restaura
# base de datos (elige el archivo db-AAAAMMDD-HHMMSS.dump)
$C exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < /var/backups/portafolio/db-XXXX.dump
# archivos subidos
$C run --rm --no-deps -T api sh -c 'rm -rf /app/storage/* && tar -xzf - -C /app/storage' < /var/backups/portafolio/archivos-XXXX.tar.gz
$C up -d
```

Después comprueba que el sitio carga, que puedes entrar al panel y que las imágenes se ven.
