import { ApiError } from "../../domain/errors";
import type { StorageFolder, StorageService } from "../../domain/services/StorageService";
import { restError, safeFetch, type Fetcher } from "../graphql/http";
import type { SessionManager } from "../graphql/session";

/**
 * Archivos contra la API (/api/files/*). Subir y borrar exigen sesión de administrador; leer es público.
 * Lo que se guarda en los registros es la clave (`projects/<uuid>.png`); la URL se arma con ella.
 */
export class HttpStorageService implements StorageService {
  private readonly fetcher: Fetcher;
  private readonly baseUrl: string;

  constructor(
    private readonly session: SessionManager,
    options: { fetcher?: Fetcher; baseUrl?: string } = {},
  ) {
    this.fetcher = options.fetcher ?? ((input, init) => fetch(input, init));
    this.baseUrl = options.baseUrl ?? "/api/files";
  }

  async upload(folder: StorageFolder, file: File): Promise<string> {
    const body = new FormData();
    body.append("file", file);
    // Sin Content-Type: el navegador lo pone con el límite (boundary) del multipart.
    const res = await this.send(`${this.baseUrl}/${folder}`, { method: "POST", body });
    return ((await res.json()) as { key: string }).key;
  }

  async getUrl(key: string): Promise<string> {
    return `${this.baseUrl}/${key}`;
  }

  /** Borrar algo que ya no existe se considera hecho. */
  async remove(key: string): Promise<void> {
    try {
      await this.send(`${this.baseUrl}/${key}`, { method: "DELETE" });
    } catch (error) {
      if (!(error instanceof ApiError && error.code === "NOT_FOUND")) throw error;
    }
  }

  private send(url: string, init: RequestInit): Promise<Response> {
    return this.session.withSession(async (token) => {
      const res = await safeFetch(this.fetcher, url, { ...init, headers: token ? { authorization: `Bearer ${token}` } : {} });
      if (!res.ok) throw await restError(res);
      return res;
    });
  }
}
