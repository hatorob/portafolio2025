import type { AuthUser } from "../entities";

export interface AuthRepository {
  login(email: string, password: string): Promise<AuthUser>;
  logout(): Promise<void>;
  /** Usuario con sesión activa, o null. */
  getCurrentUser(): Promise<AuthUser | null>;
  /**
   * Avisa cuando cambia quién tiene la sesión (inicio, cierre o pérdida de sesión), no en cada renovación del token.
   * Devuelve la función para dejar de escuchar. Sirve para vaciar lo que se cargó con otros permisos (p. ej. borradores).
   */
  subscribe(listener: () => void): () => void;
}
