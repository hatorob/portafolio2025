import { Logger } from '@nestjs/common';
import type { GraphQLFormattedError } from 'graphql';
import { toApiError } from '../common/all-exceptions.filter.js';

const logger = new Logger('GraphQL');

/**
 * Mismo formato de error que REST (código, mensaje, detalle) y mismo trato de lo interno: un error inesperado
 * nunca llega al cliente con su mensaje ni su stack.
 * - Error lanzado dentro de un resolver o guard (Unauthorized, Forbidden, Zod, Prisma…): se traduce con toApiError
 *   y el estado HTTP sale en `extensions.http.status` (Apollo lo usa como estado de la respuesta).
 * - Error del propio GraphQL (sintaxis, validación de la consulta): es del cliente y su mensaje es seguro; solo
 *   se le quita el stack.
 * shortcut: sin `requestId` (Apollo no entrega el contexto a formatError); el stack de un 500 queda en el log.
 */
export function formatGraphqlError(formatted: GraphQLFormattedError, error: unknown): GraphQLFormattedError {
  // Igual que unwrapResolverError de Apollo, pero sin `instanceof`: con `graphql` cargado dos veces (ESM y CJS) esa comprobación falla.
  const wrapped = error as { path?: unknown; originalError?: unknown };
  const original = wrapped.path && wrapped.originalError ? wrapped.originalError : error;
  if (original === error) {
    return { message: formatted.message, locations: formatted.locations, path: formatted.path, extensions: { code: formatted.extensions?.code } };
  }
  const { status, body } = toApiError(original);
  if (status >= 500) logger.error(original);
  return {
    message: body.message,
    locations: formatted.locations,
    path: formatted.path,
    extensions: { code: body.code, details: body.details, http: { status } },
  };
}
