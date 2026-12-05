import type { AuthUser } from "../../domain/entities";
import type { AuthRepository } from "../../domain/repositories/AuthRepository";
import type { SessionManager } from "../graphql/session";

/** Auth contra la API (/api/auth/*). Toda la lógica de la sesión (token en memoria, renovación) está en SessionManager. */
export class AuthHttpRepository implements AuthRepository {
  constructor(private readonly session: SessionManager) {}

  async login(email: string, password: string): Promise<AuthUser> {
    return (await this.session.login(email, password)).user;
  }

  logout(): Promise<void> {
    return this.session.logout();
  }

  /** Con sesión en memoria responde al instante; si no, intenta recuperarla con la cookie. */
  getCurrentUser(): Promise<AuthUser | null> {
    return this.session.current();
  }

  subscribe(listener: () => void): () => void {
    return this.session.subscribe(listener);
  }
}
