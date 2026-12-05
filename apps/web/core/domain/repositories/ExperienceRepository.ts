import type { Experience, CreateInput, UpdateInput } from "../entities";
import type { ExperienceListOptions } from "../filters";

export interface ExperienceRepository {
  getAll(options?: ExperienceListOptions): Promise<Experience[]>;
  getById(id: string): Promise<Experience | null>;
  create(data: CreateInput<Experience>): Promise<Experience>;
  update(id: string, data: UpdateInput<Experience>): Promise<Experience>;
  delete(id: string): Promise<void>;
}
