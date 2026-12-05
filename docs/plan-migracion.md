# Plan de migración: de AWS Amplify a servidor propio

Rama de trabajo: `feat/migracion-servidor`. La versión anterior (Amplify) queda en la etiqueta `v1-aws-amplify`.
Cada fase sigue el mismo ciclo: plan → OK del dueño → implementar → verificar → commit.

## Estado

| Fase | Qué | Estado |
|---|---|---|
| 0 | Preparación (rama, etiqueta, `CLAUDE.md`) | ✅ hecha (`3f33f35`) |
| 1 | Monorepo y frontend desbloqueado | ✅ hecha (`a532a32`, `a2d0eaa`) |
| 2 | Backend (`apps/api`) | ✅ hecha en código (`0996eec` … `f103b38`); **falta ver los e2e en verde en CI** |
| 3 | Frontend real contra la API | ✅ hecha en código (`593ead5` … `5cc78fe`); **sin probar contra la API real** |
| 4 | Contenedores y CI | ✅ hecha en código (`20177b9` … `216cda2`); **ningún Dockerfile se ha construido ni el CI ha corrido** |
| 5 | Despliegue | 🔶 código y guía listos (`608430b` … `1ecc82e`); **falta ejecutarla en el servidor** (paso 4) y el acceso público (paso 6) |
| Cierre | Ver "Fases siguientes" | ⏳ pendiente (por confirmar) |

## Objetivo

Sacar el portafolio de AWS (se acabó la capa gratuita) y correrlo en el servidor casero `bastion` (Ubuntu + Docker, detrás de Caddy en la red `proxy`). Más adelante se publica con Cloudflare Tunnel o Tailscale Funnel. La referencia de patrones es el proyecto `bastion-tickets-app` (solo lectura).

## Reglas de trabajo

- Nada de Docker en la PC de desarrollo. Local solo: `pnpm install`, `lint`, `typecheck`, pruebas unitarias y `build`.
- Las pruebas e2e (necesitan PostgreSQL) corren en GitHub Actions con un servicio postgres.
- El primer entorno real es el servidor: se despliega, se crea el admin con el seed y el contenido se carga desde el panel.
- Mover archivos con `git mv`; no borrar y recrear.

## Decisiones ya tomadas

- Monorepo pnpm: `apps/web`, `apps/api`, `packages/shared` (esquemas Zod y tipos).
- Backend: NestJS + GraphQL code-first (`@nestjs/graphql` + Apollo) + Prisma + PostgreSQL, mismas versiones mayores que Bastion.
- Modelos `Profile`, `Project`, `Experience` y `Blog` con los mismos campos que `amplify/data/schemas/*`, más id uuid, `createdAt` y `updatedAt`. Tablas en snake_case con `@@map`, fechas en UTC. `Project.type` es un enum `PROFESSIONAL | ACADEMIC`.
- Auth: sin registro público. Un único usuario ADMIN creado por el seed (email y contraseña por variables de entorno). Login devuelve JWT; el access token vive solo en memoria en el frontend.
- Permisos: lectura pública solo de lo publicado (`published = true`). Crear, editar y borrar solo ADMIN. La seguridad real va en la API.
- Imágenes: subida solo ADMIN a un volumen (`STORAGE_DIR`), lectura pública, con validación de tipo y tamaño.
- Orden, límite y paginación en la base de datos, no en el navegador.
- El seed solo crea el admin: nada de contenido de ejemplo en la base.

## Fase 0: preparación ✅

Rama, etiqueta `v1-aws-amplify` (local, sin subir) y `CLAUDE.md` con las reglas del proyecto.

## Fase 1: monorepo y frontend desbloqueado ✅

- Frontend movido a `apps/web` con `git mv`; pnpm; dependencias de AWS fuera del frontend.
- `core/domain`: entidades, filtros propios (`ProjectFilter`, `BlogFilter`, `ExperienceFilter`) con `limit`, `offset` y `orderBy` tipado, más `AuthRepository` y `StorageService`.
- `core/infraestructure/container.ts` elige `mock` o `graphql` con `VITE_DATA_SOURCE` (por defecto `mock`; `graphql` lanza un error que remite a la Fase 2).
- Repositorios, auth y storage mock con datos de ejemplo, solo en el frontend.
- Los 20 hooks piden los repositorios al container. Las páginas usan los filtros nuevos (combinados con AND y solo publicados).
- Se eliminó la página de registro. `Profile..ts` pasó a `Profile.ts`.

