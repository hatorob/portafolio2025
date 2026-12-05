import type { ArgumentsHost } from '@nestjs/common';
import { ConflictException, ForbiddenException, InternalServerErrorException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client.js';
import { AllExceptionsFilter, toApiError } from './all-exceptions.filter.js';

describe('toApiError', () => {
  it('traduce un error de Zod a 400 con el detalle por campo', () => {
    const error = z.object({ title: z.string().min(1) }).safeParse({ title: '' }).error!;
    const { status, body } = toApiError(error);
    expect(status).toBe(400);
    expect(body.code).toBe('VALIDATION_ERROR');
    expect(body.details).toEqual([{ path: 'title', message: expect.any(String) }]);
  });

  it('traduce los errores de Prisma sin exponer su mensaje', () => {
    const prismaError = (code: string) =>
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed on the fields: (`slug`) en project', { code, clientVersion: '7.10.1' });
    expect(toApiError(prismaError('P2002'))).toEqual({ status: 409, body: { code: 'CONFLICT', message: 'El registro ya existe' } });
    expect(toApiError(prismaError('P2025'))).toEqual({ status: 404, body: { code: 'NOT_FOUND', message: 'Recurso no encontrado' } });
    // Cualquier otro código de Prisma es un error interno: nada de detalles al cliente.
    expect(toApiError(prismaError('P2003'))).toEqual({ status: 500, body: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  });

  it('usa el código estándar del estado HTTP', () => {
    expect(toApiError(new ForbiddenException('No puedes')).body).toEqual({ code: 'FORBIDDEN', message: 'No puedes' });
  });

  it('respeta el código propio de un error de dominio', () => {
    expect(toApiError(new ConflictException({ code: 'SLUG_TAKEN', message: 'Slug en uso' })).body.code).toBe('SLUG_TAKEN');
  });

  it('no filtra el mensaje de un 500 ni de un error desconocido', () => {
    const secreto = 'password=hunter2 en la línea 42';
    expect(toApiError(new InternalServerErrorException(secreto))).toEqual({
      status: 500,
      body: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' },
    });
    expect(toApiError(new Error(secreto)).body.message).toBe('Error interno del servidor');
  });

  it('deja pasar el mensaje del 503, que es intencional', () => {
    expect(toApiError(new ServiceUnavailableException('Base no disponible'))).toEqual({
      status: 503,
      body: { code: 'SERVICE_UNAVAILABLE', message: 'Base no disponible' },
    });
  });
});

describe('AllExceptionsFilter', () => {
  it('en GraphQL relanza la excepción para que la formatee Apollo, sin tocar la respuesta HTTP', () => {
    const error = new ForbiddenException();
    const host = { getType: () => 'graphql', switchToHttp: () => { throw new Error('no debe usarse'); } } as unknown as ArgumentsHost;
    expect(() => new AllExceptionsFilter().catch(error, host)).toThrow(error);
  });
});
