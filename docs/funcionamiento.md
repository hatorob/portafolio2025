# Cómo funciona el portafolio (estado actual)

Descripción del sistema tal como está en el código hoy: qué es, qué se puede administrar y qué no, el modelo de datos y la arquitectura. Para el estado de la migración desde AWS está [`plan-migracion.md`](plan-migracion.md); para poner el servidor en marcha, [`servidor.md`](servidor.md); para mejorar la interfaz, [`ux-diseno.md`](ux-diseno.md).

> Lo que aquí se afirma sale de leer el código. Nada de esto se ha visto funcionando contra la API real en un navegador (ver "Qué falta por verificar" al final).

## 1. Qué es

Un portafolio personal con una parte pública y un panel de administración de un único usuario. El contenido (perfil, experiencia, proyectos, blogs) vive en una base de datos y se edita desde el panel; los archivos (fotos, portadas, CV) los guarda la propia API en un volumen.

| Parte | Tecnología | Dónde |
|---|---|---|
| Frontend | React 18, Vite, TanStack Query, Zustand, react-router-dom 7, SCSS, react-hook-form | `apps/web` |
| API | NestJS 12, GraphQL (Apollo, código primero), Prisma 7, PostgreSQL | `apps/api` |
| Compartido | Esquemas Zod y tipos | `packages/shared` |
| Despliegue | Docker (db, api, web con nginx) detrás de Caddy, imágenes en GHCR, runner de GitHub | raíz, `scripts/`, `.github/` |

## 2. Arquitectura

```
Navegador ──HTTPS──► Caddy ──► web (nginx) ──┬─ /            archivos estáticos de la SPA
                                              └─ /api/*  ──► api (NestJS) ──► PostgreSQL
                                                              └─► volumen de archivos (/app/storage)
```

- **Un solo origen.** El navegador solo habla con `web`; nginx reenvía `/api` a la API. Por eso la cookie de sesión (`SameSite=Strict`) funciona y no hay CORS en uso. Solo `web` está en la red de Caddy; la API y la base de datos son internas.
- **API** (todo bajo `/api`):
  - `POST /api/graphql`: datos (perfil, proyectos, experiencias, blogs). En producción no hay introspección ni pantalla de pruebas; máximo 10 campos raíz por consulta.
  - `POST /api/auth/login`, `/refresh`, `/logout` y `GET /api/auth/me`: sesión.
  - `POST/GET/DELETE /api/files/:carpeta/...`: subir (solo ADMIN), leer (público) y borrar (solo ADMIN) archivos.
  - `GET /api/health` (vida) y `/api/health/ready` (base y volumen listos).
- **Frontend por capas** (`apps/web/core`): `domain` (entidades e interfaces, sin infraestructura), `application` (casos de uso) e `infraestructure` (único lugar que conoce el transporte). Un solo archivo, `core/infraestructure/container.ts`, elige entre **mock** (datos de ejemplo en memoria, para desarrollo sin API) y **graphql** (la API real, por defecto en un build de producción). Los hooks de `src/` piden todo al `container`.
- **Contrato frontend–API:** [`apps/api/schema.graphql`](../apps/api/schema.graphql) se genera desde los resolvers; las pruebas de la API exigen que coincida, y las del frontend validan sus consultas contra él.

### Seguridad

- **No hay registro público.** El único usuario (ADMIN) lo crea el *seed* con `SEED_OWNER_EMAIL` y `SEED_OWNER_PASSWORD` (12 caracteres o más). Si ya existe un ADMIN, el seed no cambia nada.
- **Sesión:** `access token` JWT de 15 minutos que el frontend guarda **solo en memoria**, y `refresh token` opaco de 7 días en cookie `httpOnly`, `Secure`, `SameSite=Strict`, que rota en cada uso. Reutilizar un refresh token ya usado revoca toda la sesión.
- **Límites de intentos:** login 3 por minuto por IP y correo (y 10 cada 15 minutos por cuenta); refresh 20 por minuto. Los contadores están en memoria de la API (se pierden al reiniciar).
- **Permisos reales en la API** (la protección del panel en el navegador es solo comodidad):
  - Lectura pública: **solo lo publicado** (`published = true`) de proyectos y blogs. El perfil y las experiencias no tienen estado de publicación: son públicos siempre.
  - Crear, editar y borrar: solo ADMIN. El campo `adminEmail` de los proyectos no se entrega a quien no es ADMIN.
- **Archivos:** el tipo se decide por el contenido real del archivo, no por la extensión. Imágenes JPG, PNG, WebP o GIF de hasta 5 MB; PDF solo en la carpeta `profiles` y hasta 10 MB. Se sirven con `nosniff` y caché larga.

## 3. Modelo de datos

