import type { BlogRepository } from "../../../domain/repositories/BlogRepository";
import type { Blog, CreateInput } from "../../../domain/entities";

export class CreateBlog {
  constructor(private blogRepository: BlogRepository) {}

  async execute(data: CreateInput<Blog>) {
    return await this.blogRepository.create(data);
  }
}
