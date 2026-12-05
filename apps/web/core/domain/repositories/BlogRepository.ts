import type { Blog, CreateInput, UpdateInput } from "../entities";
import type { BlogListOptions } from "../filters";

export interface BlogRepository {
  getAll(options?: BlogListOptions): Promise<Blog[]>;
  getById(id: string): Promise<Blog | null>;
  create(data: CreateInput<Blog>): Promise<Blog>;
  update(id: string, data: UpdateInput<Blog>): Promise<Blog>;
  delete(id: string): Promise<void>;
}
