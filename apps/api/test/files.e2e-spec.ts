import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp, graphql, loginAdmin, resetDb, type TestApp } from './helpers.js';

// Cabeceras reales de cada formato, con relleno hasta el tamaño pedido.
const pad = (head: Buffer, size = 64) => Buffer.concat([head, Buffer.alloc(Math.max(0, size - head.length))]);
const PNG = (size?: number) => pad(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), size);
const PDF = (size?: number) => pad(Buffer.from('%PDF-1.4\n'), size);
const MB = 1024 * 1024;

describe('archivos (e2e)', () => {
  let t: TestApp;
  let http: ReturnType<typeof request>;
  let auth: string;

  beforeAll(async () => {
    t = await createApp();
    http = request(t.app.getHttpServer());
    await resetDb(t.prisma);
    auth = `Bearer ${(await loginAdmin(t.app)).token}`;
  });
  afterAll(() => t.app.close());

  const upload = (folder: string, file: Buffer, filename = 'archivo.bin') => http.post(`/api/files/${folder}`).set('Authorization', auth).attach('file', file, filename);

  it('el ADMIN sube una imagen, cualquiera la lee con las cabeceras de seguridad y el ADMIN la borra', async () => {
    const res = await upload('projects', PNG()).expect(201);
    const key = res.body.key as string;
    expect(key).toMatch(/^projects\/[0-9a-f-]{36}\.png$/);

    const read = await http.get(`/api/files/${key}`).expect(200);
    expect(read.headers['content-type']).toBe('image/png');
    expect(read.headers['x-content-type-options']).toBe('nosniff');
    expect(read.headers['cache-control']).toContain('immutable');
    expect(read.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(read.body).toEqual(PNG());

    await http.delete(`/api/files/${key}`).expect(401);
    await http.delete(`/api/files/${key}`).set('Authorization', auth).expect(204);
    await http.get(`/api/files/${key}`).expect(404);
    await http.delete(`/api/files/${key}`).set('Authorization', auth).expect(404);
  });

  it('sin sesión o con token basura no se puede subir', async () => {
    await http.post('/api/files/projects').attach('file', PNG(), 'a.png').expect(401);
    await http.post('/api/files/projects').set('Authorization', 'Bearer basura').attach('file', PNG(), 'a.png').expect(401);
  });

  it('el tipo lo decide el contenido, no el nombre: un SVG o un HTML disfrazados de .png se rechazan con 415', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const html = Buffer.from('<!doctype html><script>alert(1)</script>');
    for (const file of [svg, html]) {
      const res = await upload('projects', file, 'inocente.png').expect(415);
      expect(res.body.error.code).toBe('FILE_TYPE_NOT_ALLOWED');
    }
    // Y al revés: una imagen real con otro nombre se acepta y se guarda con su extensión verdadera.
    expect((await upload('blogs', PNG(), 'foto.txt').expect(201)).body.key).toMatch(/\.png$/);
  });

  it('el PDF solo se acepta en profiles', async () => {
    expect((await upload('profiles', PDF(), 'cv.pdf').expect(201)).body.key).toMatch(/^profiles\/.*\.pdf$/);
    await upload('projects', PDF(), 'cv.pdf').expect(415);
    await upload('blogs', PDF(), 'cv.pdf').expect(415);
  });

  it('topes de tamaño: imagen 5 MB, PDF 10 MB y, por encima, 413 FILE_TOO_LARGE', async () => {
    await upload('projects', PNG(5 * MB), 'justa.png').expect(201);
    expect((await upload('projects', PNG(5 * MB + 1), 'grande.png').expect(413)).body.error.code).toBe('FILE_TOO_LARGE');
    await upload('profiles', PDF(10 * MB), 'cv.pdf').expect(201);
    expect((await upload('profiles', PDF(10 * MB + 1), 'cv.pdf').expect(413)).body.error.code).toBe('FILE_TOO_LARGE');
  });

  it('sin archivo, con una carpeta que no existe o con un archivo vacío: 400', async () => {
    await http.post('/api/files/projects').set('Authorization', auth).expect(400);
    await upload('otra-carpeta', PNG()).expect(400);
    await upload('projects', Buffer.alloc(0)).expect(400);
  });

  it('la lectura no sale del volumen: recorridos de ruta y extensiones no permitidas dan 404', async () => {
    for (const path of ['projects/..%2F..%2Fpackage.json', 'projects/%2e%2e%2fpackage.json', 'projects/x.png', 'projects/123e4567-e89b-42d3-a456-426614174000.svg', 'projects/123e4567-e89b-42d3-a456-426614174000.png%00.txt']) {
      await http.get(`/api/files/${path}`).expect(404);
    }
  });

  it('la clave devuelta sirve para enlazar el archivo a un proyecto', async () => {
    const key = (await upload('projects', PNG(), 'portada.png').expect(201)).body.key as string;
    const gql = graphql(t.app, auth.slice('Bearer '.length));
    const res = await gql(`mutation ($input: CreateProjectInput!) { createProject(input: $input) { imageKey } }`, { input: { title: 'Con imagen', slug: 'con-imagen', shortDescription: 's', imageKey: key } });
    expect(res.data?.createProject.imageKey).toBe(key);
  });
});
