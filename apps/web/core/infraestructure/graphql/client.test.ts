import { describe, expect, it } from "vitest";
import { createGraphqlClient } from "./client";
import { fakeFetch, gqlFailure, json, restFailure, session } from "./fake-fetch";
import { SessionManager } from "./session";

const GQL = "/api/graphql";
const REFRESH = "/api/auth/refresh";
const LOGIN = "/api/auth/login";
const ok = (data: unknown) => () => json({ data });

/** Cliente con una sesión ya iniciada (token T1) o anónimo. */
async function setup(routes: Parameters<typeof fakeFetch>[0], loggedIn = true) {
  const f = fakeFetch({ [LOGIN]: () => json(session("T1")), ...routes });
  const manager = new SessionManager({ fetcher: f.fetcher, locks: null });
  if (loggedIn) await manager.login("a@x.com", "x");
  const request = createGraphqlClient({ session: manager, fetcher: f.fetcher });
  const gqlCalls = () => f.calls.filter((c) => c.url === GQL);
  return { ...f, manager, request, gqlCalls };
}

describe("cliente GraphQL", () => {
  it("anónimo: envía la consulta con sus variables, sin Authorization, y devuelve data", async () => {
    const { request, gqlCalls } = await setup({ [GQL]: ok({ projects: [{ slug: "a" }] }) }, false);
    expect(await request("{ projects { slug } }", { x: 1 })).toEqual({ projects: [{ slug: "a" }] });
    expect(gqlCalls()[0]).toMatchObject({ method: "POST", body: { query: "{ projects { slug } }", variables: { x: 1 } } });
    expect(gqlCalls()[0]!.headers).not.toHaveProperty("authorization");
  });

  it("con sesión: envía Bearer con el access token", async () => {
    const { request, gqlCalls } = await setup({ [GQL]: ok({ ok: true }) });
    await request("{ ok }");
    expect(gqlCalls()[0]!.headers.authorization).toBe("Bearer T1");
  });

  it("un error de la API llega como ApiError con código, estado HTTP y detalles de campo", async () => {
    const details = [{ path: "slug", message: "inválido" }];
    const { request } = await setup({ [GQL]: () => gqlFailure("VALIDATION_ERROR", "Datos inválidos", 400, details) });
    await expect(request("mutation { x }")).rejects.toMatchObject({ code: "VALIDATION_ERROR", status: 400, message: "Datos inválidos", details });
  });

  it("una respuesta que no es JSON (502 de un proxy) es BAD_RESPONSE con su estado", async () => {
    const { request } = await setup({ [GQL]: () => new Response("<html>502</html>", { status: 502 }) });
    await expect(request("{ x }")).rejects.toMatchObject({ code: "BAD_RESPONSE", status: 502 });
  });

  it("sin conexión: NETWORK_ERROR", async () => {
    const manager = new SessionManager({ locks: null, fetcher: (() => Promise.reject(new TypeError("x"))) as unknown as typeof fetch });
    const request = createGraphqlClient({ session: manager, fetcher: (() => Promise.reject(new TypeError("x"))) as unknown as typeof fetch });
    await expect(request("{ x }")).rejects.toMatchObject({ code: "NETWORK_ERROR", status: 0 });
  });
});

describe("cliente GraphQL: token vencido", () => {
  it("UNAUTHORIZED con token: renueva y reintenta una vez con el token nuevo", async () => {
    const { request, gqlCalls, count } = await setup({
      [GQL]: [() => gqlFailure("UNAUTHORIZED", "Sesión no válida", 401), ok({ projects: [] })],
      [REFRESH]: () => json(session("T2")),
    });
    expect(await request("{ projects { slug } }")).toEqual({ projects: [] });
    expect(count(REFRESH)).toBe(1);
    expect(gqlCalls().map((c) => c.headers.authorization)).toEqual(["Bearer T1", "Bearer T2"]);
  });

  it("si ya no hay sesión (refresh 401) reintenta sin token: la lectura pública funciona", async () => {
    const { request, gqlCalls } = await setup({
      [GQL]: [() => gqlFailure("UNAUTHORIZED", "Sesión no válida", 401), ok({ projects: [{ slug: "pub" }] })],
      [REFRESH]: () => restFailure(401, "UNAUTHORIZED", "Sesión no válida"),
    });
    expect(await request("{ projects { slug } }")).toEqual({ projects: [{ slug: "pub" }] });
    expect(gqlCalls()[1]!.headers).not.toHaveProperty("authorization");
  });

  it("y una escritura sin sesión sigue fallando con UNAUTHORIZED (no hay bucle)", async () => {
    const { request, gqlCalls } = await setup({
      [GQL]: () => gqlFailure("UNAUTHORIZED", "Sesión no válida", 401),
      [REFRESH]: () => restFailure(401, "UNAUTHORIZED", "Sesión no válida"),
    });
    await expect(request("mutation { x }")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(gqlCalls()).toHaveLength(2);
  });

  it("si tras renovar vuelve a fallar con UNAUTHORIZED, lo lanza (un solo reintento)", async () => {
    const { request, gqlCalls, count } = await setup({ [GQL]: () => gqlFailure("UNAUTHORIZED", "Sesión no válida", 401), [REFRESH]: () => json(session("T2")) });
    await expect(request("{ x }")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(gqlCalls()).toHaveLength(2);
    expect(count(REFRESH)).toBe(1);
  });

  it("sin token no intenta renovar: es una petición anónima rechazada", async () => {
    const { request, count } = await setup({ [GQL]: () => gqlFailure("UNAUTHORIZED", "Sesión no válida", 401) }, false);
    await expect(request("mutation { x }")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(count(REFRESH)).toBe(0);
  });

  it("si renovar falla por 429 o red, lanza ese error y no reintenta", async () => {
    const { request, gqlCalls } = await setup({
      [GQL]: () => gqlFailure("UNAUTHORIZED", "Sesión no válida", 401),
      [REFRESH]: () => restFailure(429, "RATE_LIMITED", "Demasiados intentos"),
    });
    await expect(request("{ x }")).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(gqlCalls()).toHaveLength(1);
  });

  it("varias peticiones que vencen a la vez provocan una sola renovación y todas se reintentan", async () => {
    let failures = 0;
    const { request, count } = await setup({
      [GQL]: (call) => (call.headers.authorization === "Bearer T1" ? (failures++, gqlFailure("UNAUTHORIZED", "Sesión no válida", 401)) : json({ data: { ok: true } })),
      [REFRESH]: async () => (await new Promise((r) => setTimeout(r, 10)), json(session("T2"))),
    });
    const results = await Promise.all([request("{ a }"), request("{ b }"), request("{ c }")]);
    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(failures).toBe(3);
    expect(count(REFRESH)).toBe(1);
  });

  it("si otra petición ya renovó el token mientras tanto, no se rota la cookie otra vez", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const { request, manager, count, gqlCalls } = await setup({
      // La respuesta de la petición con T1 se retiene hasta que la sesión ya tenga T2.
      [GQL]: async (call) => (call.headers.authorization === "Bearer T1" ? (await gate, gqlFailure("UNAUTHORIZED", "Sesión no válida", 401)) : json({ data: { ok: true } })),
      [REFRESH]: () => json(session("T2")),
    });
    const pending = request("{ a }");
    await manager.refresh();
    release();
    expect(await pending).toEqual({ ok: true });
    expect(count(REFRESH)).toBe(1);
    expect(gqlCalls().map((c) => c.headers.authorization)).toEqual(["Bearer T1", "Bearer T2"]);
  });
});
