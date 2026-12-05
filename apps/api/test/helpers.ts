import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { ensureAdmin } from '../src/scripts/ensure-admin.js';

export const ADMIN = { email: 'admin@e2e.test', password: 'una-clave-larga-de-prueba-123' };

export type TestApp = { app: NestExpressApplication; prisma: PrismaService };

/** La app completa, configurada igual que en main.ts. */
export async function createApp(): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true });
  configureApp(app);
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

/** Vacía todas las tablas y deja solo el ADMIN (como queda el servidor tras el seed). */
export async function resetDb(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "refresh_token", "user", "profile", "project", "experience", "blog" CASCADE');
  await ensureAdmin(prisma, ADMIN);
}

/**
 * Inicia sesión y devuelve el access token y la cookie del refresh token.
 * El login admite 3 intentos por minuto por IP y correo: se llama una vez por archivo, no por prueba.
 */
export async function loginAdmin(app: NestExpressApplication): Promise<{ token: string; cookie: string }> {
  const res = await request(app.getHttpServer()).post('/api/auth/login').send(ADMIN).expect(200);
  return { token: res.body.accessToken as string, cookie: cookieOf(res) };
}

/** `refresh_token=...` listo para reenviar en el header Cookie (supertest no gestiona cookies Secure sobre http). */
export function cookieOf(res: request.Response): string {
  const header = (res.headers['set-cookie'] as unknown as string[] | undefined)?.find((c) => c.startsWith('refresh_token='));
  if (!header) throw new Error('La respuesta no trae la cookie refresh_token');
  return header.split(';')[0] as string;
}

export type GqlResult = { data?: Record<string, any> | null; errors?: { message: string; path?: string[]; extensions: { code: string; http?: { status: number } } }[] };

/** Cliente GraphQL: `const gql = graphql(app, token)`; sin token va como anónimo. */
export const graphql =
  (app: NestExpressApplication, token?: string) =>
  async (query: string, variables?: Record<string, unknown>): Promise<GqlResult> => {
    const req = request(app.getHttpServer()).post('/api/graphql').send({ query, variables });
    if (token) void req.set('Authorization', `Bearer ${token}`);
    return (await req).body as GqlResult;
  };

/** La lista `data[key]`; si la consulta falló, el error de la prueba trae los errores de GraphQL en vez de un TypeError opaco. */
export function rows<T>(result: GqlResult, key: string): T[] {
  const value = result.data?.[key];
  if (!Array.isArray(value)) throw new Error(`Sin datos en "${key}": ${JSON.stringify(result.errors)}`);
  return value as T[];
}