Ocho tablas en PostgreSQL ([`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma)). Todas con `id` UUID, `createdAt` y `updatedAt`.

| Entidad | Campos | Notas |
|---|---|---|
| **User** | email (único), passwordHash (argon2id), role (`ADMIN`), lastLoginAt | Una sola cuenta, creada por el seed |
| **RefreshToken** | userId, familyId, tokenHash, expiresAt, revokedAt, replacedById, userAgent, ip | Solo se guardan hashes; no se purgan los vencidos |
| **Profile** | fullName, role, bio, photo, avatarKey, email, location, skills[], cv, mediaSocial `{github, linkedin, portfolio, facebook, instagram}` | `photo` y `avatarKey` coexisten (`photo` es la que se muestra) |
| **Project** | title, slug (único), shortDescription, imageKey, demoUrl, repoUrl, skills[], featured, published, publishedAt, type (`PROFESSIONAL`/`ACADEMIC`), priority (entero), adminEmail, impact (texto corto, opcional), **caso de estudio** (todo opcional): client, role, periodStart/periodEnd (AAAA-MM-DD; fin vacío = en curso), challenge, contributions[], results[], gallery[] (`{ imageKey, alt, caption? }`, máx. 12, en orden, `alt` obligatorio) | `featured` pone el proyecto primero en la Home (ver §5) |
| **Experience** | company, companyDescription, role, area, responsibilities[], skills[], dateInit, dateEnd, current | Fechas sin hora (`AAAA-MM-DD`) |
| **Blog** | title, slug (único), shortDescription, content, coverImageKey, skills[], published, publishedAt | `content` es texto plano |
| **SiteContent** | textos del hero, cifras (`stats`, máx. 4), secciones (`sections`: visible, navLabel, kicker, title, titleHighlight, subtitle), footerText, textos de la franja de contacto del detalle (projectCtaTitle, projectCtaText, projectCtaLabel), SEO, ogImageKey, accent | Registro único (`id = 1`, `CHECK` en la base): solo se lee y se edita. Lo carga una migración con los textos del mockup |
| **SkillGroup** | name, order, items[] | Grupos de habilidades de la Home; lectura pública, escritura ADMIN. La migración crea los del mockup y «Otras» con las `Profile.skills` que no coincidan |

Las imágenes y el CV se guardan como **claves** (`projects/<uuid>.png`, `profiles/<uuid>.pdf`), no como URL; la URL pública se arma como `/api/files/<clave>`.

Las listas aceptan `limit` (máximo 100, 50 por defecto), `offset`, filtros y orden, y todo eso se resuelve en la base de datos.

## 4. Mapa del sitio

| Ruta | Qué muestra |
|---|---|
| `/` | «Del cable al código»: portada, cifras, experiencia, proyectos destacados, habilidades, blog y contacto. Todos los textos salen de `SiteContent` |
| `/proyectos`, `/proyectos/:slug` | Listado con búsqueda y filtro por tecnología; detalle como caso de estudio (ficha, marco de navegador, reto / qué hice / resultado, galería con visor accesible, anterior y siguiente del mismo tipo, franja de contacto). Todo se edita en el panel por secciones; el stack se muestra con nombres canónicos sin tocar los datos |
| `/blogs`, `/blogs/:slug` | Listado y artículo (texto plano) |
| `/login` | Acceso al panel (errores dentro del formulario) |
| `/admin` | Inicio con conteos de proyectos, artículos y experiencias |
| `/admin/sitio` | Textos y ajustes del sitio, en pestañas: Portada, Cifras, Secciones, Contacto y pie, SEO, Tema |
| `/admin/habilidades` | Grupos de habilidades, ordenables con ↑ ↓ |
| `/admin/perfil`, `/admin/experiencia`, `/admin/proyectos`, `/admin/blogs` | Gestión de cada sección |
| cualquier otra | Página 404 propia |

## 5. Qué se puede administrar y qué no

### 5.1 Desde el panel (`/admin`)

| Sección | Qué se edita |
|---|---|
| **Sitio** (registro único) | Portada (etiqueta, titular y su parte resaltada, presentación, botones, comando del terminal, disponibilidad), cifras, las 5 secciones (visible, texto del menú, etiqueta, título, parte resaltada, subtítulo), pie, SEO (título, descripción, imagen para compartir) y color de acento (4 opciones) |
| **Habilidades** | Grupos con nombre, orden y habilidades |
| **Perfil** (uno solo) | Nombre, rol, bio, correo, ubicación, foto, CV (PDF) y redes. `Profile.skills` ya no se edita (la columna se conserva) |
| **Experiencia** | Empresa, rol, área, fechas, «trabajo actual», descripción, responsabilidades (una por línea), tecnologías y, para la tarjeta de terminal de la portada, «Mostrar en el terminal» con un texto propio opcional (hasta 40 caracteres) |
| **Proyectos** | Título, slug, descripción, impacto, tipo, prioridad, enlaces, tecnologías, imagen, fecha, publicado, destacado |
| **Blog** | Título, slug, descripción, contenido, etiquetas, portada, fecha, publicado |

Cosas que conviene saber al editar:

- **Slug:** se propone desde el título al crear y se puede cambiar; debe ser único. Al editar no cambia solo.
- **Publicar** es la casilla «Publicado». Si se marca sin fecha, se usa la de ese momento. Las listas del panel incluyen los borradores; la parte pública no.
- **Una imagen o CV nuevo** reemplaza al anterior y el anterior se borra del servidor. Si el guardado falla, lo recién subido también se borra.
- **Cerrar con cambios sin guardar** pide confirmación; **eliminar** también. Al guardar sale un aviso breve.
- **Los errores de la API** (validación, sesión vencida, red) se muestran dentro del formulario.
- **El acento** se guarda en el navegador de cada visitante para que no parpadee el color por defecto al cargar.

### 5.2 Lo que sale de la base, pero con reglas fijas en el código

| Qué | Regla |
|---|---|
| Proyectos en la Home | Hasta 6 publicados por tipo; los destacados primero (`featured`), luego por `priority` ascendente (menor número, primero). El panel ordena igual |
| Blogs en la Home | Publicados, los más nuevos primero |
| Listados `/proyectos` y `/blogs` | Publicados, sin paginación |
| Tarjeta de terminal de la portada | Las experiencias marcadas con «Mostrar en el terminal», de la más antigua a la más reciente; el número es su posición entre todas las experiencias y la ✓ va en la última línea. Sin ninguna marcada: la primera, una intermedia y la más reciente |
| Iconos y colores de las habilidades | No hay: se muestran como texto |

### 5.3 Lo que NO se puede administrar (está escrito en el código)

Cambiarlo exige editar código y volver a desplegar.

| Qué | Dónde está |
|---|---|
| Logo del encabezado y marca del pie | `public/LOGO.svg`, `public/marca.png` |
| Etiquetas de las tarjetas («Actualidad», «Leer más», etc.) | Componentes de `src/components/home` y `utils/formateDateRange.ts` |
| Colores, tipografías y espaciados | `src/styles/base/_tokens.scss` |
| Los 4 colores de acento posibles | `ACCENTS` en `packages/shared` y la web |
| **Metas para los rastreadores** | `index.html` trae valores fijos de respaldo: quien no ejecuta JavaScript (rastreadores, vista previa al compartir) ve esos, no los del panel |

Tampoco existen: reordenar proyectos arrastrando, vista previa antes de publicar, Markdown en blogs, y gestión de usuarios (una sola cuenta, sin cambio de contraseña desde el panel).

## 6. Flujos principales

**Visitante:** abre `/` → el frontend pide perfil, experiencias, proyectos y blogs publicados por GraphQL → la API devuelve solo lo público → las imágenes se piden a `/api/files/...`.

**Administrador:** entra en `/login` → recibe el access token (memoria) y la cookie de refresh → el panel carga las listas completas, borradores incluidos → al guardar, el frontend sube primero las imágenes (si hay) y después manda el registro → si el token vence, se renueva solo una vez y se reintenta; si la sesión se pierde, vuelve a `/login` y se vacía la caché.

**Despliegue:** merge a `main` → CI (lint, tipos, pruebas, e2e con PostgreSQL, prueba de humo de las imágenes) → imágenes en GHCR → el runner del servidor actualiza el clon, baja las imágenes y espera a que estén sanas (si no, vuelve a la versión anterior). Detalle en [`servidor.md`](servidor.md).

## 7. Defectos y límites conocidos

Resueltos en el rediseño: las listas del panel ya se refrescan tras borrar (claves de caché en plural, con prueba); el detalle del blog usa `useParams`; `/proyectos/:slug`, `/admin` y el 404 existen.

Siguen pendientes:

1. **La búsqueda se lanza en cada tecla**, sin espera, y las listas no se paginan aunque la API lo soporta.
2. **Subida a medias:** si se suben foto y CV y falla el segundo, se limpian ambos, pero una caída entre el guardado y la limpieza del archivo viejo deja un archivo huérfano. Tampoco se purgan los refresh tokens vencidos.
3. **SEO para rastreadores:** ver 5.3. Resolverlo exigiría renderizar en servidor o servir las metas desde el proxy.
4. **El orden de habilidades** se guarda con una petición por grupo movido; si una falla, el orden queda a medias hasta repetirlo.
5. **Sin e2e del panel:** hay pruebas unitarias y de componentes, pero ningún recorrido real contra la API.

De despliegue: ver la deuda en [`plan-migracion.md`](plan-migracion.md) (contadores de intentos en memoria, copias de seguridad en el mismo disco, etc.).

## 8. Qué falta por verificar

- Nada se ha visto en un navegador con datos reales; las pruebas del frontend usan datos de ejemplo en memoria.
- La parte visual (fidelidad al mockup, 375 px, foco y teclado en el panel) la valida tu ojo con `pnpm dev`.
- Los e2e de la API, las migraciones y las imágenes de Docker se validan por primera vez en el CI y en el servidor.
- Antes del merge a `main` conviene `sudo respaldar-portafolio` en el servidor: las migraciones del rediseño crean tablas y cargan los textos iniciales.
