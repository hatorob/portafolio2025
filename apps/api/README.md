# @portafolio/api

API del portafolio: NestJS 12 + GraphQL (code-first, Apollo) + Prisma 7 + PostgreSQL. Los tipos y la validación de entrada vienen de [`@portafolio/shared`](../../packages/shared) (esquemas Zod), los mismos que usará el frontend.

## Qué expone

| Ruta | Qué | Acceso |
|---|---|---|
| `POST /api/auth/login` | Correo y contraseña → access token (15 min) en el cuerpo y refresh token en cookie | público (con límite de intentos) |
| `POST /api/auth/refresh` | Cambia el refresh token por uno nuevo (rotación) | cookie |
| `POST /api/auth/logout` | Revoca el refresh token | público |
| `GET /api/auth/me` | Quién soy | sesión |
| `POST /api/graphql` | CRUD de `profile`, `project`, `experience` y `blog` | lectura pública, escritura ADMIN |
| `POST /api/files/:folder` | Sube una imagen (o el CV en `profiles`) → `{ key }` | ADMIN |
| `GET /api/files/:folder/:name` | Sirve el archivo | público |
| `DELETE /api/files/:folder/:name` | Borra el archivo | ADMIN |
| `GET /api/health`, `/api/health/ready` | Vivo / listo (base de datos y volumen de archivos) | público |

Todos los errores tienen el mismo formato, en REST y en GraphQL: `{ code, message, details?, requestId }` (en GraphQL va en `extensions`). Códigos: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `FILE_TOO_LARGE`, `FILE_TYPE_NOT_ALLOWED`, `RATE_LIMITED`, `SERVICE_UNAVAILABLE`, `INTERNAL_ERROR`.

### GraphQL

- Lecturas: `projects`, `project(id)`, `blogs`, `blog(id)`, `experiences`, `experience(id)`, `profiles`, `profile(id)`. Reciben `options: { limit, offset, filter, orderBy }`; el límite máximo es 100 (50 por defecto). Orden, límite y paginación se resuelven en la base de datos.
- Escrituras: `create*`, `update*` (parcial: lo que no se envía no cambia, `null` borra) y `delete*`. Todas exigen ADMIN.
- Quien no es ADMIN solo ve `published = true` (proyectos y blogs) y nunca `adminEmail`. Experiencias y perfil son públicos.
- Las fechas de experiencias (`dateInit`, `dateEnd`) viajan como texto `AAAA-MM-DD`; el resto como fecha ISO.
- Las imágenes se guardan en el registro como **clave** (`projects/<uuid>.png`), no como URL: el frontend arma la URL con `/api/files/<clave>`.
- La introspección está apagada en producción y una consulta puede tener como máximo 10 campos en la raíz.

## Variables de entorno

Validadas con Zod al arrancar (`src/config/env.schema.ts`): si falta una obligatoria, la API no arranca. La API **no lee ningún archivo `.env`**; las variables vienen del entorno (docker compose, CI). Plantilla en [`.env.example`](.env.example).

| Variable | Obligatoria | Qué |
|---|---|---|
| `DATABASE_URL` | sí | Cadena de PostgreSQL |
| `WEB_ORIGIN` | sí | Origen del frontend para CORS, sin ruta ni `/` final |
| `JWT_SECRET` | sí | Firma de los access tokens, mínimo 32 bytes (`openssl rand -base64 48`) |
| `PORT` | no (3000) | Puerto |
| `STORAGE_DIR` | no (`./storage`) | Volumen de imágenes y CV |
| `LOG_LEVEL` | no (`info`) | `fatal` … `silent` |
| `NODE_ENV` | no | `production` apaga la introspección |
| `SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD` | solo el seed | Cuenta ADMIN inicial (contraseña de 12+ caracteres) |

## Comandos

Desde la raíz del repositorio (`pnpm gen` compila `@portafolio/shared` y genera el cliente de Prisma; `lint`, `typecheck` y `test` ya lo ejecutan):

