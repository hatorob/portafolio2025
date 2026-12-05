import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '@portafolio/shared';
import type { Request } from 'express';

export type AuthRequest = Request & { user?: AuthUser };

/**
 * La petición HTTP del contexto.
 * shortcut: solo REST; el contexto de GraphQL se agrega con el módulo de contenido (paso 5).
 */
export const requestOf = (ctx: ExecutionContext): AuthRequest => ctx.switchToHttp().getRequest<AuthRequest>();

/** `@CurrentUser() user: AuthUser` en un handler autenticado. */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => requestOf(ctx).user);
