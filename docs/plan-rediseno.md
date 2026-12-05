# Plan de rediseño "Del cable al código" + todo administrable

**Fase 0: lectura y plan. Nada de esto está implementado.** Cada fase espera tu OK, se verifica y va en su propio PR. Las decisiones del dueño están en §8. Complementa a [`ux-diseno.md`](ux-diseno.md) (diagnóstico) y [`funcionamiento.md`](funcionamiento.md) (estado actual).

## 1. Qué se ha leído

- El **mockup** (`docs/mockup/Portafolio Alejandro Toro — Mockup Del cable al código.html`): es un paquete del editor que lleva dentro la plantilla de la Home, tres fuentes y las librerías del editor. Desempaqueté la plantilla para estudiarla (fuera del repo) y la reproduciré con React y SCSS, sin copiar su código. **Solo es la Home a 1440 px**: no hay diseño móvil ni de las demás páginas; los derivaré del mismo sistema y te los enseñaré antes de darlos por buenos.
- `CLAUDE.md`, [`ux-diseno.md`](ux-diseno.md), el modelo de datos, la API, el panel y la Home actuales.
- Tus activos de marca: `LOGO.svg` (monograma AT con degradado `#00FFB3`→`#00B3FF`) y `marca.png` (logotipo `< ALEJANDRO TORO >`, texto blanco). Se usan tal cual: el mockup dibuja la marca con texto `<AT />`, y eso **no** se reproduce.

## 2. De dónde sale cada texto del mockup

Todo lo visible va a la base de datos, salvo las etiquetas genéricas de interfaz.

| Lo que se ve | Origen |
|---|---|
| Marca del header | Activo `LOGO.svg` (imagen, no texto) |
| `<Experiencia />`, `<Proyectos />`, `<Habilidades />`, `<Blog />` | `SiteContent.secciones.<x>.navLabel` |
| Botón "Hablemos" del header | `SiteContent.secciones.contacto.navLabel` |
| Píldora "● Disponible para proyectos" | `hero.available` + `hero.availabilityLabel` (se oculta si `available` es falso) |
| "Armenia, Quindío · Colombia" | `Profile.location` |
| `// Ingeniero de software · Full Stack` | `hero.kicker` |
| h1 con el nombre | `Profile.fullName` |
| Titular con parte resaltada | `hero.headline` + `hero.headlineHighlight` |
| Párrafo del hero | `hero.intro` |
| "Ver proyectos" / "Descargar CV" | `hero.primaryCtaLabel` / `hero.secondaryCtaLabel`; el CV es `Profile.cv` (el mockup lo enlaza a `#contacto`, pero es un marcador) |
| GitHub, LinkedIn, correo | `Profile.mediaSocial.github`, `.linkedin`, `Profile.email` |
| Foto | `Profile.photo` |
| Tarjeta de terminal | Líneas de las experiencias (ver pregunta 9) |
| Cifras (valor + etiqueta) | `SiteContent.stats` (máximo 4) |
| Kicker, título y subtítulo de cada sección | `SiteContent.secciones.<x>` |
| Saltos de experiencia | `Experience` (empresa, cargo, área, fechas, responsabilidades, skills, descripción de la empresa) |
| Numeración 01…09 | Calculada (cronológica); no se guarda |
| Tarjetas de proyecto | `Project` (+ `impact` nuevo) |
| Grupos de habilidades | `SkillGroup` nuevo |
| Entradas del blog, fecha y "4 min" | `Blog`; el tiempo de lectura se calcula del contenido |
| Bloque de contacto (nota, titular, texto) | `SiteContent.contacto` |
| Pie de página | `marca.png` + `SiteContent.footerText` + año y `Profile.location` calculados |
| Texto de botones como "Ver proyecto", "Demo", "Código", "Copiar correo", "Profesionales"/"Académicos", "Ver todos los artículos" | Fijos: etiquetas de interfaz |

