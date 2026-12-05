import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { ApiError } from '@portafolio/shared';
import type { Request, Response } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/client.js';

type ErrorBody = Omit<ApiError['error'], 'requestId'>;

const CODE_BY_STATUS: Record<number, string> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'FILE_TOO_LARGE',
  415: 'FILE_TYPE_NOT_ALLOWED',
  429: 'RATE_LIMITED',
  503: 'SERVICE_UNAVAILABLE',
};

const INTERNAL: ErrorBody = { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' };

/**
 * Traduce cualquier error al formato estándar. Es el único lugar que conoce los códigos de Prisma.
 * shortcut: solo cubre REST; el GraphQL (paso de contenido) reutilizará esta función desde su formatError.
 */
export function toApiError(exception: unknown): { status: number; body: ErrorBody } {
  if (exception instanceof ZodError) {
    const details = exception.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return { status: 400, body: { code: 'VALIDATION_ERROR', message: 'Datos inválidos', details } };
  }
  if (exception instanceof Prisma.PrismaClientKnownRequestError) {
    if (exception.code === 'P2002') return { status: 409, body: { code: 'CONFLICT', message: 'El registro ya existe' } };
    if (exception.code === 'P2025') return { status: 404, body: { code: 'NOT_FOUND', message: 'Recurso no encontrado' } };
  }
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    // Un 5xx nunca expone su mensaje (puede traer detalles internos), salvo el 503 que es intencional.
    if (status >= 500 && status !== 503) return { status, body: INTERNAL };
    const response = exception.getResponse();
    // Un error de dominio puede traer su propio código: throw new ConflictException({ code, message }).
    const ownCode = typeof response === 'object' && 'code' in response && typeof response.code === 'string' ? response.code : undefined;
    return { status, body: { code: ownCode ?? CODE_BY_STATUS[status] ?? 'ERROR', message: exception.message } };
  }
  return { status: 500, body: INTERNAL };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    // En GraphQL no hay respuesta HTTP que escribir: se relanza y formatGraphqlError (graphql/format-error.ts) lo traduce.
    if (host.getType<string>() === 'graphql') throw exception;
    const http = host.switchToHttp();
    const req = http.getRequest<Request & { id?: unknown }>();
    const { status, body } = toApiError(exception);
    // El detalle (stack) solo va al log; al cliente le llega el mensaje genérico.
    if (status >= 500) this.logger.error(exception);
    const requestId = typeof req.id === 'string' ? req.id : '';
    http.getResponse<Response>().status(status).json({ error: { ...body, requestId } });
  }
}
