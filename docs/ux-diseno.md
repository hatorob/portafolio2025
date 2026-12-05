# Diseño UI/UX: diagnóstico y propuesta de mejora


Qué tiene hoy la interfaz, qué falla y cómo mejorarla, en orden de prioridad. Es una **propuesta**: nada de lo que está bajo "Propuesta" está implementado. Para qué hace cada página y qué es administrable, ver [`funcionamiento.md`](funcionamiento.md).

> **Método y límites.** El diagnóstico sale de leer el código (componentes, SCSS, HTML) y de calcular los contrastes de color. **No se ha visto la web renderizada** ni se ha probado con lectores de pantalla, teclado o móviles reales, así que lo visual (espaciados, jerarquía, cómo se siente) hay que confirmarlo mirando la página. Los contrastes son cálculos WCAG, no mediciones de pantalla.

## 1. Cómo es hoy

**Identidad:** tema oscuro único (fondo negro, texto blanco), acento cian neón `#00c3ef`, verde `#00ffb2` y un violeta `#4834d4`; efecto de brillo (*glow*) animado en tarjetas y en la foto; títulos en Poppins cursiva y centrados, cuerpo en Inter. Iconos de `react-icons`. No hay librería de componentes: todo es SCSS propio.

**Estructura:** una Home larga con seis bloques (presentación, habilidades, experiencia, proyectos profesionales, proyectos académicos, blogs), listados de proyectos y blogs con filtros, detalle de blog, login y un panel con cuatro pantallas de gestión. Barra de navegación superior, columna flotante de redes sociales y pie de página.

**Tokens existentes** (`src/styles/base/_variables.scss`): 9 colores, 2 tipografías, 3 puntos de corte (480, 768 y 1024 px), un espaciado (`5rem`) y un radio (`8px`). Casi no se usan: los componentes repiten valores sueltos (radios de 12px, 1rem, 2rem y 3rem; colores `#0F172A`, `#2563eb`, `#2a2a2a`…).

## 2. Diagnóstico

### 2.1 Contenido y estructura

| # | Hallazgo | Impacto |
|---|---|---|
| C1 | **La Home no tiene `h1`**: el saludo es un `<p>` y las secciones son `h3`. | Alto (SEO y lectores de pantalla) |
| C2 | **No hay llamada a la acción ni contacto.** `email`, `bio` y `location` del perfil se guardan pero no se muestran en ningún sitio; no hay "Contáctame". | Alto: es un portafolio |
| C3 | **`/proyectos/:slug` está vacío** y las tarjetas de proyecto no enlazan a él (la imagen lleva al *demo*). No hay forma de contar un proyecto. | Alto |
| C4 | Los proyectos **destacados** (`featured`) no se usan: la Home toma los 5 de menor prioridad. | Medio |
| C5 | Filtros de tecnología fijos ("react", "angular"); si un proyecto usa otra, no se puede filtrar. | Medio |
| C6 | Sin página 404 ni `errorElement`: una URL mala muestra el error por defecto de react-router. | Medio |
| C7 | El panel `/admin` abre en una página vacía ("HomeAdmin"). | Medio |
| C8 | Los textos de presentación y títulos de sección no se pueden cambiar sin tocar el código. | Medio (ver §6.3) |
| C9 | Una sola vista de idioma (español) sin opción; "más de 4 años de experiencia" está fijo y se desactualiza. | Bajo |

### 2.2 Visual

| # | Hallazgo | Impacto |
|---|---|---|
| V1 | **Contrastes insuficientes** (ver tabla abajo): el violeta `#4834d4` como texto sobre negro (2,72:1) y el gris `#333` (1,66:1) no se pueden leer; blanco sobre cian `#00c3ef` (2,09:1) tampoco. | Alto |
| V2 | Sistema de diseño a medias: valores sueltos en vez de tokens, radios y sombras distintos por componente, estilos en línea en Projects, Blogs y los modales del panel. | Medio (mantenimiento y coherencia) |
| V3 | Todos los títulos van en cursiva y centrados, incluso en texto largo (blog). Cuesta leer. | Medio |
| V4 | Solo tema oscuro; sin `prefers-color-scheme`. | Bajo |
| V5 | Animaciones constantes (brillo, rebote, cambio de color) y **sin `prefers-reduced-motion`**. | Medio (accesibilidad) |
| V6 | El panel de administración reutiliza poco del estilo público y usa colores sueltos (`#fff`, `#000`) en los modales. | Bajo |

