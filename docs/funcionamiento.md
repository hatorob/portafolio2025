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
| **Project** | title, slug (único), shortDescription, imageKey, demoUrl, repoUrl, skills[], featured, published, publishedAt, type (`PROFESSIONAL`/`ACADEMIC`), priority (entero), adminEmail, impact (texto corto, opcional) | `featured` y `publishedAt` no cambian lo que ve el público (ver §5) |
| **Experience** | company, companyDescription, role, area, responsibilities[], skills[], dateInit, dateEnd, current | Fechas sin hora (`AAAA-MM-DD`) |
| **Blog** | title, slug (único), shortDescription, content, coverImageKey, skills[], published, publishedAt | `content` es texto plano |
| **SiteContent** | textos del hero, cifras (`stats`, máx. 4), secciones (`sections`: visible, navLabel, kicker, title, titleHighlight, subtitle), footerText, SEO, ogImageKey, accent | Registro único (`id = 1`, `CHECK` en la base): solo se lee y se edita. Lo carga una migración con los textos del mockup |
| **SkillGroup** | name, order, items[] | Grupos de habilidades de la Home; lectura pública, escritura ADMIN. La migración crea los del mockup y «Otras» con las `Profile.skills` que no coincidan |

Las imágenes y el CV se guardan como **claves** (`projects/<uuid>.png`, `profiles/<uuid>.pdf`), no como URL; la URL pública se arma como `/api/files/<clave>`.

Las listas aceptan `limit` (máximo 100, 50 por defecto), `offset`, filtros y orden, y todo eso se resuelve en la base de datos.

## 4. Mapa del sitio

| Ruta | Estado | Qué muestra |
|---|---|---|
| `/` | Funciona | Presentación, habilidades, experiencia, proyectos profesionales y académicos, últimos blogs |
| `/proyectos` | Funciona | Listado con búsqueda y filtros |
| `/proyectos/:slug` | **Sin hacer** | Solo un título "Project"; las tarjetas no enlazan a ella |
| `/blogs` | Funciona | Listado con búsqueda y filtro |
| `/blogs/:slug` | Funciona | Artículo (texto plano), fecha, tecnologías y portada |
| `/login` | Funciona | Acceso al panel |
| `/admin` | **Vacía** | Página de inicio del panel con solo el texto "HomeAdmin" |
| `/admin/perfil`, `/admin/experiencia`, `/admin/proyectos`, `/admin/blogs` | Funcionan | Gestión de cada sección |

No hay página 404 propia ni `errorElement`: una ruta inexistente muestra el error por defecto de react-router. `src/pages/Experiences` existe pero no está conectada a ninguna ruta.

## 5. Qué se puede administrar y qué no

### 5.1 Desde el panel (`/admin`)

| Sección | Campos que se editan | Acciones |
|---|---|---|
| **Perfil** (uno solo) | Nombre, rol, foto, email, ubicación, skills, CV (PDF), GitHub, LinkedIn, Portfolio, Facebook, Instagram, bio | Crear (solo si no existe), editar, borrar |
| **Experiencia** | Empresa, rol, área, responsabilidades, skills, fecha de inicio y de fin, "trabajo actual", descripción de la empresa | Crear, editar, borrar |
| **Proyectos** | Título, slug, demo, repositorio, skills, tipo, prioridad, fecha de publicación, destacado, publicado, descripción corta, imagen | Crear, editar, borrar (borra también la imagen) |
| **Blogs** | Título, slug, skills, publicado, fecha de publicación, contenido, descripción corta, portada | Crear, editar, borrar |

Cosas que conviene saber al editar:

- **Skills, responsabilidades:** se escriben separadas por comas. Una coma dentro de una frase la parte en dos elementos.
- **Slug:** se escribe a mano y debe ser único; no se genera desde el título.
- **Publicar un proyecto o blog** es la casilla "Publicado". Si se marca sin fecha, se usa la de ese momento.
- **Una imagen nueva** reemplaza a la anterior y la anterior se borra del servidor. Si el guardado falla, la recién subida también se borra.
- **Los errores de la API** (validación, sesión vencida, red) se muestran dentro del formulario.
- Las listas del panel **incluyen los borradores**; la parte pública no.

### 5.2 Lo que sale de la base, pero con reglas fijas en el código

| Qué | Regla actual (en `Home.tsx` y los listados) |
|---|---|
| Experiencias en la Home | Las 50 primeras (límite por defecto de la API), de más reciente a más antigua por fecha de inicio |
| Proyectos profesionales en la Home | Publicados, tipo `PROFESSIONAL`, hasta **5**, por `priority` ascendente (menor número, primero) |
| Proyectos académicos en la Home | Igual, tipo `ACADEMIC`, hasta **5** |
| Blogs en la Home | Publicados, hasta **3**, el más nuevo primero |
| Listados `/proyectos` y `/blogs` | Publicados, orden por fecha de creación descendente, **sin paginación** |

