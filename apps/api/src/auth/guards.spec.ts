import { createHmac } from 'node:crypto';
import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';
import { IS_PUBLIC, OPTIONAL_AUTH, ROLES } from './decorators.js';
import { JwtAuthGuard, RolesGuard } from './guards.js';

const SECRET = 'x'.repeat(40);
const jwt = new JwtService({ secret: SECRET, signOptions: { algorithm: 'HS256', expiresIn: '15m' }, verifyOptions: { algorithms: ['HS256'] } });
const admin = { id: '3f2b8c1e-9a4d-4e6b-8f1a-2c7d5e9b0a13', email: 'admin@example.com', role: 'ADMIN' as const };

type Req = { headers: { authorization?: string }; user?: unknown };
const contextFor = (req: Req) => ({ getType: () => 'http', switchToHttp: () => ({ getRequest: () => req }), getHandler: () => 'handler', getClass: () => 'class' }) as unknown as ExecutionContext;
const reflectorWith = (meta: Record<string, unknown>) => ({ getAllAndOverride: (key: string) => meta[key] }) as unknown as Reflector;
const prismaWith = (users: object[]) => ({ user: { findUnique: async ({ where }: any) => users.find((u: any) => u.id === where.id) ?? null } }) as never;
const bearer = (token: string): Req => ({ headers: { authorization: `Bearer ${token}` } });

describe('JwtAuthGuard', () => {
  const guard = (meta: Record<string, unknown> = {}, users: object[] = [admin]) => new JwtAuthGuard(reflectorWith(meta), jwt, prismaWith(users));

  it('deja pasar lo @Public sin mirar el token', async () => {
    await expect(guard({ [IS_PUBLIC]: true }).canActivate(contextFor({ headers: {} }))).resolves.toBe(true);
    await expect(guard({ [IS_PUBLIC]: true }).canActivate(contextFor(bearer('basura')))).resolves.toBe(true);
  });

  it('por defecto exige sesión: sin header, con otro esquema o sin token responde 401', async () => {
    for (const authorization of [undefined, 'Basic abc', 'Bearer ']) {
      await expect(guard().canActivate(contextFor({ headers: { authorization } }))).rejects.toBeInstanceOf(UnauthorizedException);
    }
  });

  it('con un token válido carga al usuario desde la base', async () => {
    const req = bearer(await jwt.signAsync({ sub: admin.id }));
    await expect(guard().canActivate(contextFor(req))).resolves.toBe(true);
    expect(req.user).toEqual(admin);
  });

  it('un token válido de un usuario que ya no existe responde 401', async () => {
    const req = bearer(await jwt.signAsync({ sub: admin.id }));
    await expect(guard({}, []).canActivate(contextFor(req))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza tokens vencidos, firmados con otro secreto o sin firma (alg none)', async () => {
    const expired = await jwt.signAsync({ sub: admin.id }, { expiresIn: '-1s' });
    const foreign = await new JwtService({ secret: 'y'.repeat(40) }).signAsync({ sub: admin.id });
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const none = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: admin.id })}.`;
    // HS256 firmado con una clave vacía (ataque clásico contra verificadores laxos).
    const unsigned = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: admin.id })}`;
    const emptyKey = `${unsigned}.${createHmac('sha256', '').update(unsigned).digest('base64url')}`;
    for (const token of [expired, foreign, none, emptyKey]) {
      await expect(guard().canActivate(contextFor(bearer(token)))).rejects.toBeInstanceOf(UnauthorizedException);
    }
  });

  describe('@OptionalAuth', () => {
    const optional = { [OPTIONAL_AUTH]: true };

    it('sin header pasa como anónimo, sin usuario', async () => {
      const req: Req = { headers: {} };
      await expect(guard(optional).canActivate(contextFor(req))).resolves.toBe(true);
      expect(req.user).toBeUndefined();
    });

    it('con un token válido carga al usuario', async () => {
      const req = bearer(await jwt.signAsync({ sub: admin.id }));
      await guard(optional).canActivate(contextFor(req));
      expect(req.user).toEqual(admin);
    });

    it('con un token inválido responde 401 en vez de tratarlo como anónimo', async () => {
      await expect(guard(optional).canActivate(contextFor(bearer('basura')))).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});

describe('RolesGuard', () => {
  const run = (meta: Record<string, unknown>, user?: unknown) => new RolesGuard(reflectorWith(meta)).canActivate(contextFor({ headers: {}, user }));

  it('sin @Roles basta con la sesión que ya validó el otro guard', () => {
    expect(run({})).toBe(true);
  });

  it('con @Roles deja pasar al rol correcto', () => {
    expect(run({ [ROLES]: ['ADMIN'] }, admin)).toBe(true);
  });

  it('con @Roles y sin usuario responde 401', () => {
    expect(() => run({ [ROLES]: ['ADMIN'] })).toThrow(UnauthorizedException);
  });

  it('con @Roles y otro rol responde 403', () => {
    expect(() => run({ [ROLES]: ['ADMIN'] }, { ...admin, role: 'LECTOR' })).toThrow(ForbiddenException);
  });
});
