import type { Project, CreateInput, UpdateInput } from "../entities";
import type { ProjectListOptions } from "../filters";

export interface ProjectRepository {
  getAll(options?: ProjectListOptions): Promise<Project[]>;
  getById(id: string): Promise<Project | null>;
  create(data: CreateInput<Project>): Promise<Project>;
  update(id: string, data: UpdateInput<Project>): Promise<Project>;
  delete(id: string): Promise<void>;
}
