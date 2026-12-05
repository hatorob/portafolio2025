import { ApiError, type ApiErrorDetail } from "../../domain/errors";

export type Fetcher = typeof fetch;

/** fetch que traduce un fallo de red (sin conexión, servidor caído) a ApiError. */
export async function safeFetch(fetcher: Fetcher, url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetcher(url, init);
  } catch {
    throw new ApiError("NETWORK_ERROR", "No se pudo conectar con el servidor", 0);
  }
}

/** Error de una respuesta REST de la API: `{ error: { code, message, details? } }`. */
export async function restError(res: Response): Promise<ApiError> {
  try {
    const { error } = (await res.json()) as { error?: { code?: string; message?: string; details?: ApiErrorDetail[] } };
    if (error?.code && error.message) return new ApiError(error.code, error.message, res.status, error.details);
  } catch {
    /* no era JSON de la API */
  }
  return new ApiError("BAD_RESPONSE", `Respuesta inesperada del servidor (${res.status})`, res.status);
}
