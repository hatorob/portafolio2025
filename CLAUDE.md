# Portafolio 2025: reglas del proyecto

Portafolio personal. Monorepo con pnpm: `apps/web` (React 18 + Vite + TanStack Query + Zustand + SCSS), `apps/api` (NestJS + GraphQL code-first + Prisma + PostgreSQL) y `packages/shared` (esquemas Zod y tipos compartidos). Se despliega en el servidor casero `bastion` (Ubuntu + Docker, detrás de Caddy, red `proxy`). Ya no depende de AWS: la versión con Amplify quedó en la etiqueta `v1-aws-amplify`.

Todo se escribe en español: código de negocio, mensajes, comentarios, commits y revisiones.

## Regla dura: nada de Docker en la PC

- NO ejecutar `docker`, `docker compose` ni nada que levante contenedores o bases de datos en esta máquina.
- Verificación local permitida: `pnpm install`, `pnpm lint`, `pnpm typecheck`, pruebas unitarias y `pnpm build`.
- Las pruebas e2e (necesitan PostgreSQL) corren solo en GitHub Actions con un servicio postgres.
- El primer entorno real es el servidor. El frontend se trabaja sin backend con repositorios mock.
- Si algo parece requerir una base o un contenedor local, parar y preguntar.

## Comandos

`pnpm install` · `pnpm lint` · `pnpm typecheck` · `pnpm build` · `pnpm dev` (frontend con datos mock) · `pnpm --filter web <script>`
`pnpm gen` (compila shared y genera Prisma) · `pnpm --filter @portafolio/api test:cov` · `pnpm --filter web test` (unitarias). `test:e2e` necesita PostgreSQL: **solo en CI**, no se corre en la PC. Detalle en `apps/api/README.md` y `apps/web/README.md`.

Frontend: `VITE_DATA_SOURCE` (`mock` en desarrollo, `graphql` por defecto en un build de producción) y `VITE_DEV_API` (a dónde reenvía Vite `/api`) en `apps/web/.env`; ver `apps/web/.env.example`.
Despliegue: `docker-compose.server.yml` (db, api y web detrás de Caddy) con las variables de `.env.example` de la raíz; las imágenes las construye y publica el CI (job `humo` + `docker`). Dockerfile en `apps/api/` y `apps/web/`, nunca se construyen en la PC; `scripts/humo-imagenes.sh` es la prueba de humo que corre CI.
`pnpm` bloquea los scripts de instalación: las excepciones están en `allowBuilds` de `pnpm-workspace.yaml`.

## Forma de trabajo

- Cada fase: mostrar el plan, esperar el OK, implementar, verificar y hacer commit.
- Mover archivos con `git mv`; nunca borrar y recrear (se pierde el historial).
- Commits pequeños, en español, con prefijo (`feat:`, `fix:`, `chore:`).
- No subir etiquetas ni ramas (`git push`) sin que se pida.

## Arquitectura

- `core/domain` y `core/application` (interfaces de repositorio y casos de uso) no dependen de ninguna infraestructura. Solo `core/infraestructure` conoce el transporte.
- Los hooks piden los repositorios a `core/infraestructure/container.ts`; nunca `new XRepository()`. Una variable de Vite elige entre `mock` y `graphql`.
- Los filtros son tipos propios del dominio (`ProjectFilter`, etc.). Prohibida la sintaxis de AppSync (`eq`, `or`) fuera de un adaptador.
- Orden, límite y paginación se resuelven en la base de datos, no en el navegador.

## Datos

- Ids uuid, tablas en snake_case con `@@map`, fechas en UTC, `createdAt` y `updatedAt` en todos los modelos.
- Migraciones de Prisma versionadas en el repo y aplicadas con `prisma migrate deploy` al arrancar la API. Deben poder aplicarse sobre datos reales: una columna NOT NULL nueva lleva valor por defecto o relleno previo; no borrar ni renombrar columnas en un solo paso.
- El seed solo crea el usuario admin (credenciales por variables de entorno). Nunca contenido de ejemplo en la base. Los datos de ejemplo viven solo en los mocks del frontend.

## Backend

- Validación con esquemas Zod de `packages/shared`. Sin class-validator.
- Variables de entorno validadas con Zod al arrancar: la API no arranca si falta una obligatoria. Toda variable nueva va en el esquema de entorno y en `.env.example`.
- Errores de dominio traducidos por un filtro global; no devolver errores internos al cliente.
- Logs sin contraseñas, tokens ni datos personales.
- Subida de imágenes solo ADMIN, con validación de tipo y tamaño; lectura pública desde `STORAGE_DIR`.

## Seguridad y permisos

- Sin registro público. Un único usuario ADMIN creado por el seed. Login devuelve un access token JWT (15 min) y deja un refresh token rotatorio en cookie `httpOnly`.
- Lectura pública solo de lo publicado (`published = true` donde aplique). Crear, editar y borrar solo ADMIN.
- La seguridad real está en la API; las guardias del frontend son comodidad.
- Secretos fuera del código y del repo (`.env`, `amplify_outputs.json`).

## Frontend

- Datos del servidor con TanStack Query; Zustand solo para sesión y preferencias de UI.
- El access token vive solo en memoria: nunca en `localStorage` ni `sessionStorage`.
- Prohibido `dangerouslySetInnerHTML`; el contenido se muestra como texto.
- Llamadas a la API con rutas relativas (`/api/...`).
- Nunca dos renovaciones de sesión a la vez: la API cierra la sesión si un refresh token se usa dos veces. Toda la lógica de sesión está en `SessionManager`; no llamar a `/api/auth/refresh` desde otro sitio.
- El contrato con la API es `apps/api/schema.graphql`. Si cambia el esquema de la API: `UPDATE_SCHEMA=1 pnpm --filter @portafolio/api test`, confirmar el archivo y ajustar `core/infraestructure/graphql/entities.ts`; `contract.test.ts` falla si algo no coincide. Al editar, `null` borra un valor y `undefined` no lo cambia.
- Accesibilidad: etiquetas en los campos, foco visible, navegación por teclado.

## Pruebas

- Cada cambio de comportamiento trae su prueba (unitaria o e2e).
- Los permisos se prueban: sin token o sin rol ADMIN, las mutaciones fallan; los no publicados no se ven en lectura pública.

## Qué revisar en un PR

En este orden: errores de lógica y casos límite; seguridad (permisos sin comprobar en la API, entradas sin validar, secretos); migraciones que puedan fallar o perder datos; pruebas que faltan; reglas de este archivo. Cada comentario dice qué pasa, por qué importa y cómo arreglarlo.
