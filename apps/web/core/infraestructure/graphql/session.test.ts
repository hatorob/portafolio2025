import { describe, expect, it } from "vitest";
import { ApiError } from "../../domain/errors";
import { fakeFetch, json, restFailure, session } from "./fake-fetch";
import { SessionManager } from "./session";

const REFRESH = "/api/auth/refresh";
const make = (routes: Parameters<typeof fakeFetch>[0], locks: { request: LockManager["request"] } | null = null) => {
  const f = fakeFetch(routes);
  return { ...f, manager: new SessionManager({ fetcher: f.fetcher, locks }) };
};

describe("SessionManager: login", () => {
  it("guarda la sesión en memoria y envía las credenciales como JSON con la cookie habilitada", async () => {
    const { manager, calls } = make({ "/api/auth/login": () => json(session("T1")) });
    const result = await manager.login("admin@x.com", "clave");
    expect(result.user.email).toBe("admin@x.com");
    expect(manager.accessToken).toBe("T1");
    expect(calls[0]).toMatchObject({ method: "POST", credentials: "include", body: { email: "admin@x.com", password: "clave" } });
  });

  it("traduce el error REST de la API a ApiError y no deja sesión", async () => {
    const { manager } = make({ "/api/auth/login": () => restFailure(401, "UNAUTHORIZED", "Credenciales inválidas") });
    await expect(manager.login("a@x.com", "mala")).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401, message: "Credenciales inválidas" });
    expect(manager.accessToken).toBeNull();
  });

  it("el límite de intentos llega como RATE_LIMITED", async () => {
    const { manager } = make({ "/api/auth/login": () => restFailure(429, "RATE_LIMITED", "Demasiados intentos") });
    await expect(manager.login("a@x.com", "x")).rejects.toMatchObject({ code: "RATE_LIMITED", status: 429 });
  });

  it("sin conexión: ApiError NETWORK_ERROR con status 0", async () => {
    const manager = new SessionManager({ fetcher: (() => Promise.reject(new TypeError("fail"))) as unknown as typeof fetch, locks: null });
    await expect(manager.login("a@x.com", "x")).rejects.toMatchObject({ code: "NETWORK_ERROR", status: 0 });
  });

  it("una respuesta que no es de la API (p. ej. 502 de un proxy) es BAD_RESPONSE", async () => {
    const { manager } = make({ "/api/auth/login": () => new Response("<html>Bad gateway</html>", { status: 502 }) });
    await expect(manager.login("a@x.com", "x")).rejects.toMatchObject({ code: "BAD_RESPONSE", status: 502 });
  });
});

describe("SessionManager: refresh", () => {
  it("llamadas simultáneas comparten una sola renovación (la API cierra la sesión si un refresh token se usa dos veces)", async () => {
    const { manager, count } = make({ [REFRESH]: () => json(session("T2")) });
    const results = await Promise.all([manager.refresh(), manager.refresh(), manager.current(), manager.refresh()]);
    expect(count(REFRESH)).toBe(1);
    expect(results[0]).toBe(results[1]);
    expect(manager.accessToken).toBe("T2");
  });

  it("terminada una renovación, la siguiente hace una petición nueva", async () => {
    const { manager, count } = make({ [REFRESH]: [() => json(session("T2")), () => json(session("T3"))] });
    await manager.refresh();
    await manager.refresh();
    expect(count(REFRESH)).toBe(2);
    expect(manager.accessToken).toBe("T3");
  });

  it("401: no hay sesión; devuelve null y olvida la que hubiera", async () => {
    const { manager } = make({ "/api/auth/login": () => json(session("T1")), [REFRESH]: () => restFailure(401, "UNAUTHORIZED", "Sesión no válida") });
    await manager.login("a@x.com", "x");
    expect(await manager.refresh()).toBeNull();
    expect(manager.accessToken).toBeNull();
  });

  it("429, 5xx o sin conexión no cierran la sesión local: lanzan el error", async () => {
    const { manager } = make({ "/api/auth/login": () => json(session("T1")), [REFRESH]: () => restFailure(429, "RATE_LIMITED", "Demasiados intentos") });
    await manager.login("a@x.com", "x");
    await expect(manager.refresh()).rejects.toBeInstanceOf(ApiError);
    expect(manager.accessToken).toBe("T1");
  });

  it("usa un lock del navegador para ponerlas en fila entre pestañas", async () => {
    const names: string[] = [];
    const locks = { request: ((name: string, cb: () => unknown) => (names.push(name), Promise.resolve(cb()))) as unknown as LockManager["request"] };
    const { manager } = make({ [REFRESH]: () => json(session("T2")) }, locks);
    await manager.refresh();
    expect(names).toEqual(["portafolio-session-refresh"]);
  });
});

