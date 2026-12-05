# syntax=docker/dockerfile:1
# Contexto de build: la raíz del monorepo (docker build -f apps/web/Dockerfile .).

FROM node:24-alpine AS base
# Misma versión que el campo packageManager del package.json raíz.
RUN npm install -g pnpm@12.14.0 \
 && pnpm config set store-dir /pnpm/store --global
WORKDIR /repo

# Solo los manifiestos: esta capa se reutiliza mientras no cambien las dependencias.
# web no depende de @portafolio/shared (el contrato con la API se valida con tests), así que no se copia.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter "web..."

# Sin VITE_DATA_SOURCE: un build de producción usa la API real por defecto.
FROM deps AS build
COPY apps/web apps/web
RUN pnpm --filter web build

# Producción: archivos estáticos servidos por nginx, que además reenvía /api a la API.
FROM nginx:1.29-alpine AS prod
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY apps/web/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
