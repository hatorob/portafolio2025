import { ApiError } from "../../core/domain/errors";

// Textos para el administrador. Los mensajes de la API en español se muestran tal cual; aquí solo se pisan los que
// por sí solos no explican qué hacer.
const MESSAGES: Record<string, string> = {
  UNAUTHORIZED: "Tu sesión terminó. Inicia sesión de nuevo.",
  CONFLICT: "Ya existe un registro con ese valor único (revisa que el slug no esté repetido).",
  NETWORK_ERROR: "No se pudo conectar con el servidor. Revisa tu conexión.",
  RATE_LIMITED: "Demasiados intentos. Espera un momento y vuelve a intentarlo.",
  INTERNAL_ERROR: "Error del servidor. Inténtalo de nuevo en un momento.",
  BAD_RESPONSE: "El servidor respondió algo inesperado. Inténtalo de nuevo en un momento.",
};

/** Qué mostrar de un error: un mensaje y, si la API indicó campos inválidos, una línea por campo. */
export function describeError(error: unknown): { message: string; details: string[] } {
  if (error instanceof ApiError) {
    return {
      message: MESSAGES[error.code] ?? error.message,
      details: error.details?.map((d) => (d.path ? `${d.path}: ${d.message}` : d.message)) ?? [],
    };
  }
  return { message: "Ocurrió un error inesperado. Inténtalo de nuevo.", details: [] };
}
