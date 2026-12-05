import { access, constants, mkdir } from 'node:fs/promises';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Public } from '../auth/decorators.js';
import type { Env } from '../config/env.schema.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('health')
@Public()
export class HealthController {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
  ) {}

  /** Vida del proceso: no toca nada externo, para que un problema de la base o del volumen no reinicie la API. */
  @Get()
  getHealth(): { status: 'ok' } {
    return { status: 'ok' };
  }

  /** Lista para recibir tráfico: la base responde y el volumen de archivos se puede escribir. */
  @Get('ready')
  async getReady(): Promise<{ status: 'ok'; db: 'ok'; storage: 'ok' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('Base de datos no disponible');
    }
    const dir = this.config.get('STORAGE_DIR', { infer: true });
    try {
      await mkdir(dir, { recursive: true });
      await access(dir, constants.W_OK);
    } catch {
      throw new ServiceUnavailableException('Almacenamiento de archivos no disponible');
    }
    return { status: 'ok', db: 'ok', storage: 'ok' };
  }
}