## 3. Dónde propongo desviarme del mockup, o hay algo que decidir

1. **Bordes de campos y botones (accesibilidad).** Verifiqué tus contrastes: los de la tabla son correctos. Pero `--color-borde-campo` `#36465F` da **2,06:1** sobre el fondo y 1,90:1 sobre la superficie, y WCAG 1.4.11 exige 3:1 para el borde que identifica un campo o un botón. Los bordes decorativos (`borde`, `borde-fuerte`, `divisor`) no lo necesitan. Propongo un token nuevo **`--color-borde-control: #5B6B84`** (3,64 sobre el fondo, 3,35 sobre superficie, 3,12 sobre superficie-2) para campos, botón secundario, selector y punto de salto inactivo, y dejar `#36465F` para lo decorativo.
2. **Marca.** `LOGO.svg` sustituye al `<AT />` de texto y `marca.png` al `< ALEJANDRO TORO >` del pie. El degradado del monograma (verde azulado a azul) convive con el acento `#2DD4F0` sin chocar, pero es el único sitio con degradado.
3. **Numeración.** La primera experiencia es la 01 y la actual la última, con la más reciente arriba. El mockup numera al revés; sigo tu regla.
4. **El mockup tiene datos de ejemplo** (fotos y capturas son marcadores de posición, dos proyectos y dos blogs inventados). Esos no se cargan en la base.
5. **Sin diseño móvil.** Deduzco 375 px del mockup (menú con botón, secciones en una columna, el hero apila foto y texto, `clamp()` en los títulos).
6. **El mockup no tiene animaciones** (tú pides apariciones al hacer scroll).

## 4. API y modelo de datos (Fase 2)

Todo **aditivo**: una versión nueva de la API convive con la web vieja, así `main` sigue desplegable.

### SiteContent (registro único)

- Una tabla `site_content` con una sola fila (id fijo; la API no crea ni borra, solo lee y actualiza).
- Columnas de texto para hero, contacto, footer y SEO. Para las **cifras** y las **secciones** propongo `jsonb` validado con Zod (máximo 4 cifras; las cinco secciones con `visible`, `navLabel`, `kicker`, `title`, `subtitle`): evita 25 columnas y se publica en GraphQL con tipos explícitos.
- Tema: `accent` con solo cuatro valores permitidos (cian `#2DD4F0`, verde `#3DDC97`, violeta `#8B7CF6`, ámbar `#F5B748`), con contraste verificado. El texto sobre el acento sigue siendo `--color-sobre-acento`.
- Imagen Open Graph: nueva carpeta de subida `site` (junto a `projects`, `profiles`, `blogs`).
- Lectura pública (no hay estado de publicación, es el contenido del sitio); escritura solo ADMIN.
- Los valores iniciales son los textos del mockup, cargados por una **migración** (`INSERT … ON CONFLICT DO NOTHING`): se aplica sola al desplegar y nunca pisa lo que ya edites.

### SkillGroup

- Tabla `skill_group` (`name`, `order`, `items text[]`), CRUD solo ADMIN, lectura pública, orden editable.
- Migración con los cuatro grupos del mockup y **un quinto grupo "Otras" con las `Profile.skills` actuales que no coincidan** con ningún elemento (sin distinguir mayúsculas), para no perder ninguna. Hoy esas `skills` son claves de icono (`react`, `nodejs`…).
- `Profile.skills` **no se elimina** ahora: se deja de usar en la web y el formulario, y se borra en una migración aparte, una versión después (expandir y contraer). Lo decides tú (pregunta 7).

### Project y otros

- `Project.impact` (texto, opcional, nullable). `featured` se mantiene y ahora ordena la Home.
- `Experience`: sin cambios de campos; `companyDescription` se muestra en el despliegue. Numeración y orden se calculan en la web.
- `Profile`: sin cambios; la foto ya acepta PNG y WebP (la API no recomprime, la transparencia se conserva).

### Pruebas y riesgos