Quedó pendiente para más adelante:
- Borrar `amplify/`, `amplify.yml` y `amplify_outputs.json` cuando el backend funcione.
- Decidir si `core` se queda en `apps/web` o pasa a un paquete compartido.
- Revisar el orden de las experiencias en el Home: los trabajos actuales (sin `dateEnd`) quedan al final.

## Fase 2: backend ✅

Documentación de uso en [`apps/api/README.md`](../apps/api/README.md). Se hizo en ocho pasos, cada uno con su commit:

| Paso | Qué | Commit |
|---|---|---|
| 1 | `packages/shared`: esquemas Zod y tipos compartidos | `0996eec` |
| 2 | Esqueleto de `apps/api`: entorno validado con Zod, logs, filtro de errores, health | `d389553` |
| 3 | Prisma 7: esquema, migración inicial (generada sin base), seed del admin, `health/ready` con base | `4d31c38` |
| 4 | Auth: login, refresh rotatorio en cookie httpOnly, logout, guards con acceso cerrado por defecto | `698cdcf` |
| 5 | GraphQL: CRUD de perfil, proyectos, experiencias y blogs | `2d4b11f` |
| 6 | Archivos: subida (solo ADMIN), lectura pública, borrado | `34f10be` |
| 7 | Pruebas e2e contra PostgreSQL y workflow de CI | `f103b38` |
| 8 | Documentación: `.env.example`, README de la API, este plan | `55f595c` |

### Pendiente de verificar (lo único que Fase 2 no pudo comprobar en la PC)

- **Los e2e nunca se han ejecutado**: necesitan PostgreSQL y en la PC no se levantan bases. Se escribieron sin correrlos; el primer CI puede pedir ajustes menores. Hasta verlos en verde, tampoco está validado el SQL de la migración inicial (`prisma migrate deploy`) contra un Postgres real.
- La versión de `pnpm/action-setup@v4` con `packageManager: pnpm@12` y las acciones de GitHub fijadas por versión mayor (no por hash).

### Deuda conocida (detalle en el README de la API)

- Contadores de intentos de login/refresh en memoria (una sola instancia de la API).
- `trust proxy = 1`: revisar al poner el túnel delante de Caddy.
- Sin límite de peticiones por minuto en GraphQL ni en la subida de archivos: ponerlo en Caddy o en el túnel.
- Archivos huérfanos y referencias rotas al borrar; refresh tokens vencidos sin purgar.
- Dos `overrides` en `pnpm-workspace.yaml` (`@graphql-tools/utils`, `effect`) por vulnerabilidades altas transitivas: quitarlos cuando Apollo y Prisma las corrijan.
- El texto original de esta fase se cortó en "Script de seed". No se recibió lo que venía después; si había algo más (p. ej. Dockerfile), está en las fases siguientes o falta.

## Fase 3: frontend real ✅

Documentación de uso en [`apps/web/README.md`](../apps/web/README.md). Seis pasos, cada uno con su commit:

| Paso | Qué | Commit |
|---|---|---|
| 1 | Contrato de la API versionado (`apps/api/schema.graphql` + test que falla si cambia) y tipo de `VITE_DATA_SOURCE` | `593ead5` |
| 2 | Cliente GraphQL base: `SessionManager` (token en memoria, una sola renovación, Web Locks), reintento tras `UNAUTHORIZED`, `ApiError`, Vitest en web | `3913a40` |
| 3 | Repositorios GraphQL de proyectos, blogs, experiencias y perfil, con lista blanca de campos y test de contrato | `78ae348` |
| 4 | Auth y archivos reales, `AuthUser {id, email, role}`, rama `graphql` en el `container`, caché que se reinicia al cambiar de sesión | `67206f4` |
| 5 | Interfaz: errores de la API en los formularios, estados vacíos, vaciado real de campos, sesión perdida → `/login`, proxy `/api` de Vite | `5cc78fe` |
| 6 | Documentación: README de web, `CLAUDE.md`, este plan | `3fe58eb` |

### Decisiones tomadas

