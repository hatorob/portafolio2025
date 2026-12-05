# web

Frontend del portafolio: React 18 + Vite + TanStack Query + Zustand + SCSS. Funciona con datos de ejemplo (`mock`) o contra la API real (`graphql`, ver [`apps/api/README.md`](../api/README.md)).

## Modos de datos

`VITE_DATA_SOURCE` elige las implementaciones en un único sitio, [`core/infraestructure/container.ts`](core/infraestructure/container.ts):

| Valor | Qué usa | Cuándo |
|---|---|---|
| `mock` | Repositorios y auth en memoria con datos de ejemplo | Por defecto en desarrollo |
| `graphql` | La API real (`/api/graphql`, `/api/auth/*`, `/api/files/*`) | Por defecto en un build de producción |

Los hooks nunca crean repositorios: piden todo al `container`.

## Comandos

Desde la raíz del repositorio:

```bash
pnpm dev                      # frontend con datos mock
pnpm --filter web test        # pruebas (Vitest, sin navegador)
pnpm --filter web build       # tsc -b && vite build
```

## Desarrollar con la API real

La API necesita PostgreSQL, que no se levanta en la PC: hay que apuntar a una API ya desplegada en el servidor.

1. Crea `apps/web/.env` con `VITE_DATA_SOURCE=graphql` y `VITE_DEV_API=https://<servidor>` (ver `.env.example`).
2. `pnpm dev`. Vite reenvía `/api` a `VITE_DEV_API`, así el navegador ve un solo origen y la cookie de sesión funciona sin CORS.

La cookie de refresh es `Secure` y `SameSite=Strict`: los navegadores la aceptan en `http://localhost`, pero no en otras direcciones `http`. Con la API detrás de HTTPS no hay problema.

## Arquitectura

- `core/domain`: entidades, filtros, interfaces de repositorio y `ApiError`. No depende de ninguna infraestructura.
- `core/application`: casos de uso.
- `core/infraestructure`: el único lugar que conoce el transporte. `graphql/` (cliente, sesión, configuración por entidad) y `repositories/` (adaptadores).
- `src/`: páginas, hooks y panel de administración.

### Sesión

- El **access token** (15 min) vive solo en memoria. El **refresh token** va en una cookie `httpOnly` que JavaScript no puede leer.
- [`SessionManager`](core/infraestructure/graphql/session.ts) concentra la sesión. La API cierra la sesión entera si un refresh token se usa dos veces, así que **nunca** hay dos renovaciones a la vez: las llamadas simultáneas comparten una promesa y, entre pestañas, un lock del navegador (Web Locks) las pone en fila. Si hay login o logout durante una renovación, su resultado se descarta.
- Una petición que recibe `UNAUTHORIZED` renueva y se reintenta una sola vez. Si ya no hay sesión, el reintento va sin token: las lecturas públicas siguen funcionando.
- Las páginas públicas **no** intentan renovar la sesión; solo el panel (`/admin`) y `/login`.
- Cuando cambia quién tiene la sesión (inicio, cierre, pérdida), `main.tsx` reinicia la caché de TanStack Query: los borradores que vio el administrador no pueden quedar visibles en la parte pública. Si la sesión se pierde con el panel abierto, `useAuthSession` redirige a `/login`.

### Contrato con la API

El contrato es [`apps/api/schema.graphql`](../api/schema.graphql), generado desde los resolvers. Cada entidad se declara en [`entities.ts`](core/infraestructure/graphql/entities.ts) (campos que se envían, campos de texto donde `""` significa vacío). Las consultas y mutaciones se generan de ahí.

- Se envían **solo** los campos del contrato (GraphQL rechaza los desconocidos, p. ej. un `id` en una edición), sin `undefined`, y `""` se convierte en `null` en los campos opcionales de texto.
- Para **borrar** un valor al editar hay que enviar `null`; `undefined` significa "no cambiar".
- `contract.test.ts` valida todos los documentos y los campos contra `schema.graphql`, sin API ni base de datos. Si la API cambia su esquema: `UPDATE_SCHEMA=1 pnpm --filter @portafolio/api test`, confirmar el archivo y ajustar `entities.ts` (el test avisa de lo que falte).

### Archivos

Los registros guardan la **clave** (`projects/<uuid>.png`), no una URL. [`HttpStorageService`](core/infraestructure/repositories/HttpStorageService.ts) sube (solo ADMIN), arma la URL pública (`/api/files/<clave>`) y borra. Un archivo que ya no existe se da por borrado.

### Errores

Todo error de la API llega como `ApiError` (`code`, `status`, `details` por campo). Además de los de la API existen `NETWORK_ERROR` (sin conexión) y `BAD_RESPONSE` (respuesta que no es de la API, p. ej. un 502 de un proxy). Los formularios del panel los muestran con `FormError`; los textos están en `src/admin/errors.ts`. Las consultas no reintentan errores 4xx.

## Pruebas

Vitest en entorno Node con un `fetch` simulado (`core/infraestructure/graphql/fake-fetch.ts`): sesión y renovación única, reintento tras token vencido, repositorios, subida y borrado de archivos, contrato con el esquema y textos de error.

## Límites conocidos

- **No hay pruebas de componentes** (falta jsdom y Testing Library): páginas y formularios se revisan por tipos, lint y a mano.
- Si falla una subida a medias (p. ej. el CV tras subir el avatar), el primer archivo queda huérfano en el servidor.
- Los filtros de tecnología de `/proyectos` y `/blogs` tienen las opciones escritas a mano (React, Angular); no salen de los datos.
- Si `navigator.locks` no existe, la renovación entre pestañas no se pone en fila (dentro de una pestaña sí).
- El panel pide el usuario con la cookie en cada recarga: sin cookie válida muestra el login, también ante un fallo de red pasajero.
