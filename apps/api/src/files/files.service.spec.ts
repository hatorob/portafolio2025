import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BadRequestException, NotFoundException, PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { storageKeySchema } from '@portafolio/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { classifyUpload, FilesService, MAX_IMAGE_BYTES, MAX_PDF_BYTES } from './files.service.js';

// Cabeceras reales de cada formato (file-type decide por estos bytes), con relleno para llegar al tamaño que haga falta.
const pad = (head: Buffer, size = 64) => Buffer.concat([head, Buffer.alloc(Math.max(0, size - head.length))]);
const PNG = pad(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'));
const JPG = pad(Buffer.from('ffd8ffe000104a46494600010100000100010000', 'hex'));
const GIF = pad(Buffer.from('GIF89a'));
const WEBP = pad(Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0, 0, 0]), Buffer.from('WEBPVP8 ')]));
const PDF = pad(Buffer.from('%PDF-1.4\n'));

describe('classifyUpload', () => {
  it.each([
    ['png', PNG],
    ['jpg', JPG],
    ['gif', GIF],
    ['webp', WEBP],
  ])('acepta %s por sus bytes en cualquier carpeta', async (ext, file) => {
    expect(await classifyUpload('projects', file)).toBe(ext);
    expect(await classifyUpload('blogs', file)).toBe(ext);
  });

  it('el PDF solo se acepta en profiles', async () => {
    expect(await classifyUpload('profiles', PDF)).toBe('pdf');
    await expect(classifyUpload('projects', PDF)).rejects.toThrow(UnsupportedMediaTypeException);
    await expect(classifyUpload('blogs', PDF)).rejects.toThrow(UnsupportedMediaTypeException);
  });

  it('rechaza SVG, HTML, texto y ejecutables, aunque lleguen con nombre o tipo de imagen', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const html = Buffer.from('<!doctype html><script>alert(1)</script>');
    const exe = pad(Buffer.from('MZ'));
    for (const bad of [svg, html, Buffer.from('hola'), exe]) {
      await expect(classifyUpload('projects', bad)).rejects.toThrow(UnsupportedMediaTypeException);
    }
  });

  it('rechaza un archivo vacío', async () => {
    await expect(classifyUpload('projects', Buffer.alloc(0))).rejects.toThrow(BadRequestException);
  });

  it('aplica el tope por tipo: imagen 5 MB, PDF 10 MB', async () => {
    await expect(classifyUpload('projects', pad(PNG, MAX_IMAGE_BYTES))).resolves.toBe('png');
    await expect(classifyUpload('projects', pad(PNG, MAX_IMAGE_BYTES + 1))).rejects.toThrow(PayloadTooLargeException);
    await expect(classifyUpload('profiles', pad(PDF, MAX_PDF_BYTES))).resolves.toBe('pdf');
    await expect(classifyUpload('profiles', pad(PDF, MAX_PDF_BYTES + 1))).rejects.toThrow(PayloadTooLargeException);
  });
});

describe('FilesService', () => {
  let dir: string;
  let service: FilesService;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'portafolio-files-'));
    service = new FilesService({ get: () => dir } as unknown as ConfigService<never, true>);
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('guarda con nombre <uuid>.<ext> según el contenido, y la clave pasa el esquema de @portafolio/shared', async () => {
    const key = await service.save('projects', PNG);
    expect(storageKeySchema('projects').safeParse(key).success).toBe(true);
    expect(key.endsWith('.png')).toBe(true);
    expect((await readFile(join(dir, key))).equals(PNG)).toBe(true);
  });

  it('dos subidas iguales no se pisan', async () => {
    expect(await service.save('blogs', JPG)).not.toBe(await service.save('blogs', JPG));
  });

  it('keyOf rechaza recorridos de ruta, subcarpetas, extensiones raras y carpetas cruzadas', () => {
    const uuid = '123e4567-e89b-42d3-a456-426614174000';
    expect(service.keyOf('projects', `${uuid}.png`)).toBe(`projects/${uuid}.png`);
    for (const name of ['..%2F..%2Fetc%2Fpasswd', '../secret.png', `${uuid}.svg`, `${uuid}.png/x`, `sub/${uuid}.png`, `${uuid}.png\0`, 'index.html', `${uuid}.PNG`]) {
      expect(() => service.keyOf('projects', name), name).toThrow(NotFoundException);
    }
  });

  it('assertExists y remove: 404 si no existe; remove borra de verdad', async () => {
    const key = await service.save('projects', GIF);
    await expect(service.assertExists(key)).resolves.toBeUndefined();
    await service.remove(key);
    await expect(service.assertExists(key)).rejects.toThrow(NotFoundException);
    await expect(service.remove(key)).rejects.toThrow(NotFoundException);
  });
});
