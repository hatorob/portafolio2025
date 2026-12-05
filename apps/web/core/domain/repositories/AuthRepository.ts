import type { AuthUser } from "../entities";

export interface AuthRepository {
  login(email: string, password: string): Promise<AuthUser>;
  logout(): Promise<void>;
  /** Usuario con sesión activa, o null. */
  getCurrentUser(): Promise<AuthUser | null>;
}