- **A.** Las páginas públicas piden siempre `published: true`, aunque el administrador tenga sesión (ya era así).
- **B (revisada).** `@portafolio/shared` **no** es dependencia de web: la API prueba que su esquema coincide con sus esquemas Zod y web prueba que sus consultas coinciden con `schema.graphql`; así Zod no entra en el bundle. Si se quiere validación de formularios en el cliente, se añade entonces.
- **C.** `VITE_DATA_SOURCE` vale `graphql` por defecto en un build de producción y `mock` en desarrollo.
- **D.** El desarrollo sigue con datos mock; para probar con datos reales, Vite reenvía `/api` a una API del servidor (`VITE_DEV_API`).
- **E.** `core` se queda en `apps/web`.
- Las experiencias de Home se ordenan por fecha de inicio (un trabajo actual no tiene fin y la base manda los nulos al final).

### Pendiente de verificar (lo que Fase 3 no pudo comprobar en la PC)

- **Nada se ha visto en un navegador contra la API real.** Los 88 tests de web usan un `fetch` simulado y validan las consultas contra `schema.graphql`; la primera prueba de verdad es en el servidor.
- Web Locks con dos pestañas reales (los tests usan un lock simulado) y el reinicio de la caché al cambiar de sesión.
- **No hay pruebas de componentes** (falta jsdom y Testing Library). Páginas y formularios se revisaron leyendo el código.

### Deuda conocida (detalle en el README de web)

- Subida a medias (avatar y luego CV): si la segunda falla, el primer archivo queda huérfano.
- Las opciones de tecnología de `/proyectos` y `/blogs` están escritas a mano (React, Angular).
- Sin cookie válida el panel muestra el login, también ante un fallo de red pasajero.
- Queda el borrado de `amplify/` (Cierre).

## Fase 4: contenedores y CI ✅

Seis pasos, cada uno con su commit:

| Paso | Qué | Commit |
|---|---|---|
| 1 | Imagen de la API: multi-stage, `pnpm deploy --prod`, usuario `node`, `prisma migrate deploy` al arrancar | `20177b9` |
| 2 | Imagen del web: Vite + nginx, proxy `/api`, cabeceras de seguridad, IP real del visitante | `16a26e5` |
| 3 | `docker-compose.server.yml` (db, api, web; redes `interna` y `proxy`) y `.env.example` de despliegue | `2cfb8be` |
| 4 | CI: job `docker` (construye en PR, publica en GHCR solo en `main`) | `3547c46` |
| 5 | CI: prueba de humo de las imágenes (`scripts/humo-imagenes.sh`) antes de publicar | `0a60354` |
| 6 | Documentación: README de la raíz, este plan, `CLAUDE.md` | `216cda2` |

### Decisiones tomadas

- Caddy solo ve el `web` (alias `portafolio-web`, puerto 80); el nginx del web reenvía `/api` a la API, que vive solo en la red `interna`. El navegador ve un único origen (la cookie es `SameSite=Strict`).
- nginx pasa `X-Forwarded-For` tal como lo arma Caddy (sin añadir su IP): la API usa `trust proxy = 1` y limita el login por IP. **Si se cambia a Cloudflare Tunnel hay que revisar esa cadena.**
- La CSP permite Google Fonts (lo que carga `index.html`); alojar las fuentes en el repo es una mejora pendiente (`shortcut:` en `apps/web/security-headers.conf`).
- Sin versionado (release-please): las imágenes llevan el `sha` y `main`.
- El job `humo` bloquea la publicación: `docker` depende de él.

### Pendiente de verificar

- **Nada se ha ejecutado.** Los Dockerfile, nginx, el compose y el script de humo se validaron solo por partes (`pnpm deploy`, build del web y `prisma validate` en carpetas temporales, YAML leído). La primera ejecución real es el CI al subir la rama; es probable que el script de humo o un Dockerfile necesite un ajuste.
- `@node-rs/argon2` (binario nativo) en alpine/musl.
- Las acciones de GitHub fijadas por versión mayor y los e2e de la API (Fase 2) siguen sin ejecutarse.
- La CSP no se ha visto en un navegador.
- Los paquetes de GHCR nacen privados: hay que dar acceso al servidor (token del job de despliegue o login manual).

### Deuda conocida

