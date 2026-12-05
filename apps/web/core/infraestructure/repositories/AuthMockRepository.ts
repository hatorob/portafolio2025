import type { AuthUser } from "../../domain/entities";
import type { AuthRepository } from "../../domain/repositories/AuthRepository";

/** Acepta cualquier credencial. Solo para diseñar el frontend; la sesión vive en memoria. */
export class AuthMockRepository implements AuthRepository {
  private user: AuthUser | null = null;
  private readonly listeners = new Set<() => void>();

  async login(email: string) {
    this.user = { id: "mock-admin", email, role: "ADMIN" };
    this.notify();
    return this.user;
  }

  async logout() {
    this.user = null;
    this.notify();
  }

  async getCurrentUser() {
    return this.user;
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }
}