```bash
pnpm gen
pnpm --filter @portafolio/api start:dev      # necesita DATABASE_URL, WEB_ORIGIN y JWT_SECRET en el entorno
pnpm --filter @portafolio/api test           # unitarias (sin base de datos)
pnpm --filter @portafolio/api test:cov       # unitarias con umbrales de cobertura
pnpm --filter @portafolio/api test:e2e       # necesita PostgreSQL: ver abajo
pnpm --filter @portafolio/api db:migrate     # prisma migrate deploy
pnpm --filter @portafolio/api db:seed        # crea el ADMIN (en el servidor: node dist/scripts/seed.js)
```

## Base de datos y migraciones

El esquema está en `prisma/schema.prisma` y las migraciones en `prisma/migrations/`. La migración inicial se generó **sin conectarse a una base**:

```bash
pnpm exec prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script -o prisma/migrations/<fecha>_init/migration.sql
```

más un `migration_lock.toml` escrito a mano y sin las líneas `CREATE SCHEMA`. Ese SQL se valida por primera vez en los e2e (el `global-setup` ejecuta `prisma migrate deploy`). En el servidor, las migraciones se aplican al arrancar con `prisma migrate deploy` (Fase 4). Un cambio de esquema nuevo: editar `schema.prisma` y generar la migración con `prisma migrate dev` contra una base de desarrollo del servidor, nunca en la PC.

## Pruebas

- **Unitarias** (`src/**/*.spec.ts`): lógica pura y servicios con Prisma simulado. Se pueden correr en cualquier máquina.
- **e2e** (`test/*.e2e-spec.ts`): la app completa contra PostgreSQL real. Corren en GitHub Actions (servicio `postgres:18-alpine`). El `global-setup` **borra y recrea** la base de `DATABASE_URL`, por eso se niega a funcionar si su nombre no termina en `_e2e`. Para correrlas a mano, apunta `DATABASE_URL` a una base desechable del servidor, por ejemplo `postgresql://usuario:clave@servidor:5432/portafolio_e2e`.

## Seguridad: decisiones que conviene conocer

- **Sesión.** Access token JWT corto (HS256) con solo el `sub`; el rol se lee de la base en cada petición, así que quitar a un usuario surte efecto de inmediato. El refresh token es opaco, se guarda hasheado (SHA-256) y rota en cada uso; reutilizar uno ya rotado revoca toda la sesión. Va en cookie `httpOnly`, `Secure`, `SameSite=Strict` y solo para `/api/auth`. El frontend guarda el access token **solo en memoria**.
- **Contraseñas.** argon2id. El login tarda lo mismo con un correo que no existe que con uno que sí, y responde igual en ambos casos.
- **Autorización por defecto cerrada.** Un guard global exige sesión en todo endpoint salvo los marcados `@Public` o `@OptionalAuth`; las escrituras llevan `@Roles('ADMIN')`. Hay tests que fallan si un resolver o ruta nueva no declara su acceso.
- **Archivos.** El tipo se decide por los bytes (`file-type`), nunca por el nombre ni el `Content-Type`. SVG y HTML se rechazan. La clave de archivo tiene una forma estricta (`<carpeta>/<uuid>.<ext>`) que impide recorridos de ruta; se sirven con `nosniff`, una CSP restrictiva y caché inmutable.
- **No hay registro público**: el único usuario es el ADMIN que crea el seed.

## Límites conocidos

- Los contadores del límite de intentos (login, refresh) viven en memoria: válido con una sola instancia de la API.
- `trust proxy` vale 1 (Caddy). Con un túnel delante de Caddy habrá dos saltos: revisarlo al publicar, o el límite por IP verá la IP del túnel.
- GraphQL no tiene límite de peticiones por minuto, solo el tope de campos en la raíz: ponerlo en Caddy o en el túnel.
- Borrar un archivo no comprueba si un registro lo referencia, y los archivos subidos que nunca se enlazan quedan huérfanos en el volumen.
- Los refresh tokens vencidos no se purgan de la tabla.
- Publicar (`published = true`) no rellena `publishedAt`: sin fecha, el registro queda al final al ordenar por ella.
- Los filtros GraphQL rechazan `null` explícito (omite el campo en lugar de enviarlo nulo).
