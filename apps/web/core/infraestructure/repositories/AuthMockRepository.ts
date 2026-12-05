import type { AuthUser } from "../../domain/entities";
import type { AuthRepository } from "../../domain/repositories/AuthRepository";

/** Acepta cualquier credencial. Solo para diseñar el frontend; la sesión vive en memoria. */
export class AuthMockRepository implements AuthRepository {
  private user: AuthUser | null = null;

  async login(email: string) {
    this.user = { email };
    return this.user;
  }

  async logout() {
    this.user = null;
  }

  async getCurrentUser() {
    return this.user;
  }
}
