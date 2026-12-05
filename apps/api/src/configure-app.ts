import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import type { Env } from './config/env.schema.js';

/** Configuración HTTP común a main.ts y a las pruebas e2e. */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get(ConfigService<Env, true>);
  app.useLogger(app.get(Logger));
  app.setGlobalPrefix('api');
  // Detrás de Caddy hay un solo proxy: así req.ip (y el límite de intentos) ve la IP real del cliente.
  // shortcut: con un túnel delante de Caddy habrá dos saltos; revisar este valor al publicarlo.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.enableCors({ origin: config.get('WEB_ORIGIN', { infer: true }), credentials: true });
  app.useBodyParser('json', { limit: '1mb' });
  app.useBodyParser('urlencoded', { limit: '1mb', extended: true });
  // Solo para leer la cookie del refresh token en /api/auth.
  app.use(cookieParser());
  app.enableShutdownHooks();
}
