import { describe, expect, it } from "vitest";
import { fakeFetch, json, restFailure, session } from "../graphql/fake-fetch";
import { SessionManager } from "../graphql/session";
import { AuthHttpRepository } from "./AuthHttpRepository";

const make = (routes: Parameters<typeof fakeFetch>[0]) => {
  const { fetcher, calls } = fakeFetch(routes);
  return { repo: new AuthHttpRepository(new SessionManager({ fetcher, locks: null })), calls };
};

describe("AuthHttpRepository", () => {
  it("login devuelve el usuario con id y rol", async () => {
    const { repo } = make({ "/api/auth/login": () => json(session("T1", "yo@x.com")) });
    expect(await repo.login("yo@x.com", "clave")).toEqual({ id: "u1", email: "yo@x.com", role: "ADMIN" });
  });

  it("login con credenciales malas lanza el error de la API", async () => {
    const { repo } = make({ "/api/auth/login": () => restFailure(401, "UNAUTHORIZED", "Credenciales inválidas") });
    await expect(repo.login("a@x.com", "x")).rejects.toMatchObject({ code: "UNAUTHORIZED", message: "Credenciales inválidas" });
  });

  it("getCurrentUser: null sin sesión; con sesión en memoria no vuelve a llamar a la API", async () => {
    const none = make({ "/api/auth/refresh": () => restFailure(401, "UNAUTHORIZED", "Sesión no válida") });
    expect(await none.repo.getCurrentUser()).toBeNull();

    const active = make({ "/api/auth/login": () => json(session("T1", "yo@x.com")) });
    await active.repo.login("yo@x.com", "x");
    expect(await active.repo.getCurrentUser()).toMatchObject({ email: "yo@x.com" });
    expect(active.calls).toHaveLength(1);
  });

  it("varios componentes pidiendo el usuario a la vez (StrictMode, layout y navbar) renuevan una sola vez", async () => {
    const { repo, calls } = make({ "/api/auth/refresh": () => json(session("T2")) });
    await Promise.all([repo.getCurrentUser(), repo.getCurrentUser(), repo.getCurrentUser()]);
    expect(calls).toHaveLength(1);
  });

  it("logout cierra la sesión y avisa a los suscriptores", async () => {
    const { repo } = make({ "/api/auth/login": () => json(session("T1")), "/api/auth/logout": () => new Response(null, { status: 204 }), "/api/auth/refresh": () => restFailure(401, "UNAUTHORIZED", "x") });
    let notified = 0;
    repo.subscribe(() => notified++);
    await repo.login("a@x.com", "x");
    await repo.logout();
    expect(notified).toBe(2);
    expect(await repo.getCurrentUser()).toBeNull();
  });
});
