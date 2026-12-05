import type { ListOptions } from "../../domain/filters";

type Row = { id: string; createdAt: string; updatedAt: string };

/** Repositorio en memoria para trabajar el frontend sin backend. Los datos se pierden al recargar. */
export abstract class MockRepository<T extends Row, F, S extends string> {
  private items: T[];

  constructor(seed: T[]) {
    this.items = structuredClone(seed);
  }

  protected abstract matches(item: T, filter: F): boolean;

  async getAll(options?: ListOptions<F, S>): Promise<T[]> {
    let result = options?.filter
      ? this.items.filter((item) => this.matches(item, options.filter as F))
      : [...this.items];

    if (options?.orderBy) {
      const { field, direction } = options.orderBy;
      const sign = direction === "asc" ? 1 : -1;
      result.sort((a, b) => {
        const x = (a as Record<string, unknown>)[field] as string | number | null | undefined;
        const y = (b as Record<string, unknown>)[field] as string | number | null | undefined;
        if (x == null && y == null) return 0;
        if (x == null) return 1; // nulos al final
        if (y == null) return -1;
        return x < y ? -sign : x > y ? sign : 0;
      });
    }

    const offset = options?.offset ?? 0;
    result = result.slice(offset, options?.limit == null ? undefined : offset + options.limit);
    return structuredClone(result);
  }

  async getById(id: string): Promise<T | null> {
    const item = this.items.find((i) => i.id === id);
    return item ? structuredClone(item) : null;
  }

  async create(data: Omit<T, keyof Row>): Promise<T> {
    const now = new Date().toISOString();
    const item = { ...data, id: crypto.randomUUID(), createdAt: now, updatedAt: now } as unknown as T;
    this.items.push(item);
    return structuredClone(item);
  }

  async update(id: string, data: Partial<Omit<T, keyof Row>>): Promise<T> {
    const index = this.items.findIndex((i) => i.id === id);
    if (index < 0) throw new Error("No encontrado");
    this.items[index] = { ...this.items[index], ...data, updatedAt: new Date().toISOString() };
    return structuredClone(this.items[index]);
  }

  async delete(id: string): Promise<void> {
    this.items = this.items.filter((i) => i.id !== id);
  }
}

/** Texto contenido, sin distinguir mayúsculas. */
export const contains = (text: string, search: string) =>
  text.toLowerCase().includes(search.trim().toLowerCase());

/** Hay al menos una tecnología en común. */
export const hasAnySkill = (itemSkills: string[], wanted: string[]) =>
  wanted.length === 0 || wanted.some((s) => itemSkills.includes(s));
