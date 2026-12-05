# syntax=docker/dockerfile:1
# Contexto de build: la raíz del monorepo (docker build -f apps/api/Dockerfile .).

FROM node:24-alpine AS base
# Prisma imprime un aviso de versión nueva en cada comando; en contenedores es solo ruido.
ENV PRISMA_HIDE_UPDATE_MESSAGE=1
# Misma versión que el campo packageManager del package.json raíz.
RUN npm install -g pnpm@12.14.0 \
 && pnpm config set store-dir /pnpm/store --global
WORKDIR /repo

# Solo los manifiestos: esta capa se reutiliza mientras no cambien las dependencias.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter "@portafolio/api..."

FROM deps AS build
COPY packages/shared packages/shared
COPY apps/api apps/api
# shared primero (la API lo importa compilado) y el cliente de Prisma antes de compilar la API.
RUN pnpm --filter @portafolio/shared build \
 && pnpm --filter @portafolio/api db:generate \
 && pnpm --filter @portafolio/api build
# Solo dependencias de producción: la carpeta /out es lo único que pasa a la imagen final.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm --filter @portafolio/api deploy --prod --legacy /out

# Producción: dist, dependencias de producción y lo que necesita `prisma migrate deploy`.
FROM node:24-alpine AS prod
ENV PRISMA_HIDE_UPDATE_MESSAGE=1
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out/package.json ./
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/apps/api/dist ./dist
COPY --from=build --chown=node:node /repo/apps/api/prisma ./prisma
COPY --from=build --chown=node:node /repo/apps/api/prisma.config.ts ./
# Carpeta de imágenes y CV: del usuario node para que el volumen montado ahí sea escribible.
RUN mkdir -p /app/storage && chown node:node /app/storage
USER node
EXPOSE 3000
# Las migraciones van antes de arrancar: si fallan, la API no levanta.
# El seed (solo la primera vez): docker compose exec api node dist/scripts/seed.js
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node dist/main.js"]