Contrastes de la paleta actual (texto normal pide 4,5:1; texto grande y componentes de interfaz, 3:1):

| Combinación | Contraste | Resultado |
|---|---|---|
| blanco sobre negro | 21,00 | Cumple |
| cian `#00c3ef` sobre negro | 10,05 | Cumple |
| verde `#00ffb2` sobre negro | 15,95 | Cumple |
| gris `#ecf0f1` sobre negro | 18,30 | Cumple |
| rojo `#e74c3c` sobre negro | 5,50 | Cumple |
| blanco sobre violeta `#4834d4` | 7,73 | Cumple |
| blanco sobre botón login `#2563eb` | 5,17 | Cumple |
| **violeta `#4834d4` sobre negro** | **2,72** | **No cumple** |
| **violeta `#4834d4` sobre el pie `#0F172A`** | **2,31** | **No cumple** |
| **gris oscuro `#333` sobre negro** | **1,66** | **No cumple** |
| **blanco sobre cian `#00c3ef`** | **2,09** | **No cumple** (usar texto negro: 10,05) |

### 2.3 Accesibilidad (WCAG 2.2 AA)

| # | Hallazgo | Dónde |
|---|---|---|
| A1 | `lang="en"` en un sitio en español. | `index.html` |
| A2 | Sin `header`, `nav`, `main` ni `section`: todo son `div`. | `Navbar.tsx`, `PublicLayout.tsx`, Home |
| A3 | **El menú móvil es un SVG con `onClick`**: sin botón, sin `aria-expanded`, sin teclado. | `Navbar.tsx` |
| A4 | El logo (único enlace a Inicio) tiene `alt=""`: el enlace no tiene nombre. | `Navbar.tsx` |
| A5 | Textos alternativos genéricos ("imagen portada proyecto", "imagen blog"); la portada del blog es una imagen de fondo sin alternativa. | Tarjetas, `Blog.tsx` |
| A6 | Iconos de habilidades con solo `title`: no se anuncian ni se ven en táctil. | `Skills.tsx` |
| A7 | **Login sin `label`** (solo `placeholder`); en el panel los `label` no están asociados a sus campos. | `Login.tsx`, `*FormModal.tsx` |
| A8 | **Modales sin `role="dialog"`**, sin atrapar el foco y sin cerrar con Escape. | `*FormModal.tsx` |
| A9 | Tarjetas del panel que son `div` con `onClick`: no se alcanzan con teclado. | `ProjectAdmin.tsx`, `BlogsAdmin.tsx`, `ExperiencesAdmin.tsx` |
| A10 | Sin estilos de foco propios (`:focus-visible`) y el enlace de la imagen de proyecto no tiene texto. | SCSS global, `CardProject.tsx` |
| A11 | El error de login se muestra con `alert()`. | `Login.tsx` |
| A12 | `id="technology"` repetido en dos campos. | `Projects.tsx` |

Lo que ya está bien: `FormError` usa `role="alert"`, hay títulos `h1` en Proyectos, Blogs y el artículo, y los *checkbox* van dentro de su `label`.

### 2.4 Estados de carga, vacío y error

| Página | Carga | Vacío | Error |
|---|---|---|---|
| Home | Esqueletos por sección | Sección en blanco, sin mensaje | **No se muestra**: se ve vacío |
| Proyectos y Blogs | Esqueletos | Mensaje | **No se muestra** |
| Detalle de blog | Texto "Cargando..." | "No se encontró el blog" | Texto plano, sin diseño |
| Panel | "Cargando ..." en texto | — | Texto plano |

