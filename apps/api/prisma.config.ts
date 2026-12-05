import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // process.env y no env(): `prisma generate` corre sin base de datos (CI, build de Docker).
  datasource: { url: process.env.DATABASE_URL },
});