- Fuentes de Google (ver arriba).
- Las variables `SEED_OWNER_*` quedan en el entorno de la API mientras estén en el `.env` del servidor: borrarlas después del seed.
- Sin copias de seguridad de la base ni del volumen de archivos (a decidir en la Fase 5).

## Fase 5: despliegue 🔶

Guía de puesta en marcha: [`docs/servidor.md`](servidor.md). Lo que vive en el repo está hecho; lo que ocurre en el servidor lo ejecuta el dueño con esa guía.

| Paso | Qué | Estado |
|---|---|---|
| 1 | `scripts/desplegar-portafolio.sh`: pull, `up --wait` y vuelta al `TAG` anterior si no queda sano | ✅ `608430b` |
| 2 | Job `desplegar` en el CI (runner del servidor, solo en push a `main`, sin checkout) | ✅ `204d6d6` |
| 3 | Guía del servidor (reescrita para el montaje real de Bastion: clon, `.env`, `sudoers`, runner, Caddy, DNS, GHCR) | ✅ `437f0bb`, reescrita en esta rama |
| 4 | Primer despliegue y seed del ADMIN, con la guía | ⏳ lo hace el dueño en el servidor |
| 5 | Respaldo diario de base y archivos (`scripts/respaldar-portafolio.sh`) y procedimiento de restauración | ✅ `1ecc82e` (cron y restauración por probar) |
| 6 | Acceso público (Cloudflare Tunnel o Tailscale Funnel) | ⏳ después de que funcione en red local |

### Decisiones tomadas

- Montaje **igual que Bastion Tickets**: clon del repo en `/srv/proyectos/portafolio` (de `devhector`, con su `.env` 600), sitio de Caddy en `/srv/proxy/sitios/portafolio.caddy` y nombre `portafolio.bastion.internal`. `COMPOSE_FILE` en el `.env` en vez de `-f`.
- Runner de GitHub **nuevo para este repo** (los runners son por repositorio) con el mismo usuario `gha-runner`, en `/opt/actions-runner-portafolio` y etiqueta `bastion`. `sudoers` solo permite ejecutar los scripts de despliegue con `sudo`.
- El script de despliegue actualiza el clon con `git fetch` y `git merge --ff-only` como `devhector`, así el compose del servidor se actualiza solo.
- Paquetes de GHCR **públicos**: el servidor descarga sin token ni `docker login`.
- El script valida que el argumento sea un commit de 40 caracteres hexadecimales; el job no hace checkout, así que en el servidor no corre código del repo.
- Empezar en red local; el dominio y el acceso público quedan para el paso 6. El contenido real se carga a mano por el panel (sin script de importación desde AWS).
- Copias: `pg_dump` y `tar` dentro de los contenedores, diarias, 14 días de retención.

### Pendiente de verificar

- **Nada se ha ejecutado en el servidor.** Los scripts se probaron en la PC con un `docker` y un `flock` falsos (flujo de éxito, fallo con vuelta atrás, validación de entrada, respaldos incompletos); no con Docker real.
- El `--wait` de compose con los healthchecks, y que Compose sea 2.18 o superior.
- El runner (registro, servicio, etiqueta, `sudo`), el cron y la restauración de una copia: **una copia que nunca se restauró no se sabe si sirve**.
- El primer `desplegar` puede fallar en el `pull` si los paquetes aún son privados (se resuelve pasándolos a públicos y re-ejecutando).

### Deuda conocida

- Los scripts de `/usr/local/bin` (despliegue y respaldo) son copias propiedad de root: si cambian en el repo hay que reinstalarlos con `sudo install` (a propósito: lo que corre como root no cambia por un merge).
- El clon del servidor solo avanza en línea recta (`--ff-only`): un cambio a mano en él hace fallar los despliegues.
- Volver a una versión anterior no deshace migraciones de la base.
- Las copias están en el mismo disco, y si un respaldo falla nadie recibe un aviso (queda en `/var/log/portafolio-respaldo.log`).
- `.env.example` del repo lleva un correo real como `SEED_OWNER_EMAIL`.

## Fases siguientes (propuesta, por confirmar)

Estas fases no están definidas por el dueño; son un borrador según el contexto inicial.

- **Cierre:** borrar `amplify/` y retirar el soporte mock del arranque de producción (el README de la raíz ya se actualizó en la Fase 4).