### 2.5 Rendimiento y SEO

- Las fuentes vienen de Google Fonts (dos familias con muchos pesos): petición externa que retrasa el primer dibujo del texto y hace falta permitirla en la política de seguridad.
- Solo hay `<title>` ("AlejandroToroDev"); falta `meta description`, Open Graph (cómo se ve al compartir el enlace) y `theme-color`.
- La foto del héroe se carga de forma diferida (`loading="lazy"`) aunque es lo primero que se ve; las tarjetas usan `alt` genéricos.
- Cada vez que una sección entra en pantalla la Home vuelve a pedir sus datos (`useOnView`), lo que genera tráfico extra sin necesidad.
- Es una SPA sin renderizado en servidor: los buscadores y los enlaces compartidos ven una página vacía hasta que carga el JavaScript.

## 3. Propuesta

### 3.1 Principios

1. **El contenido manda:** quien llega (reclutador, cliente) debe saber en 5 segundos quién eres, qué haces y cómo contactarte.
2. **Una sola jerarquía clara:** un `h1` por página, títulos a la izquierda en texto largo, color solo con significado.
3. **Todo alcanzable con teclado y legible:** contraste AA como mínimo, foco visible, movimiento reducido respetado.
4. **Tokens, no valores sueltos:** si un color, radio o espaciado se repite, es una variable.
5. **El visitante nunca ve una página rota:** cada carga, vacío y error tiene un estado diseñado.

### 3.2 Sistema visual propuesto

Se conserva la identidad (oscuro, cian, tipografías) y se ordena. Colores con el contraste calculado:

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--fondo` | `#05070a` | Fondo de la página | — |
| `--superficie` | `#0f172a` | Tarjetas, pie | texto principal 16,30 |
| `--superficie-2` | `#162033` | Tarjeta elevada, modales | apagado 6,36 |
| `--texto` | `#f1f5f9` | Texto principal | 18,41 sobre fondo |
| `--texto-apagado` | `#94a3b8` | Fechas, ayudas | 7,87 sobre fondo, 6,96 sobre superficie |
| `--acento` | `#00c3ef` | Enlaces, botón principal, foco | 8,55 sobre superficie |
| `--sobre-acento` | `#05070a` | Texto dentro de un botón cian | 9,65 |
| `--acento-2` | `#00ffb2` | Estados positivos, detalles | 15,32 |
| `--violeta` | `#8b7cf6` | Acento secundario como texto (el `#4834d4` solo de relleno) | 6,06 sobre fondo |
| `--error` | `#ff7a6e` | Errores | 7,02 sobre superficie |
| `--borde` | `#334155` | Separadores decorativos | 1,95 (solo decorativo) |
| `--borde-campo` | `#64748b` | Bordes de campos y botones | ≈4,2 (cumple 3:1) |

Los valores salen de la paleta actual con ajustes para cumplir contraste; son un punto de partida y se afinan viendo el diseño.

- **Tipografía:** conservar Poppins (títulos) e Inter (texto). Escala: 14 / 16 / 18 / 24 / 32 / 48 px, texto de lectura a 18 px con 65 caracteres de ancho máximo en blogs. Títulos **sin cursiva** y alineados a la izquierda salvo el héroe.
- **Espaciado:** múltiplos de 4 y 8 px (4, 8, 12, 16, 24, 32, 48, 64, 96).
- **Radios y elevación:** tres radios (6, 12, 20 px) y dos sombras; el *glow* queda solo en el elemento principal de cada página (la foto y el botón principal), no en todas las tarjetas.
- **Movimiento:** transiciones de 150 a 250 ms; todo lo que se mueve en bucle se apaga con `prefers-reduced-motion`.
- **Modo claro:** opcional y posterior; con tokens es un cambio de valores, no de componentes.

### 3.3 Cambios por página

