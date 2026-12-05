import { access, constants, mkdir } from 'node:fs/promises';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';

@Controller('health')
export class HealthController {
  constructor(private readonly config: ConfigService<Env, true>) {}

  /** Vida del proceso: no toca nada externo, para que un problema del volumen o la base no reinicie la API. */
  @Get()
  getHealth(): { status: 'ok' } {
    return { status: 'ok' };
  }

  /**
   * Lista para recibir tráfico: el volumen de archivos se puede escribir.
   * shortcut: la comprobación de la base (SELECT 1) se agrega junto con Prisma.
   */
  @Get('ready')
  async getReady(): Promise<{ status: 'ok'; storage: 'ok' }> {
    const dir = this.config.get('STORAGE_DIR', { infer: true });
    try {
      await mkdir(dir, { recursive: true });
      await access(dir, constants.W_OK);
    } catch {
      throw new ServiceUnavailableException('Almacenamiento de archivos no disponible');
    }
    return { status: 'ok', storage: 'ok' };
  }
}