- E2E de permisos (sin token o sin rol no se escribe), validación y lectura pública, y el contrato `schema.graphql` regenerado con `UPDATE_SCHEMA=1`.
- **Las migraciones con datos se prueban solo con base vacía en los e2e actuales.** Propongo un paso extra en el CI: aplicar la migración de habilidades sobre una base con un perfil con `skills` reales y comprobar el resultado (solo en CI; no hay Postgres en tu PC).

## 5. Frontend: sistema, Home y páginas (Fases 1 y 3)

- **Tokens** en `:root` como los de `CLAUDE.md`; las variables antiguas de SCSS pasan a apuntar a los tokens nuevos en la Fase 3, cuando se rehacen las páginas, para que el sitio no quede a medias entre fases (ver §9).
- **Fuentes** con `@fontsource` (Space Grotesk, Inter, JetBrains Mono, solo el subconjunto latino y los pesos pedidos). Se quitan Google Fonts de `index.html` y sus dos dominios de la CSP de nginx (en la Fase 3; ver §9).
- **Componentes base:** `Button`, `Chip`, `Card`, `SectionHeader` (kicker, título y subtítulo), `Field` (etiqueta, ayuda y error asociados), `Modal` con `<dialog>` nativo (foco atrapado y Escape ya vienen del navegador, sin dependencias), `Cargando`, `Vacío` y `Error`, `Toast`.
- **Home:** header fijo, hero con malla SVG decorativa y tarjeta de terminal, cifras, experiencia tipo traceroute (botones con `aria-expanded`, el actual abierto), proyectos con selector (`aria-pressed`), habilidades, blog, contacto con "Copiar correo" (`aria-live`) y pie. Se retira la columna flotante de redes y el `useOnView` que repetía las consultas.
- **La imagen del hero** con `fetchpriority="high"` y el resto diferidas.
- **Acento del tema:** se aplica al cargar sobrescribiendo `--color-acento`. Se guarda el último valor en una preferencia de la interfaz (no es un token de sesión) para evitar el parpadeo en las visitas siguientes; la primera visita muestra el cian un instante.
- **SEO:** título, descripción y Open Graph se actualizan desde `SiteContent` con un gestor de `<head>`. **Limitación:** WhatsApp, LinkedIn y otros no ejecutan JavaScript; la vista previa de un enlace compartido mostrará los valores fijos de `index.html`, no los del panel (pregunta 15).
- **Resto de páginas** (`/proyectos`, `/blogs`, artículo, `/proyectos/:slug` básico, login y 404 nueva) con los mismos componentes. El detalle de proyecto muestra los campos actuales más `impact`.
- **Pruebas:** hoy no hay pruebas de componentes. Propongo añadir `jsdom` y Testing Library (dependencias de desarrollo) para el acordeón de experiencia, el selector, el botón de copiar, el menú y el modal (pregunta 6).

## 6. Panel (Fase 4)

- Componentes propios con los tokens, no shadcn/ui: shadcn exige Tailwind y Radix, y este proyecto es SCSS (pregunta 5).
- Barra lateral en superficie con el acento solo en el ítem activo; inicio con conteos (proyectos, blogs, borradores, experiencias).
- **Sitio:** pestañas Hero, Cifras, Secciones, Contacto, SEO y Tema, con enlace "ver en la web".
- **Habilidades:** grupos ordenables y etiquetas.
- Formularios: etiquetas asociadas, ayudas y errores por campo, slug generado del título (editable), skills con etiquetas y sugerencias, vista previa de imágenes, **responsabilidades como lista de entradas** (se acaba el problema de las comas), aviso de cambios sin guardar y avisos de éxito o error.
- Listas como filas con estado visible (publicado, borrador, destacado) y botones reales; modales con `<dialog>`.
- Se corrige de paso el borrado que no refresca las listas (tres claves de caché).

## 7. Fases