**Home** — orden propuesto:
1. **Héroe:** `h1` con el nombre (de la base), rol, una frase corta, dos botones ("Ver proyectos", "Descargar CV") y foto. Los enlaces sociales dentro del héroe en vez de la columna flotante (revisar si en móvil la columna tapa contenido: no se ha visto).
2. **Proyectos destacados** (usar `featured`; hoy sin uso) con enlace al detalle. Los profesionales y los académicos pasan a una pestaña o a su propio listado.
3. **Experiencia** como línea de tiempo (empresa, rol, fechas, 2 a 3 responsabilidades; "ver más" para el resto).
4. **Habilidades** agrupadas (Frontend, Backend, Datos, Herramientas) con **nombre visible** junto al icono.
5. **Blogs recientes** (3).
6. **Contacto:** correo, ubicación y redes (datos que ya están en el perfil), y la `bio` como texto breve "Sobre mí".

**Proyectos (`/proyectos`)**: rejilla de tarjetas (1, 2 y 3 columnas), tarjeta entera enlazada al detalle, etiquetas de tecnología, botones secundarios "Demo" y "Código". Filtros por **etiquetas generadas de los datos** (las tecnologías que existan en los proyectos publicados), búsqueda con espera de 300 ms, "cargar más" (la API ya pagina), y contador de resultados.

**Detalle de proyecto (`/proyectos/:slug`)**: portada, título, descripción, tecnologías, botones Demo y Código, "volver" y proyecto siguiente/anterior. Con los campos actuales queda corto: para contar el proyecto (problema, solución, aprendizajes, capturas) haría falta un campo de contenido largo y galería en el modelo (cambio de API y panel).

**Blogs**: tarjetas con fecha y tiempo de lectura; en el artículo, columna de lectura de 65 caracteres, títulos a la izquierda, portada con `alt`. Si el contenido va a tener formato (títulos, código, listas), pasar de texto plano a **Markdown** (renderizado seguro en el cliente).

**Login**: etiquetas visibles, mensaje de error en el formulario (no `alert`), botón con estado "Ingresando…", `autocomplete` correcto.

**404 y errores:** página 404 con enlace a Inicio; en cada sección pública un estado de error con botón "Reintentar".

**Panel:** una pantalla de inicio con conteos (proyectos, blogs, borradores) y accesos; **tablas o filas con estado visible** (borrador/publicado), buscador y orden; formularios con etiquetas asociadas, validación al pie del campo, aviso al salir con cambios sin guardar; modales accesibles; avisos de confirmación (*toast*) en vez de cierre silencioso; vista previa antes de publicar; campo de skills con **chips y sugerencias** (hoy se escribe a mano con comas).

### 3.4 Componentes a crear o reemplazar

| Componente | Cambio |
|---|---|
| Navbar | Elementos `header` y `nav`; botón de menú real con `aria-expanded`; enlace activo marcado; logo con `alt` |
| Botón, Enlace-botón | Variantes primario, secundario y fantasma; foco visible; estado de carga |
| Tarjeta | Una sola base (proyecto, blog, experiencia); toda ella enlazada; `alt` con el título |
| Etiqueta (*chip*) | Para tecnologías y filtros; texto visible |
| Skills | Icono + nombre; cuando no hay icono para la clave, muestra la etiqueta de texto (hoy no pinta nada) |
| Modal | `role="dialog"`, `aria-modal`, foco atrapado, Escape cierra |
| Campo de formulario | `label` + ayuda + error asociados (`htmlFor`, `aria-describedby`) |
| Estados | `Cargando`, `Vacío` y `Error` reutilizables, con "Reintentar" |
| Toast | Para éxito y error en el panel |

## 4. Plan de trabajo por prioridad

Esfuerzo orientativo para una persona: **S** = horas, **M** = 1 a 2 días, **L** = varios días. La columna "Toca" indica si hace falta cambiar la API o el modelo de datos.

### Fase A — Arreglos rápidos (S)

