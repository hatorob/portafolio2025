import { ApiError } from "../../domain/errors";
import { restError, safeFetch, type Fetcher } from "./http";

export interface SessionUser {
  id: string;
  email: string;
  role: "ADMIN";
}

export interface Session {
  accessToken: string;
  user: SessionUser;
}

type Locks = Pick<LockManager, "request">;

const REFRESH_LOCK = "portafolio-session-refresh";

/**
 * Sesión del panel. El access token vive SOLO en memoria (nunca en localStorage); el refresh token va en una cookie
 * httpOnly que el navegador envía a /api/auth y que JavaScript no puede leer.
 *
 * Renovar es delicado: la API trata un refresh token ya rotado como robado y cierra la sesión entera. Por eso:
 * - una sola renovación a la vez en esta pestaña (las llamadas simultáneas comparten la misma promesa);
 * - entre pestañas, un lock del navegador (Web Locks) las pone en fila: la segunda ya usa la cookie nueva;
 * - si durante la renovación se hace logout o login, su resultado se descarta (`generation`).
 */
export class SessionManager {
  private session: Session | null = null;
  private refreshing: Promise<Session | null> | null = null;
  private generation = 0;
  private readonly listeners = new Set<() => void>();
  private readonly fetcher: Fetcher;
  private readonly locks: Locks | null;
  private readonly baseUrl: string;

  /** `locks: null` desactiva Web Locks (pruebas, navegadores sin soporte). */
  constructor(options: { fetcher?: Fetcher; locks?: Locks | null; baseUrl?: string } = {}) {
    this.fetcher = options.fetcher ?? ((input, init) => fetch(input, init));
    this.locks = options.locks === undefined ? (globalThis.navigator?.locks ?? null) : options.locks;
    this.baseUrl = options.baseUrl ?? "/api";
  }

  get accessToken(): string | null {
    return this.session?.accessToken ?? null;
  }

  async login(email: string, password: string): Promise<Session> {
    const res = await this.post("/auth/login", { email, password });
    if (!res.ok) throw await restError(res);
    const session = (await res.json()) as Session;
    this.generation++;
    this.setSession(session);
    return session;
  }

  /** Avisa cuando cambia QUIÉN tiene la sesión (inicio, cierre, pérdida); renovar el token del mismo usuario no avisa. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  /**
   * Ejecuta una petición con el token actual. Si la API responde UNAUTHORIZED (el access token dura 15 minutos),
   * renueva y reintenta UNA vez; si otra petición ya lo renovó mientras tanto, no se vuelve a rotar la cookie.
   * Si la sesión ya no existe, el reintento va sin token: las lecturas públicas funcionan y lo que exige sesión vuelve a fallar.
   * Solo es seguro con peticiones que fallaron antes de ejecutarse (el guard de la API rechaza antes de hacer nada).
   */
  async withSession<T>(send: (token: string | null) => Promise<T>): Promise<T> {
    const token = this.accessToken;
    try {
      return await send(token);
    } catch (error) {
      // Sin token no hay nada que renovar: es una petición anónima que la API rechazó.
      if (!(error instanceof ApiError) || error.code !== "UNAUTHORIZED" || !token) throw error;
      if (this.accessToken === token) await this.refresh();
      return send(this.accessToken);
    }
  }

  /** Usuario de la sesión: el que ya está en memoria o, si no hay, el que resulta de renovar con la cookie. null si no hay sesión. */
  async current(): Promise<SessionUser | null> {
    return this.session?.user ?? (await this.refresh())?.user ?? null;
  }

  /** Cambia la cookie de refresh por un access token nuevo. null si no hay sesión (401); lanza ApiError con 429, 5xx o sin conexión. */
  refresh(): Promise<Session | null> {
    this.refreshing ??= (this.locks ? this.locks.request(REFRESH_LOCK, () => this.doRefresh()) : this.doRefresh()).finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  /** Cierra la sesión local siempre, aunque la API no responda. */
  async logout(): Promise<void> {
    this.clear();
    const res = await this.post("/auth/logout");
    if (!res.ok) throw await restError(res);
  }

  /** Olvida la sesión en memoria (y descarta cualquier renovación en curso). */
  clear(): void {
    this.generation++;
    this.setSession(null);
  }

  private async doRefresh(): Promise<Session | null> {
    const generation = this.generation;
    const res = await this.post("/auth/refresh");
    if (res.status === 401) {
      if (generation === this.generation) this.setSession(null);
      return null;
    }
    if (!res.ok) throw await restError(res);
    const session = (await res.json()) as Session;
    if (generation !== this.generation) return null;
    this.setSession(session);
    return session;
  }

  private setSession(next: Session | null): void {
    const changedUser = this.session?.user.id !== next?.user.id;
    this.session = next;
    if (changedUser) this.listeners.forEach((listener) => listener());
  }

  private post(path: string, body?: unknown): Promise<Response> {
    return safeFetch(this.fetcher, `${this.baseUrl}${path}`, {
      method: "POST",
      // La cookie del refresh token va con credentials; la API y la web comparten origen (proxy de Vite o Caddy).
      credentials: "include",
      ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
  }
}