| Fase | Contenido | Toca | Esfuerzo | Verificación |
|---|---|---|---|---|
| **1. Sistema** | Tokens, fuentes alojadas y componentes base con sus pruebas (Google Fonts y su CSP se retiran en la Fase 3, ver §9) | Solo web | M | typecheck, lint, pruebas y build; tú revisas el aspecto en `pnpm dev` (con datos mock) |
| **2. API** | `SiteContent`, `SkillGroup`, `impact`, migraciones con datos, Zod, GraphQL, e2e | API, shared | L | typecheck, lint, unitarias y build; e2e y prueba de la migración con datos **solo en CI** |
| **3. Home y públicas** | Home según el mockup y conectada a la API, páginas públicas, 404, SEO, mock del frontend | Web | L | igual que Fase 1, más el contrato; tú revisas Home y móvil |
| **4. Panel** | Rediseño, Sitio, Habilidades, formularios | Web | L | igual |
| **5. Pulido** | Accesibilidad (h1, landmarks, alt, foco, teclado, reduced-motion), 375 px, rendimiento, documentación | Web, docs | M | igual, más repaso a mano |

**Orden de despliegue:** la Fase 2 va antes que la 3 (la Home nueva necesita la API nueva); entre ambas el sitio sigue funcionando porque la API es aditiva. Una fase, un PR, y espero tu merge antes de empezar la siguiente.

**Lo que no puedo comprobar desde tu PC:** nada se verá en un navegador con datos reales hasta que lo hagas tú; los e2e y las migraciones corren solo en CI; el rendimiento (Lighthouse) y la accesibilidad con lector de pantalla requieren una prueba manual tuya.

## 8. Decisiones

**Resueltas por el dueño**

| # | Tema | Decisión |
|---|---|---|
| 1 | Ramas | Una rama por fase (`feat/rediseno-1-sistema` … `5-pulido`), **creadas desde `develop`** con `--no-track`. **Nunca `main`**; el merge lo hace el dueño |
| 2 | Mockup | Se mueve a `docs/mockup/` y se sube al repo |
| 3 | Marca | Todo según el mockup, **salvo la marca, que no se pierde**: `LOGO.svg` en el header y `marca.png` en el pie (solo existe en PNG; se usa tal cual) |
| 4 | Borde de controles | Se aprueba el cambio sobre el mockup: `--color-borde-control: #5B6B84` para campos, botón secundario, selector y punto de salto inactivo. `#36465F` queda para lo decorativo |
| 5 | Panel | Componentes propios con `<dialog>`; solo se pasa a Tailwind si resulta necesario (se decidiría en la Fase 4, con tu OK) |
| 6 | Dependencias | Aprobadas: `@fontsource` (3 fuentes), gestor de `<head>`, `jsdom` y Testing Library |
| 7 | Habilidades | Grupos del mockup + grupo "Otras" con lo existente; `Profile.skills` queda hasta una migración posterior |
| 8 | Regla de datos | Textos iniciales del sitio por migración (no por el seed); nunca proyectos ni blogs de ejemplo |

**Valores por defecto para la Fase 3** (de "el resto estoy de acuerdo"; se vuelven a confirmar en el plan de esa fase)

| # | Tema | Valor |
|---|---|---|
| 9 | Tarjeta de terminal | Líneas del `area` de la primera, una intermedia y la actual; comando editable |
| 10 | Navegación | Anclas en la Home (`/#seccion` desde otras páginas) y "Ver todos los proyectos →" |
| 11 | Otras redes (Facebook, Instagram, portfolio) | Como el mockup: no se muestran (los campos siguen en el perfil) |
| 12 | Entradas del blog en la Home | 2, como el mockup |
| 13 | `impact` | Línea en mono con flecha bajo la descripción de la tarjeta |
| 14 | Animación al hacer scroll | Aparición suave y mínima, apagada con movimiento reducido |
| 15 | SEO al compartir | Metadatos desde el panel en la app, valores fijos en `index.html` (opción A) |
| 16 | Nombre del hero | `Profile.fullName` tal como esté en la base |

