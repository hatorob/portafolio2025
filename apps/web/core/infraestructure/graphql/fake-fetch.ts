// Utilidades de las pruebas: un fetch falso que responde por ruta y registra las llamadas.

export type Call = { url: string; method?: string; headers: Record<string, string>; body: unknown; credentials?: RequestCredentials };
type Responder = (call: Call) => Response | Promise<Response>;

export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const session = (token: string, email = "admin@x.com") => ({ accessToken: token, user: { id: "u1", email, role: "ADMIN" } });

export const restFailure = (status: number, code: string, message: string, details?: unknown) => json({ error: { code, message, details, requestId: "r" } }, status);

export const gqlFailure = (code: string, message: string, status: number, details?: unknown) =>
  json({ errors: [{ message, extensions: { code, http: { status }, details } }], data: null });

/** `routes` se indexa por ruta (p. ej. "/api/graphql"). Un responder puede ser una función o una lista de respuestas en orden. */
export function fakeFetch(routes: Record<string, Responder | Responder[]>) {
  const calls: Call[] = [];
  const queues = new Map<string, Responder[]>();
  const fetcher = (async (input: string, init: RequestInit = {}) => {
    const call: Call = {
      url: String(input),
      method: init.method,
      headers: Object.fromEntries(Object.entries((init.headers as Record<string, string>) ?? {}).map(([k, v]) => [k.toLowerCase(), v])),
      body: typeof init.body === "string" ? JSON.parse(init.body) : init.body,
      credentials: init.credentials,
    };
    calls.push(call);
    const route = routes[call.url];
    if (!route) throw new Error(`Ruta sin responder en la prueba: ${call.url}`);
    if (typeof route === "function") return route(call);
    const queue = queues.get(call.url) ?? [...route];
    queues.set(call.url, queue);
    const next = queue.length > 1 ? queue.shift()! : queue[0]!;
    return next(call);
  }) as unknown as typeof fetch;
  return { fetcher, calls, count: (url: string) => calls.filter((c) => c.url === url).length };
}