describe("SessionManager: current", () => {
  it("con sesión en memoria no pide nada", async () => {
    const { manager, calls } = make({ "/api/auth/login": () => json(session("T1", "yo@x.com")) });
    await manager.login("yo@x.com", "x");
    expect(await manager.current()).toMatchObject({ email: "yo@x.com" });
    expect(calls).toHaveLength(1);
  });

  it("sin sesión renueva con la cookie; si no hay cookie válida, null", async () => {
    expect(await make({ [REFRESH]: () => json(session("T2", "yo@x.com")) }).manager.current()).toMatchObject({ email: "yo@x.com" });
    expect(await make({ [REFRESH]: () => restFailure(401, "UNAUTHORIZED", "Sesión no válida") }).manager.current()).toBeNull();
  });
});

describe("SessionManager: logout", () => {
  it("olvida la sesión local aunque la API falle", async () => {
    const { manager } = make({ "/api/auth/login": () => json(session("T1")), "/api/auth/logout": () => restFailure(500, "INTERNAL_ERROR", "Error") });
    await manager.login("a@x.com", "x");
    await expect(manager.logout()).rejects.toBeInstanceOf(ApiError);
    expect(manager.accessToken).toBeNull();
  });

  it("un logout durante una renovación descarta su resultado (no revive la sesión)", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const { manager } = make({
      [REFRESH]: async () => (await gate, json(session("T2"))),
      "/api/auth/logout": () => new Response(null, { status: 204 }),
    });
    const refreshing = manager.refresh();
    await manager.logout();
    release();
    expect(await refreshing).toBeNull();
    expect(manager.accessToken).toBeNull();
  });
});

describe("SessionManager: subscribe", () => {
  const withListener = (routes: Parameters<typeof fakeFetch>[0]) => {
    const made = make(routes);
    let calls = 0;
    const unsubscribe = made.manager.subscribe(() => calls++);
    return { ...made, unsubscribe, notified: () => calls };
  };

  it("avisa al iniciar sesión y al cerrarla", async () => {
    const { manager, notified } = withListener({ "/api/auth/login": () => json(session("T1")), "/api/auth/logout": () => new Response(null, { status: 204 }) });
    await manager.login("a@x.com", "x");
    expect(notified()).toBe(1);
    await manager.logout();
    expect(notified()).toBe(2);
  });

  it("renovar el token del mismo usuario NO avisa (no hay motivo para vaciar la caché cada 15 minutos)", async () => {
    const { manager, notified } = withListener({ "/api/auth/login": () => json(session("T1")), [REFRESH]: () => json(session("T2")) });
    await manager.login("a@x.com", "x");
    await manager.refresh();
    expect(manager.accessToken).toBe("T2");
    expect(notified()).toBe(1);
  });

  it("avisa al recuperar la sesión con la cookie y al perderla (refresh 401)", async () => {
    const restored = withListener({ [REFRESH]: () => json(session("T2")) });
    await restored.manager.current();
    expect(restored.notified()).toBe(1);

    const lost = withListener({ "/api/auth/login": () => json(session("T1")), [REFRESH]: () => restFailure(401, "UNAUTHORIZED", "Sesión no válida") });
    await lost.manager.login("a@x.com", "x");
    await lost.manager.refresh();
    expect(lost.notified()).toBe(2);
  });

  it("no avisa si no había sesión y sigue sin haberla", async () => {
    const { manager, notified } = withListener({ [REFRESH]: () => restFailure(401, "UNAUTHORIZED", "Sesión no válida") });
    await manager.current();
    manager.clear();
    expect(notified()).toBe(0);
  });

  it("la función devuelta deja de escuchar", async () => {
    const { manager, unsubscribe, notified } = withListener({ "/api/auth/login": () => json(session("T1")) });
    unsubscribe();
    await manager.login("a@x.com", "x");
    expect(notified()).toBe(0);
  });
});