## 9. Fase 1 en detalle (para tu OK)

**Propuesta: Fase 1 aditiva.** Añade tokens, fuentes y componentes **sin cambiar cómo se ve el sitio actual**, y retira Google Fonts y su CSP en la Fase 3, cuando ya nada use Poppins. Es una desviación de lo que pediste (CSP en la Fase 1) y la explico: si el sitio actual adopta ya las fuentes y colores nuevos, quedaría una mezcla (páginas viejas con paleta nueva) en producción durante varias fases. La alternativa es hacerlo ya, repuntando las variables antiguas de SCSS a los tokens (es seguro: la única función de color de Sass está comentada), a costa de ese aspecto intermedio.

**Qué trae**

1. **Tokens** en `src/styles/base/_tokens.scss` (variables CSS en `:root`): los colores de `CLAUDE.md` más `--color-borde-control`, la escala tipográfica, los radios (`--radio-xs` 6 · `sm` 8 · `md` 10 · `lg` 12 · `xl` 16 · `2xl` 20 · `3xl` 24 · `4xl` 28 · `pill` 999), el espaciado de 4 y 8, el contenedor (1200 px con 32 px) y las duraciones de transición.
2. **Fuentes** con `@fontsource`: Space Grotesk 500/600/700, Inter 400/500/600 y JetBrains Mono 400/500, solo el subconjunto latino y cargadas con `font-display: swap`. Nada de Google Fonts en el código nuevo.
3. **Componentes base** en `src/components/ui/` (cada uno con su SCSS y su prueba):
   - `Button` (principal, secundario, fantasma; como botón o como enlace; estado de carga), `Chip`, `Pill` (estado), `Card`, `SectionHeader` (kicker, título, subtítulo), `Section` (contenedor y separación),
   - `Field` (etiqueta, ayuda y error asociados) con `Input`, `Textarea` y `Select`,
   - `Modal` con `<dialog>`, `StatusBlock` (cargando, vacío, error con "Reintentar") y `Toast` con región `aria-live`.
4. **Galería de componentes solo en desarrollo** (`/__sistema`, no existe en el build de producción) para que veas cada componente en `pnpm dev` y revises el aspecto antes de la Fase 3.
5. **Pruebas:** `jsdom` y Testing Library para los componentes; una prueba de **contraste** que lee `_tokens.scss` y falla si un par texto/fondo declarado baja de 4,5:1 (3:1 para bordes de controles).
6. **Estilos globales de foco:** `:focus-visible` con 2 px en el acento y offset de 3 px, y `prefers-reduced-motion`, aplicados a lo nuevo (los componentes viejos se tocan en las fases siguientes).

**Qué no toca:** ninguna página existente, la API ni el panel. El sitio en producción se ve igual.

**Verificación:** `typecheck`, `lint`, pruebas y `build` del web; tú revisas la galería. **Límites:** `jsdom` no implementa el foco atrapado ni el Escape de `<dialog>` (son del navegador), así que las pruebas comprueban el estado y los atributos ARIA, no el foco real. Y las fuentes alojadas suman unos 150–200 KB de WOFF2, que solo se descargan cuando la página las usa.

**Rama:** `feat/rediseno-1-sistema`, desde `main` **después** de que se fusione el PR de la documentación (la Fase 0), para que `CLAUDE.md` ya lleve las reglas.

## 10. Riesgos

- **Alcance grande** (cinco PRs, cada merge a `main` va a producción). Por eso cada fase es compatible hacia atrás y se queda lista para desplegar.
- **La migración con datos reales** es lo más delicado: se prueba en CI con un perfil de ejemplo, pero no con tus datos reales.
- **Los e2e y los Dockerfile** siguen sin haberse visto fallar o pasar en una máquina distinta a CI hasta que corran.
- **El diseño sale de leer un mockup**, no de verlo renderizado por mí: la fidelidad visual la valida tu ojo, fase a fase.

