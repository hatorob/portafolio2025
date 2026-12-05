import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ServiceUnavailableException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HealthController } from './health.controller.js';

const dbUp = { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };
const dbDown = { $queryRaw: vi.fn().mockRejectedValue(new Error('ECONNREFUSED 10.0.0.5:5432 password=secreto')) };
const controllerFor = (storageDir: string, prisma: object = dbUp) => new HealthController({ get: () => storageDir } as never, prisma as never);

describe('HealthController', () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'portafolio-health-'));
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('live responde sin tocar nada externo', () => {
    expect(controllerFor('/no/existe', dbDown).getHealth()).toEqual({ status: 'ok' });
  });

  it('ready crea el volumen si falta y responde ok', async () => {
    await expect(controllerFor(join(dir, 'archivos')).getReady()).resolves.toEqual({ status: 'ok', db: 'ok', storage: 'ok' });
  });

  it('ready responde 503 sin filtrar el error de la base', async () => {
    const error = await controllerFor(dir, dbDown).getReady().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect((error as Error).message).toBe('Base de datos no disponible');
  });

  it('ready responde 503 si el volumen no se puede usar', async () => {
    const archivo = join(dir, 'es-un-archivo');
    await writeFile(archivo, 'x');
    await expect(controllerFor(join(archivo, 'dentro')).getReady()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
