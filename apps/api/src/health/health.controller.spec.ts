import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ServiceUnavailableException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HealthController } from './health.controller.js';

const controllerFor = (storageDir: string) => new HealthController({ get: () => storageDir } as never);

describe('HealthController', () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'portafolio-health-'));
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('live responde sin tocar nada externo', () => {
    expect(controllerFor('/no/existe').getHealth()).toEqual({ status: 'ok' });
  });

  it('ready crea el volumen si falta y responde ok', async () => {
    await expect(controllerFor(join(dir, 'archivos')).getReady()).resolves.toEqual({ status: 'ok', storage: 'ok' });
  });

  it('ready responde 503 si el volumen no se puede usar', async () => {
    const archivo = join(dir, 'es-un-archivo');
    await writeFile(archivo, 'x');
    await expect(controllerFor(join(archivo, 'dentro')).getReady()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