## 11. Fase 2 implementada (API)

Rama `feat/rediseno-2-api`, desde `develop`. Todo aditivo.

- **Shared:** `site.ts` (`updateSiteContentSchema`, `createSkillGroupSchema`, `updateSkillGroupSchema`, `ACCENTS`), `Project.impact` (máx. 200) y carpeta de subida `site`.
- **Prisma y migraciones:** `…_rediseno_estructura` (tablas, `impact` y `CHECK (id = 1)`), `…_rediseno_datos_sitio` (textos del mockup, `ON CONFLICT DO NOTHING`) y `…_rediseno_datos_habilidades` (4 grupos + «Otras», solo si no hay grupos; compara sin mayúsculas ni signos).
- **GraphQL:** `siteContent` (público) y `updateSiteContent` (ADMIN); `skillGroups` (público) y `createSkillGroup`/`updateSkillGroup`/`deleteSkillGroup` (ADMIN); `impact` en `Project`. No hay crear ni borrar `SiteContent`.
- **Desviación del plan:** cada sección lleva además `titleHighlight` (el mockup resalta «Hablemos.» en el título de contacto). El texto de contacto vive en `sections.contact` (kicker = nota, title = titular, subtitle = texto), sin columnas aparte.
- **Convención de los textos iniciales:** los prefijos de terminal (`$ `, `// `) van guardados en el texto; los puntos `●` los pinta la web.
- **Textos que no estaban en el mockup:** `seoTitle`, `seoDescription` y los subtítulos vacíos de proyectos, habilidades y blog; hay que revisarlos desde el panel.
- **Pruebas:** unitarias y e2e (permisos, validación, registro único, `impact`); `scripts/probar-migracion-habilidades.sh` en el job `e2e` del CI (base con perfiles reales, idempotencia y base sin perfiles). Nada de esto corre en el PC del dueño.

## 12. Fases 3 a 5 implementadas (web)

Rama `feat/rediseno-3-5-web`, desde `develop`.

- **Datos:** entidades, repositorios (GraphQL y mock), casos de uso y hooks de `SiteContent` y `SkillGroup`. `["site"]` se mantiene fresco 5 minutos; las mutaciones refrescan su clave.
- **Sistema visual:** tokens en `_tokens.scss`, fuentes locales (sin Google Fonts ni su CSP), componentes `ui/` (Button, Chip, Pill, Card, Section, Field/Input/Textarea/Select/Check, Modal con `<dialog>`, StatusBlock, Toast).
- **Público:** Home «Del cable al código», proyectos, blog, artículo, detalle, login y 404 con el sistema; enlace «Saltar al contenido», un `h1` por página, `fetchpriority` en la foto de la portada y el resto de imágenes diferidas.
- **Acento y SEO:** `SiteTheme` aplica el acento y la cabecera desde `SiteContent`; el último acento se recuerda en el navegador.
- **Panel:** barra lateral, inicio con conteos, listas como filas con estado visible, `FormDialog` (cambios sin guardar, eliminar con confirmación), campos con etiqueta, ayuda y error, tecnologías como etiquetas, responsabilidades como lista, vista previa de imágenes, slug autogenerado y avisos. Páginas nuevas `Sitio` y `Habilidades`. `Profile.skills` sale del formulario.
- **Desviaciones:** sin Tailwind (los estilos usan los tokens). El orden de habilidades se cambia con ↑ ↓, no arrastrando.
- **Limpieza:** borrados Navbar, Footer, Cards, FloatingSocialLinks, Skills, `useOnView`, `ProfileStore` y `pages/Experiences`.
- **Pruebas:** tokens/acento, `home.ts`, `slug.ts`, documentos GraphQL de `site`, Home y páginas públicas, y regresión del borrado.
- **Sin verificar:** el aspecto en pantalla, los 375 px y el teclado del panel; ver [`funcionamiento.md`](funcionamiento.md) §8.

