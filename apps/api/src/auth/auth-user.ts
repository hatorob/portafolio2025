import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { AuthUser } from '@portafolio/shared';
import type { Request } from 'express';

export type AuthRequest = Request & { user?: AuthUser };

/** La petición HTTP del contexto, tanto en REST como en GraphQL (el contexto de GraphQL trae `req`, ver graphql-config.ts). */
export const requestOf = (ctx: ExecutionContext): AuthRequest =>
  ctx.getType<string>() === 'graphql' ? GqlExecutionContext.create(ctx).getContext<{ req: AuthRequest }>().req : ctx.switchToHttp().getRequest<AuthRequest>();

/** `@CurrentUser() user: AuthUser` en un handler autenticado (en lecturas con @OptionalAuth puede ser undefined). */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => requestOf(ctx).user);

export const isAdmin = (user?: AuthUser): boolean => user?.role === 'ADMIN';
