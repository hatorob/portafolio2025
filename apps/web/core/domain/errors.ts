export interface ApiErrorDetail {
  /** Campo que falló (p. ej. "slug"). */
  path: string;
  message: string;
}

/**
 * Error de la API con su código estable (VALIDATION_ERROR, UNAUTHORIZED, CONFLICT, RATE_LIMITED, …).
 * Además de los de la API, el cliente usa NETWORK_ERROR (sin conexión, status 0) y BAD_RESPONSE (respuesta que no es de la API).
 */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}
