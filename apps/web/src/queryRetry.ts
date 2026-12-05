import { ApiError } from "../core/domain/errors";

/**
 * Reintentos de las consultas: hasta 2, pero solo si el fallo puede ser pasajero (sin conexión, 5xx).
 * Un 400, 401, 404 o 429 se repetiría igual: reintentar solo retrasa el error y gasta el límite de peticiones.
 */
export const shouldRetryQuery = (failureCount: number, error: unknown): boolean =>
  failureCount < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500);
