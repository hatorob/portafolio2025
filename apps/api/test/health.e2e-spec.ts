import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp, type TestApp } from './helpers.js';

describe('health (e2e)', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createApp();
  });
  afterAll(() => t.app.close());

  it('/api/health responde sin sesión', async () => {
    await request(t.app.getHttpServer()).get('/api/health').expect(200);
  });

  it('/api/health/ready comprueba la base y el volumen de archivos', async () => {
    const res = await request(t.app.getHttpServer()).get('/api/health/ready').expect(200);
    expect(res.body).toEqual({ status: 'ok', db: 'ok', storage: 'ok' });
  });

  it('las cabeceras de helmet están puestas y las rutas desconocidas dan 404 con el formato estándar', async () => {
    const res = await request(t.app.getHttpServer()).get('/api/no-existe').expect(404);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
