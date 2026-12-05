import type { BlogRepository } from "../../../domain/repositories/BlogRepository";
import type { BlogListOptions } from "../../../domain/filters";

export class GetBlogs {
  constructor(private blogRepository: BlogRepository) {}

  async execute(options?: BlogListOptions) {
    return await this.blogRepository.getAll(options);
  }
}
