import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, cookieOf, createApp, loginAdmin, resetDb, type TestApp } from './helpers.js';

describe('auth (e2e)', () => {
  let t: TestApp;
  let http: ReturnType<typeof request>;
  let session: { token: string; cookie: string };

  beforeAll(async () => {
    t = await createApp();
    http = request(t.app.getHttpServer());
    await resetDb(t.prisma);
    // Una sola sesión para todo el archivo: el login admite 3 intentos por minuto.
    session = await loginAdmin(t.app);
  });
  afterAll(() => t.app.close());

  it('login: devuelve el access token y deja el refresh token en una cookie httpOnly, Secure y SameSite=Strict solo para /api/auth', async () => {
    const res = await http.post('/api/auth/login').send(ADMIN).expect(200);
    expect(res.body.user).toMatchObject({ email: ADMIN.email, role: 'ADMIN' });
    expect(res.body).not.toHaveProperty('refreshToken');
    const cookie = (res.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('refresh_token='))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\/api\/auth(;|$)/);
  });

  it('login fallido: la misma respuesta con contraseña errónea que con un correo que no existe', async () => {
    const wrongPassword = await http.post('/api/auth/login').send({ email: ADMIN.email, password: 'otra-clave-equivocada' }).expect(401);
    const unknownEmail = await http.post('/api/auth/login').send({ email: 'nadie@e2e.test', password: 'otra-clave-equivocada' }).expect(401);
    expect(wrongPassword.body.error.code).toBe('UNAUTHORIZED');
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
  });

  it('login con datos mal formados: 400 con el detalle del campo', async () => {
    const res = await http.post('/api/auth/login').send({ email: 'no-es-correo', password: '' }).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('me: con token devuelve al usuario; sin token o con token basura, 401', async () => {
    const me = await http.get('/api/auth/me').set('Authorization', `Bearer ${session.token}`).expect(200);
    expect(me.body).toMatchObject({ email: ADMIN.email, role: 'ADMIN' });
    await http.get('/api/auth/me').expect(401);
    await http.get('/api/auth/me').set('Authorization', 'Bearer basura').expect(401);
  });

  it('refresh: rota el token; reutilizar el viejo es 401 y además cierra la sesión del nuevo', async () => {
    const first = await http.post('/api/auth/refresh').set('Cookie', session.cookie).expect(200);
    const rotated = cookieOf(first);
    expect(rotated).not.toBe(session.cookie);
    expect(first.body.accessToken).toEqual(expect.any(String));

    // El token viejo ya fue usado: alguien lo copió.
    await http.post('/api/auth/refresh').set('Cookie', session.cookie).expect(401);
    // Y el nuevo, de la misma familia, queda revocado.
    await http.post('/api/auth/refresh').set('Cookie', rotated).expect(401);
  });

  it('refresh sin cookie o con una cookie inventada: 401', async () => {
    await http.post('/api/auth/refresh').expect(401);
    await http.post('/api/auth/refresh').set('Cookie', 'refresh_token=inventado').expect(401);
  });

  it('logout: 204, y el refresh token deja de servir', async () => {
    const { cookie } = await loginAdminAgain();
    await http.post('/api/auth/logout').set('Cookie', cookie).expect(204);
    await http.post('/api/auth/refresh').set('Cookie', cookie).expect(401);
  });

  it('logout sin sesión también responde 204 (no revela nada)', async () => {
    await http.post('/api/auth/logout').expect(204);
  });

  it('el rol sale de la base, no del token: si el usuario deja de existir, su access token deja de servir', async () => {
    const { token } = await loginAdminAgain();
    await http.get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
    await t.prisma.$executeRawUnsafe('TRUNCATE TABLE "refresh_token", "user" CASCADE');
    await http.get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
    await resetDb(t.prisma);
  });

  it('límite de intentos: el 4.º login en un minuto con el mismo correo es 429', async () => {
    const attempt = () => http.post('/api/auth/login').send({ email: 'fuerza.bruta@e2e.test', password: 'clave-equivocada-123' });
    for (let i = 0; i < 3; i++) await attempt().expect(401);
    const res = await attempt().expect(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });

  // Login con otra IP (trust proxy = 1 lee X-Forwarded-For) para no agotar el límite de 3 por minuto por IP y correo.
  // El límite por cuenta (10 cada 15 min) sí cuenta todos; este archivo hace menos de 10 con el correo del admin.
  async function loginAdminAgain() {
    const res = await http.post('/api/auth/login').set('X-Forwarded-For', `10.0.0.${++ipCounter}`).send(ADMIN).expect(200);
    return { token: res.body.accessToken as string, cookie: cookieOf(res) };
  }
  let ipCounter = 0;
});
