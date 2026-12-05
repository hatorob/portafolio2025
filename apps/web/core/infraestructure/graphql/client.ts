import { ApiError, type ApiErrorDetail } from "../../domain/errors";
import { safeFetch, type Fetcher } from "./http";
import type { SessionManager } from "./session";

export type GraphqlRequest = <T>(query: string, variables?: Record<string, unknown>) => Promise<T>;

type Payload = {
  data?: Record<string, unknown> | null;
  errors?: { message: string; extensions?: { code?: string; http?: { status?: number }; details?: ApiErrorDetail[] } }[];
};

/**
 * Cliente GraphQL mínimo (sin librerías): una consulta o mutación, con el token de la sesión si lo hay.
 * Devuelve `data` o lanza ApiError (la API devuelve los errores con HTTP 200 dentro de `errors`).
 */
export function createGraphqlClient(options: { session: SessionManager; fetcher?: Fetcher; url?: string }): GraphqlRequest {
  const { session, url = "/api/graphql" } = options;
  const fetcher: Fetcher = options.fetcher ?? ((input, init) => fetch(input, init));

  async function send<T>(query: string, variables: Record<string, unknown> | undefined, token: string | null): Promise<T> {
    const res = await safeFetch(fetcher, url, {
      method: "POST",
      headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) },
      body: JSON.stringify({ query, variables }),
    });

    let payload: Payload;
    try {
      payload = (await res.json()) as Payload;
    } catch {
      throw new ApiError("BAD_RESPONSE", `Respuesta inesperada del servidor (${res.status})`, res.status);
    }

    const first = payload.errors?.[0];
    if (first) throw new ApiError(first.extensions?.code ?? "GRAPHQL_ERROR", first.message, first.extensions?.http?.status ?? res.status, first.extensions?.details);
    if (!res.ok || !payload.data) throw new ApiError("BAD_RESPONSE", `Respuesta inesperada del servidor (${res.status})`, res.status);
    return payload.data as T;
  }

  return <T>(query: string, variables?: Record<string, unknown>) => session.withSession((token) => send<T>(query, variables, token));
}
