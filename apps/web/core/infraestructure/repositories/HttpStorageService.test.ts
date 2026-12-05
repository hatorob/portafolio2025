import { describe, expect, it } from "vitest";
import { fakeFetch, json, restFailure, session } from "../graphql/fake-fetch";
import { SessionManager } from "../graphql/session";
import { HttpStorageService } from "./HttpStorageService";

const png = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "foto.png", { type: "image/png" });

async function setup(routes: Parameters<typeof fakeFetch>[0], loggedIn = true) {
  const f = fakeFetch({ "/api/auth/login": () => json(session("T1")), ...routes });
  const manager = new SessionManager({ fetcher: f.fetcher, locks: null });
  if (loggedIn) await manager.login("a@x.com", "x");
  return { ...f, storage: new HttpStorageService(manager, { fetcher: f.fetcher }) };
}

describe("HttpStorageService", () => {
  it("upload envía el archivo como multipart a la carpeta, con el token, y devuelve la clave", async () => {
    const { storage, calls } = await setup({ "/api/files/projects": () => json({ key: "projects/abc.png" }, 201) });
    expect(await storage.upload("projects", png())).toBe("projects/abc.png");
    const call = calls.find((c) => c.url === "/api/files/projects")!;
    expect(call).toMatchObject({ method: "POST" });
    expect(call.headers.authorization).toBe("Bearer T1");
    // El navegador pone el Content-Type con su boundary: no se fija a mano.
    expect(call.headers).not.toHaveProperty("content-type");
    expect((call.body as FormData).get("file")).toBeInstanceOf(File);
  });

  it("upload con el token vencido renueva y reintenta con el mismo archivo", async () => {
    const { storage, calls } = await setup({
      "/api/files/blogs": [() => restFailure(401, "UNAUTHORIZED", "Sesión no válida"), () => json({ key: "blogs/x.png" }, 201)],
      "/api/auth/refresh": () => json(session("T2")),
    });
    expect(await storage.upload("blogs", png())).toBe("blogs/x.png");
    const uploads = calls.filter((c) => c.url === "/api/files/blogs");
    expect(uploads.map((c) => c.headers.authorization)).toEqual(["Bearer T1", "Bearer T2"]);
    expect((uploads[1]!.body as FormData).get("file")).toBeInstanceOf(File);
  });

  it("los rechazos de la API llegan con su código (tipo no permitido, demasiado grande, sin sesión)", async () => {
    const type = await setup({ "/api/files/projects": () => restFailure(415, "FILE_TYPE_NOT_ALLOWED", "Solo imágenes") });
    await expect(type.storage.upload("projects", png())).rejects.toMatchObject({ code: "FILE_TYPE_NOT_ALLOWED", status: 415 });

    const big = await setup({ "/api/files/projects": () => restFailure(413, "FILE_TOO_LARGE", "La imagen supera 5 MB") });
    await expect(big.storage.upload("projects", png())).rejects.toMatchObject({ code: "FILE_TOO_LARGE", status: 413 });

    const anon = await setup({ "/api/files/projects": () => restFailure(401, "UNAUTHORIZED", "Sesión no válida") }, false);
    await expect(anon.storage.upload("projects", png())).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(anon.count("/api/auth/refresh")).toBe(0);
  });

  it("getUrl arma la URL pública con la clave", async () => {
    const { storage } = await setup({});
    expect(await storage.getUrl("projects/abc.png")).toBe("/api/files/projects/abc.png");
  });

  it("remove borra con el token; si el archivo ya no existe (404) se da por hecho; otros errores se lanzan", async () => {
    const ok = await setup({ "/api/files/projects/a.png": () => new Response(null, { status: 204 }) });
    await ok.storage.remove("projects/a.png");
    expect(ok.calls.find((c) => c.url === "/api/files/projects/a.png")).toMatchObject({ method: "DELETE" });

    const gone = await setup({ "/api/files/projects/a.png": () => restFailure(404, "NOT_FOUND", "Archivo no encontrado") });
    await expect(gone.storage.remove("projects/a.png")).resolves.toBeUndefined();

    const denied = await setup({ "/api/files/projects/a.png": () => restFailure(403, "FORBIDDEN", "No tienes permiso") });
    await expect(denied.storage.remove("projects/a.png")).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