`featured` (destacado) y `publishedAt` se guardan pero **no afectan** nada de lo que ve el visitante. El panel ordena los proyectos por prioridad descendente, la Home por ascendente.

### 5.3 Lo que NO se puede administrar (está escrito en el código)

Cambiarlo exige editar código y volver a desplegar.

| Qué | Dónde está |
|---|---|
| Frase de presentación "Apasionado por el mundo IT, con más de 4 años de experiencia…", "Yo soy," y los títulos de sección (HABILIDADES FRONTEND - BACKEND, Experiencia laboral, Proyectos profesionales, Proyectos académicos, Blogs, "Ver más") | `src/pages/Home/Home.tsx` |
| Nombre y rol de reserva (si no hay perfil) | `Home.tsx` |
| Menú (Inicio, Proyectos, Blogs), logo, pie de página y su imagen de marca | `Navbar.tsx`, `Footer.tsx`, `public/LOGO.svg`, `public/marca.png` |
| Etiquetas de las tarjetas ("Cargo:", "Área:", "Responsabilidades:", "Habilidades:", "Actualidad", "Leer más") | `CardExp.tsx`, `CardBlog.tsx`, `utils/formateDateRange.ts` |
| **Iconos de habilidades:** solo existen 18 (html, css, javascript, typescript, angular, bootstrap, react, nodejs, php, db, mysql, mongodb, postgresql, git, aws, prisma, next, tailwind). Una clave que no esté en esa lista no pinta nada | `components/Skills/Skills.tsx` |
| Opciones del filtro de tecnología de proyectos y blogs: solo "react" y "angular" | `Projects.tsx`, `Blogs.tsx` |
| Título de la pestaña ("AlejandroToroDev"), favicon e idioma de la página | `index.html` |
| Colores, tipografías y espaciados | `src/styles/base/_variables.scss` |
| Los datos de la API (`bio`, `email` y `location` del perfil) se guardan y se editan, **pero ninguna página pública los muestra** | — |

Tampoco existen hoy: reordenar proyectos arrastrando, vista previa antes de publicar, edición de Markdown o texto enriquecido en blogs, filtro en la lista de experiencias del panel, ni gestión de usuarios (una sola cuenta, sin cambio de contraseña desde el panel).

## 6. Flujos principales

**Visitante:** abre `/` → el frontend pide perfil, experiencias, proyectos y blogs publicados por GraphQL → la API devuelve solo lo público → las imágenes se piden a `/api/files/...`.

**Administrador:** entra en `/login` → recibe el access token (memoria) y la cookie de refresh → el panel carga las listas completas, borradores incluidos → al guardar, el frontend sube primero las imágenes (si hay) y después manda el registro → si el token vence, se renueva solo una vez y se reintenta; si la sesión se pierde, vuelve a `/login` y se vacía la caché.

**Despliegue:** merge a `main` → CI (lint, tipos, pruebas, e2e con PostgreSQL, prueba de humo de las imágenes) → imágenes en GHCR → el runner del servidor actualiza el clon, baja las imágenes y espera a que estén sanas (si no, vuelve a la versión anterior). Detalle en [`servidor.md`](servidor.md).

## 7. Defectos y límites conocidos

Funcionales (encontrados al leer el código; confirmados los de las claves de caché, la ruta del blog y el perfil):

1. **Las listas del panel no se refrescan tras borrar** blogs, experiencias o perfil: los hooks de borrado invalidan `["blog"]`, `["experience"]` y `["profile"]`, pero las listas usan `["blogs"]`, `["experiences"]` y `["profiles"]`. Los proyectos sí funcionan. Se arregla cambiando tres claves.
2. **El detalle de blog lee el slug de la URL con `useLocation`** en vez de `useParams`; funciona, pero es frágil.
3. **Los dos filtros de `/proyectos` comparten `id="technology"`** (HTML inválido).
4. **La búsqueda se lanza en cada tecla**, sin espera, y las listas no se paginan aunque la API lo soporta.
5. **`/proyectos/:slug` y `/admin` son páginas vacías** y `featured` no se usa.
6. **Subida a medias:** si se suben avatar y CV y falla el segundo, el primero queda huérfano en el servidor. Tampoco se purgan los refresh tokens vencidos.
7. **Sin pruebas de componentes** (páginas y formularios solo se revisan con tipos, lint y a mano).

De despliegue: ver la deuda en [`plan-migracion.md`](plan-migracion.md) (contadores de intentos en memoria, copias de seguridad en el mismo disco, etc.).

## 8. Qué falta por verificar

- Nada se ha visto en un navegador con datos reales; las pruebas del frontend usan un `fetch` simulado.
- Los datos del mock (`core/infraestructure/mock/data.ts`) son de ejemplo: no se sabe qué contenido real hay o habrá en la base.
- Los e2e de la API, la migración SQL y las imágenes de Docker se validan por primera vez en el CI y en el servidor.
