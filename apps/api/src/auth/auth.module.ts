import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Env } from '../config/env.schema.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard, RolesGuard } from './guards.js';

type ThrottleRequest = { path?: string; ip?: string; body?: { email?: unknown } };
// El cuerpo todavía no está validado: si el correo no es texto, cuenta como vacío.
const emailOf = (req: ThrottleRequest) => (typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '');

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        // Access token corto: la sesión larga la da el refresh token (cookie httpOnly, rotatorio).
        signOptions: { algorithm: 'HS256', expiresIn: '15m' },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
    // Solo lo usan las rutas con @UseGuards(ThrottlerGuard): login y refresh.
    // shortcut: contadores en memoria (una sola instancia de la API); con varias habría que compartirlos (Redis).
    ThrottlerModule.forRoot({
      throttlers: [
        { name: 'default', ttl: 60_000, limit: 5 },
        // Login por cuenta, venga de la IP que venga: frena probar claves de un correo desde muchas IPs.
        // Costo aceptado: alguien puede bloquear el login de esa cuenta 15 minutos.
        {
          name: 'account',
          ttl: 900_000,
          limit: 10,
          skipIf: (ctx) => !String(ctx.switchToHttp().getRequest<ThrottleRequest>().path).endsWith('/login'),
          getTracker: (req: ThrottleRequest) => emailOf(req),
          generateKey: (_ctx, tracker, name) => `${name}:${tracker}`,
        },
      ],
      errorMessage: 'Demasiados intentos. Espera un momento y vuelve a intentarlo.',
      // Por IP + correo (en refresh no hay correo: queda por IP).
      getTracker: (req: ThrottleRequest) => `${req.ip}|${emailOf(req)}`,
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    // Guards globales, en este orden: sesión → rol.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AuthService],
})
export class AuthModule {}