| # | Tarea | Toca |
|---|---|---|
| 1 | `lang="es"`, `meta description`, Open Graph y `theme-color` en `index.html` | Solo web |
| 2 | Corregir las tres claves de invalidación de borrado (listas del panel desactualizadas, ver `funcionamiento.md` §7) | Solo web |
| 3 | `h1` en la Home, `header`/`nav`/`main`/`section` | Solo web |
| 4 | `label` en el login, ids únicos en filtros, `alt` útiles, `alt` al logo | Solo web |
| 5 | Botón real para el menú móvil, `:focus-visible`, `prefers-reduced-motion` | Solo web |
| 6 | Colores que no cumplen contraste (ver §2.2) y quitar `alert()` del login | Solo web |
| 7 | Página 404 y estados de error en Home, Proyectos y Blogs | Solo web |

### Fase B — Sistema y componentes (M)

| # | Tarea | Toca |
|---|---|---|
| 8 | Tokens en `_variables.scss` (§3.2) y sustituir los valores sueltos y estilos en línea | Solo web |
| 9 | Componentes base: botón, tarjeta, chip, campo, modal accesible, estados | Solo web |
| 10 | Mostrar correo, ubicación y bio (sección de contacto y "Sobre mí") | Solo web |
| 11 | Usar `featured` en la Home; enlazar tarjetas al detalle | Solo web |
| 12 | Filtros generados de los datos, búsqueda con espera y "cargar más" | Solo web |

### Fase C — Páginas nuevas y panel (M a L)

| # | Tarea | Toca |
|---|---|---|
| 13 | Rediseño de la Home (§3.3) | Solo web |
| 14 | Detalle de proyecto básico con los campos actuales | Solo web |
| 15 | Inicio del panel con conteos, filas con estado, avisos y confirmaciones | Solo web (los conteos se pueden sacar de las listas) |
| 16 | Chips de skills en los formularios | Solo web |

### Fase D — Requiere decisión del dueño y cambios de API (L)

| # | Tarea | Toca |
|---|---|---|
| 17 | **Textos del sitio administrables** (frase del héroe, títulos de sección, años de experiencia): entidad nueva de "contenido del sitio" con su pantalla en el panel | API + modelo + panel |
| 18 | **Iconos de habilidades administrables** (hoy son 18 fijos) o iconos por nombre | Web, posiblemente API |
| 19 | Detalle de proyecto completo (contenido largo, galería, aprendizajes) | API + modelo + panel |
| 20 | Blogs en Markdown con vista previa en el panel | Web, y la API sin cambios (el texto sigue siendo texto) |
| 21 | Idioma español e inglés | API + modelo + web |
| 22 | Renderizado previo o en servidor para SEO y enlaces compartidos | Web, infraestructura |
| 23 | Modo claro | Solo web (con tokens) |

## 5. Preguntas abiertas

Respuestas del dueño que cambian el diseño:

1. **¿Para quién es?** (reclutadores, clientes, ambos): decide el orden de la Home y el tono.
2. **¿Español solo o también inglés?** Afecta al modelo de datos.
3. **¿Qué quieres que cambie sin tocar código?** (frase del héroe, iconos, secciones): define la Fase D.
4. **¿Mantener el aspecto neón/*glow*** o ir a algo más sobrio? La propuesta lo conserva reducido.
5. **¿Los proyectos académicos y los profesionales son dos listados o uno con filtro?**
6. **¿Se quiere modo claro?**
7. **¿Hace falta formulario de contacto** (necesita un servicio de envío de correo; hoy no hay ninguno) o basta mostrar el correo?

## 6. Qué no se ha hecho

- No se ha visto la web en pantalla, ni en móvil, ni con teclado o lector de pantalla; las propuestas visuales son un punto de partida, no un diseño final.
- No hay maquetas: es un documento de dirección, no *wireframes*. El siguiente paso útil es dibujar la Home (héroe, proyectos, contacto) y decidir sobre ella.
- No se midió el rendimiento real (Lighthouse, tiempos de carga).
- Las pruebas automáticas no cubren componentes: cualquier cambio de interfaz se verifica a mano hasta que se añadan.
