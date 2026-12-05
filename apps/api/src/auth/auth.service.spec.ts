import { randomUUID } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuthService, REFRESH_TTL_MS, sha256 } from './auth.service.js';
import { hashPassword } from './passwords.js';

type Token = {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedById: string | null;
};

/** Base en memoria con solo lo que usa AuthService. */
function fakePrisma(users: { id: string; email: string; role: 'ADMIN'; passwordHash: string; lastLoginAt?: Date }[]) {
  const tokens: Token[] = [];
  const prisma = {
    user: {
      findUnique: async ({ where }: any) => users.find((u) => (where.email ? u.email === where.email : u.id === where.id)) ?? null,
      update: async ({ where, data }: any) => Object.assign(users.find((u) => u.id === where.id)!, data),
    },
    refreshToken: {
      create: async ({ data }: any) => {
        const t = { id: randomUUID(), revokedAt: null, replacedById: null, ...data } as Token;
        tokens.push(t);
        return t;
      },
      findUnique: async ({ where }: any) => {
        const t = tokens.find((x) => x.tokenHash === where.tokenHash);
        return t ? { ...t, user: users.find((u) => u.id === t.userId) } : null;
      },
      updateMany: async ({ where, data }: any) => {
        const hits = tokens.filter((t) => (where.id ? t.id === where.id : t.familyId === where.familyId) && t.revokedAt === where.revokedAt);
        hits.forEach((t) => Object.assign(t, data));
        return { count: hits.length };
      },
      update: async ({ where, data }: any) => Object.assign(tokens.find((t) => t.id === where.id)!, data),
    },
    $transaction: async (fn: (tx: unknown) => unknown) => fn(prisma),
  };
  return { prisma, tokens };
}

const PASSWORD = 'una-contraseña-segura';
const SECRET = 'x'.repeat(40);
const jwt = new JwtService({ secret: SECRET, signOptions: { algorithm: 'HS256', expiresIn: '15m' }, verifyOptions: { algorithms: ['HS256'] } });
const meta = { ip: '127.0.0.1', userAgent: 'vitest' };

describe('AuthService', () => {
  let user: { id: string; email: string; role: 'ADMIN'; passwordHash: string };
  let service: AuthService;
  let tokens: Token[];
  let prisma: ReturnType<typeof fakePrisma>['prisma'];

  beforeAll(async () => {
    user = { id: randomUUID(), email: 'admin@example.com', role: 'ADMIN', passwordHash: await hashPassword(PASSWORD) };
  });
  beforeEach(() => {
    ({ prisma, tokens } = fakePrisma([{ ...user }]));
    service = new AuthService(prisma as never, jwt);
  });

  describe('login', () => {
    it('devuelve un access token firmado y guarda solo el hash del refresh token', async () => {
      const issued = await service.login({ email: user.email, password: PASSWORD }, meta);
      expect(await jwt.verifyAsync(issued.session.accessToken)).toMatchObject({ sub: user.id });
      expect(issued.session.user).toEqual({ id: user.id, email: user.email, role: 'ADMIN' });
      expect(tokens).toHaveLength(1);
      expect(tokens[0].tokenHash).toBe(sha256(issued.refreshToken));
      expect(JSON.stringify(tokens)).not.toContain(issued.refreshToken);
      expect(issued.refreshExpiresAt.getTime()).toBeGreaterThan(Date.now() + REFRESH_TTL_MS - 5000);
    });

    it('rechaza una contraseña incorrecta y un correo desconocido con el mismo mensaje', async () => {
      const wrongPassword = await service.login({ email: user.email, password: 'incorrecta' }, meta).catch((e: Error) => e);
      const unknownEmail = await service.login({ email: 'nadie@example.com', password: PASSWORD }, meta).catch((e: Error) => e);
      expect(wrongPassword).toBeInstanceOf(UnauthorizedException);
      expect(unknownEmail).toBeInstanceOf(UnauthorizedException);
      expect((wrongPassword as Error).message).toBe((unknownEmail as Error).message);
      expect(tokens).toHaveLength(0);
    });
  });

  describe('refresh', () => {
    const login = () => service.login({ email: user.email, password: PASSWORD }, meta);

    it('rota el token: el viejo queda revocado y apunta al nuevo, sin alargar la sesión', async () => {
      const first = await login();
      const second = await service.refresh(first.refreshToken, meta);
      expect(second.refreshToken).not.toBe(first.refreshToken);
      expect(second.refreshExpiresAt).toEqual(first.refreshExpiresAt);
      const [old, next] = tokens;
      expect(old.revokedAt).not.toBeNull();
      expect(old.replacedById).toBe(next.id);
      expect(next.familyId).toBe(old.familyId);
      expect(await jwt.verifyAsync(second.session.accessToken)).toMatchObject({ sub: user.id });
    });

    it('reutilizar un token ya rotado revoca toda la familia (también el token nuevo)', async () => {
      const first = await login();
      const second = await service.refresh(first.refreshToken, meta);
      await expect(service.refresh(first.refreshToken, meta)).rejects.toBeInstanceOf(UnauthorizedException);
      expect(tokens.every((t) => t.revokedAt !== null)).toBe(true);
      await expect(service.refresh(second.refreshToken, meta)).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('no revoca otras sesiones al reutilizar un token de una familia distinta', async () => {
      const a = await login();
      const b = await login();
      const familyB = tokens[1].familyId;
      await service.refresh(a.refreshToken, meta);
      await expect(service.refresh(a.refreshToken, meta)).rejects.toBeInstanceOf(UnauthorizedException);
      expect(tokens.filter((t) => t.familyId === familyB).every((t) => t.revokedAt === null)).toBe(true);
      await expect(service.refresh(b.refreshToken, meta)).resolves.toBeDefined();
    });

    it('una carrera entre dos rotaciones cuenta como reutilización', async () => {
      const first = await login();
      // La otra petición gana la rotación entre la lectura y la escritura: el updateMany condicional no encuentra nada.
      const original = prisma.refreshToken.updateMany;
      prisma.refreshToken.updateMany = async (args: any) => (args.where.id ? { count: 0 } : original(args));
      await expect(service.refresh(first.refreshToken, meta)).rejects.toBeInstanceOf(UnauthorizedException);
      prisma.refreshToken.updateMany = original;
      expect(tokens.every((t) => t.revokedAt !== null)).toBe(true);
    });

    it('rechaza un token desconocido, ausente o vencido', async () => {
      await expect(service.refresh(undefined, meta)).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(service.refresh('inventado', meta)).rejects.toBeInstanceOf(UnauthorizedException);
      const issued = await login();
      tokens[0].expiresAt = new Date(Date.now() - 1000);
      await expect(service.refresh(issued.refreshToken, meta)).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('revoca el token y después ya no sirve para renovar', async () => {
      const issued = await service.login({ email: user.email, password: PASSWORD }, meta);
      await service.logout(issued.refreshToken);
      expect(tokens[0].revokedAt).not.toBeNull();
      await expect(service.refresh(issued.refreshToken, meta)).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('no falla sin token ni con uno desconocido', async () => {
      await expect(service.logout(undefined)).resolves.toBeUndefined();
      await expect(service.logout('inventado')).resolves.toBeUndefined();
    });
  });
});
