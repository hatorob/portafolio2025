import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Role } from '@portafolio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { requestOf } from './auth-user.js';
import { IS_PUBLIC, OPTIONAL_AUTH, ROLES } from './decorators.js';

/** Contenido del access token: solo quién es. El rol se lee de la base en cada petición. */
export type AccessTokenPayload = { sub: string };

const INVALID_SESSION = 'Sesión no válida';

const metadata = <T>(reflector: Reflector, key: string, ctx: ExecutionContext) =>
  reflector.getAllAndOverride<T | undefined>(key, [ctx.getHandler(), ctx.getClass()]);

/**
 * 1.er guard global: valida el access token y carga al usuario desde la base. Si el usuario ya no existe,
 * el token deja de valer aunque no haya vencido.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (metadata<boolean>(this.reflector, IS_PUBLIC, ctx)) return true;
    const req = requestOf(ctx);
    const header = req.headers.authorization;
    if (!header && metadata<boolean>(this.reflector, OPTIONAL_AUTH, ctx)) return true;

    const [scheme, token] = header?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException(INVALID_SESSION);

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token);
    } catch {
      throw new UnauthorizedException(INVALID_SESSION);
    }
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, role: true } });
    if (!user) throw new UnauthorizedException(INVALID_SESSION);
    req.user = user;
    return true;
  }
}

/** 2.º guard global: @Roles. Sin @Roles basta con tener sesión. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const roles = metadata<Role[]>(this.reflector, ROLES, ctx);
    if (!roles?.length || metadata<boolean>(this.reflector, IS_PUBLIC, ctx)) return true;
    const user = requestOf(ctx).user;
    if (!user) throw new UnauthorizedException(INVALID_SESSION);
    if (!roles.includes(user.role)) throw new ForbiddenException('No tienes permiso para esta acción');
    return true;
  }
}
