import type { BlogRepository } from "../../../domain/repositories/BlogRepository";
import type { Blog, UpdateInput } from "../../../domain/entities";

export class UpdateBlog {
  constructor(private blogRepository: BlogRepository) {}

  async execute(id: string, data: UpdateInput<Blog>) {
    return await this.blogRepository.update(id, data);
  }
}
