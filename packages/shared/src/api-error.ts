/** Formato estándar de error de la API (REST y GraphQL). */
export interface ApiError {
  error: {
    code: string;
    message: string;
    /** Solo en errores de validación: qué campo falló y por qué. */
    details?: { path: string; message: string }[];
    requestId: string;
  };
}
