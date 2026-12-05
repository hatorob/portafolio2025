import type { CreateInput, UpdateInput } from "../../domain/entities";
import type { GraphqlRequest } from "./client";
import { documentsFor, lowerFirst, type Documents } from "./documents";
import type { EntityConfig } from "./entities";

type Row = Record<string, unknown>;

/**
 * Input para la API a partir de lo que mande la interfaz: solo los campos permitidos (GraphQL rechaza los desconocidos,
 * p. ej. un `id` o un `createdAt` en una edición), sin `undefined`, y con "" → null en los campos que lo piden.
 */
export function toInput(data: object, config: EntityConfig<unknown>): Row {
  const source = data as Row;
  const input: Row = {};
  for (const field of config.inputFields) {
    let value = source[field];
    if (value === undefined) continue;
    if (value === "" && config.nullable.includes(field)) value = null;
    const nested = config.objectFields?.[field];
    if (nested && value && typeof value === "object") {
      value = Object.fromEntries(nested.filter((k) => (value as Row)[k] !== undefined).map((k) => [k, (value as Row)[k]]));
    }
    input[field] = value;
  }
  return input;
}

/** Repositorio genérico contra la API GraphQL. Cada entidad solo aporta su configuración (ver entities.ts). */
export class GraphqlRepository<T extends { id: string }, O = undefined> {
  private readonly docs: Documents;

  constructor(
    private readonly request: GraphqlRequest,
    private readonly config: EntityConfig<T>,
  ) {
    this.docs = documentsFor(config);
  }

  async getAll(options?: O): Promise<T[]> {
    const data = await this.request<Record<string, Row[]>>(this.docs.list, this.config.listOptionsType ? { options } : undefined);
    return data[this.config.plural]!.map((row) => this.fromApi(row));
  }

  async getById(id: string): Promise<T | null> {
    const data = await this.request<Record<string, Row | null>>(this.docs.one, { id });
    const row = data[lowerFirst(this.config.entity)]!;
    return row ? this.fromApi(row) : null;
  }

  async create(data: CreateInput<T>): Promise<T> {
    const result = await this.request<Record<string, Row>>(this.docs.create, { input: toInput(data, this.config) });
    return this.fromApi(result[`create${this.config.entity}`]!);
  }

  async update(id: string, data: UpdateInput<T>): Promise<T> {
    const result = await this.request<Record<string, Row>>(this.docs.update, { id, input: toInput(data, this.config) });
    return this.fromApi(result[`update${this.config.entity}`]!);
  }

  async delete(id: string): Promise<void> {
    await this.request(this.docs.remove, { id });
  }

  private fromApi(row: Row): T {
    return this.config.fromApi ? this.config.fromApi(row) : (row as unknown as T);
  }
}
