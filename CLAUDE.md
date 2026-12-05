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
- No subir etiquetas ni ramas (`git push`) sin que se pida. Nunca `git push` a `main` y no crear ramas sin autorización explícita; el merge lo hace el dueño.
- Las ramas de trabajo salen de `develop` y se crean con `git checkout --no-track -b <rama> develop` (sin upstream: un push accidental no cae en `develop` ni en `main`).
- Cada merge a `main` se despliega solo a producción: `main` siempre desplegable y migraciones compatibles con la versión que está corriendo.

## Arquitectura

- `core/domain` y `core/application` (interfaces de repositorio y casos de uso) no dependen de ninguna infraestructura. Solo `core/infraestructure` conoce el transporte.
- Los hooks piden los repositorios a `core/infraestructure/container.ts`; nunca `new XRepository()`. Una variable de Vite elige entre `mock` y `graphql`.
- Los filtros son tipos propios del dominio (`ProjectFilter`, etc.). Prohibida la sintaxis de AppSync (`eq`, `or`) fuera de un adaptador.
- Orden, límite y paginación se resuelven en la base de datos, no en el navegador.

## Datos

- Ids uuid, tablas en snake_case con `@@map`, fechas en UTC, `createdAt` y `updatedAt` en todos los modelos.
- Migraciones de Prisma versionadas en el repo y aplicadas con `prisma migrate deploy` al arrancar la API. Deben poder aplicarse sobre datos reales: una columna NOT NULL nueva lleva valor por defecto o relleno previo; no borrar ni renombrar columnas en un solo paso.
- El seed solo crea el usuario admin (credenciales por variables de entorno). Nunca proyectos ni blogs de ejemplo en la base: los datos de ejemplo viven solo en los mocks del frontend.
- Excepción del rediseño: los textos iniciales del sitio (`SiteContent`) y los grupos de habilidades se cargan con una **migración** (INSERT idempotente), no con el seed, para que el primer despliegue se vea como el diseño. No cambian datos reales ya guardados.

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

## Sistema visual (rediseño "Del cable al código")

Referencia: el mockup de `docs/` y el plan en `docs/plan-rediseno.md`. Todo valor visual sale de un token; prohibidos colores, radios y espaciados sueltos y los estilos en línea.

- **Colores** (variables CSS en `:root`): `--color-fondo` #070B12 · `--color-superficie` #0F1623 · `--color-superficie-2` #141D2E · `--color-superficie-hundida` #0C121D · `--color-texto` #E8EEF5 · `--color-texto-suave` #C9D3DF · `--color-texto-apagado` #8A97AA · `--color-acento` #2DD4F0 · `--color-sobre-acento` #070B12 · `--color-senal` #3DDC97 · `--color-aviso` #F5B748 · `--color-borde` #1E2A3D · `--color-borde-fuerte` #243044 · `--color-borde-campo` #36465F (solo decorativo) · `--color-borde-control` #5B6B84 · `--color-divisor` #1A2332.
- **Reglas de color:** un solo color de marca (el acento). El verde (`senal`) solo con significado (disponible, trabajo actual, éxito) y el ámbar (`aviso`) con moderación. Texto sobre fondo cian: siempre `--color-sobre-acento`, nunca blanco. Sin fucsia, sin el violeta `#4834d4` como texto, sin negro puro y sin resplandores salvo en la foto del hero.
- **Contraste:** texto normal 4,5:1; bordes de campos y botones, y todo componente que se identifique por su borde, 3:1 (WCAG 1.4.11). `--color-borde-campo` #36465F da solo 2,06:1, así que es solo decorativo: campos, botón secundario, selector y punto de salto inactivo usan `--color-borde-control` (3,12–3,64:1).
- **Tipografía** (alojada con @fontsource, nunca Google Fonts): títulos Space Grotesk 500/600/700, sin cursiva y a la izquierda (salvo el hero); texto Inter 400/500/600; detalles técnicos (navegación, kickers, fechas, etiquetas, tarjeta de terminal) JetBrains Mono 400/500. Escala 12/13/14/15/16/18/20/22/24/30/40/48/56/72 px; h1 del hero de 72 px (line-height 1.02, letter-spacing -0.03em, con `clamp()` en móvil) y h2 de 48 px (-0.02em).
- **Forma:** radios 6/8/10/12/16/20/24/28/999 px con su uso fijado en el plan; espaciado en múltiplos de 4 y 8; contenedor de 1200 px con 32 px laterales; secciones separadas 96–112 px.
- **Movimiento y foco:** transiciones de 150–250 ms; todo lo animado se apaga con `prefers-reduced-motion`. Foco: `outline` de 2 px en el acento con offset de 3 px en `:focus-visible`.
- **Marca:** el monograma `LOGO.svg` y el logotipo `marca.png` (`< ALEJANDRO TORO >`) son los activos de la marca; no se redibujan ni se sustituyen por texto.
- **Textos administrables:** ningún texto visible de la web pública va fijo en el código, salvo etiquetas de interfaz genéricas ("Ver proyecto", "Copiar correo"). El resto sale de la base (`SiteContent`, perfil, experiencias, proyectos, blogs, grupos de habilidades).
- **Semántica:** `header`, `nav`, `main`, `section`, `footer`; un solo `h1` por página; botones reales (`button`) para lo que actúa y enlaces para lo que navega; modales con `<dialog>`.

## Pruebas

- Cada cambio de comportamiento trae su prueba (unitaria o e2e).
- Los permisos se prueban: sin token o sin rol ADMIN, las mutaciones fallan; los no publicados no se ven en lectura pública.

## Qué revisar en un PR

En este orden: errores de lógica y casos límite; seguridad (permisos sin comprobar en la API, entradas sin validar, secretos); migraciones que puedan fallar o perder datos; pruebas que faltan; reglas de este archivo. Cada comentario dice qué pasa, por qué importa y cómo arreglarlo.
