# Plan de migración: de AWS Amplify a servidor propio

Rama de trabajo: `feat/migracion-servidor`. La versión anterior (Amplify) queda en la etiqueta `v1-aws-amplify`.
Cada fase sigue el mismo ciclo: plan → OK del dueño → implementar → verificar → commit.

## Estado

| Fase | Qué | Estado |
|---|---|---|
| 0 | Preparación (rama, etiqueta, `CLAUDE.md`) | ✅ hecha (`3f33f35`) |
| 1 | Monorepo y frontend desbloqueado | ✅ hecha (`a532a32`, `a2d0eaa`) |
| 2 | Backend (`apps/api`) | ✅ hecha en código (`0996eec` … `f103b38`); **falta ver los e2e en verde en CI** |
| 3+ | Ver "Fases siguientes" | ⏳ **siguiente** (por confirmar) |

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
| 8 | Documentación: `.env.example`, README de la API, este plan | este commit |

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

## Fases siguientes (propuesta, por confirmar)

Estas fases no están definidas por el dueño; son un borrador según el contexto inicial.

- **Fase 3: frontend real.** Adaptador GraphQL en `core/infraestructure`, auth con JWT en memoria (con renovación de sesión) y subida de imágenes contra la API. `VITE_DATA_SOURCE=graphql`. Puntos del contrato de la API que el adaptador debe respetar: las imágenes son claves (la URL se arma con `/api/files/<clave>`), las fechas de experiencias son `AAAA-MM-DD`, el refresh token viaja en cookie `Secure` (en desarrollo local sobre http hará falta el mismo origen o un proxy de Vite), y el ADMIN ve borradores mientras el público solo lo publicado. Decidir también dónde vive `core` (hoy en `apps/web`).
- **Fase 4: contenedores y CI.** Imágenes de `web` y `api`, `docker-compose.server.yml` en la red `proxy`, health checks, GitHub Actions con servicio postgres para las e2e y publicación de imágenes en GHCR. Los Dockerfile se escriben sin construirlos en la PC.
- **Fase 5: despliegue.** Runner self-hosted que llama a un script fijo del servidor, creación del admin con el seed, carga del contenido real y, después, el túnel público.
- **Cierre:** borrar `amplify/`, actualizar el README y retirar el soporte mock del arranque de producción.
