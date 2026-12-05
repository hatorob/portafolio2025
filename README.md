# PORTAFOLIO 2025

Actualización y renovación del portafolio 2024: de un sitio visual en Angular a un portafolio **full stack totalmente administrable** (perfil, experiencias, proyectos, blogs e imágenes), con filtros por sección.

Monorepo con pnpm:

| Carpeta | Qué es |
|---|---|
| [`apps/web`](apps/web/README.md) | Frontend: React 18, Vite, TanStack Query, Zustand y SCSS |
| [`apps/api`](apps/api/README.md) | API: NestJS, GraphQL, Prisma 7 y PostgreSQL |
| `packages/shared` | Esquemas Zod y tipos compartidos |
| [`docs/funcionamiento.md`](docs/funcionamiento.md) | Cómo funciona hoy: arquitectura, modelo de datos y qué es administrable |
| [`docs/ux-diseno.md`](docs/ux-diseno.md) | Diagnóstico UI/UX y propuesta de mejora de la web |
| [`docs/servidor.md`](docs/servidor.md) | Puesta en marcha y despliegue en el servidor |
| [`docs/plan-migracion.md`](docs/plan-migracion.md) | Plan, decisiones y estado de la migración desde AWS Amplify |

## Desarrollo

Requiere Node 24 y pnpm 12.

```bash
pnpm install
pnpm dev          # frontend con datos de ejemplo (no necesita API ni base de datos)
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Las pruebas e2e de la API necesitan PostgreSQL y corren solo en GitHub Actions. Cómo probar el frontend contra una API real: [`apps/web/README.md`](apps/web/README.md).

## Despliegue

Corre en un servidor propio con Docker, detrás de Caddy. [`docker-compose.server.yml`](docker-compose.server.yml) levanta `db` (PostgreSQL), `api` y `web` (nginx, que sirve la SPA y reenvía `/api`); solo `web` se conecta a la red de Caddy y no se publica ningún puerto.

- Las imágenes las construye GitHub Actions y las publica en GHCR al hacer merge a `main`, después de las pruebas y de una prueba de humo ([`scripts/humo-imagenes.sh`](scripts/humo-imagenes.sh)).
- Un runner de GitHub instalado en el servidor despliega solo cada merge a `main`.
- Puesta en marcha paso a paso (carpeta, `.env`, runner, Caddy, primer despliegue y seed): [`docs/servidor.md`](docs/servidor.md).

No hay registro público: el administrador es el único usuario. El estado de la migración y lo que falta por verificar está en [`docs/plan-migracion.md`](docs/plan-migracion.md).
