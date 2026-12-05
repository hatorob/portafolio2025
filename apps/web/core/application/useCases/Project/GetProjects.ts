import type { ProjectRepository } from "../../../domain/repositories/ProjectRepository";
import type { ProjectListOptions } from "../../../domain/filters";

export class GetProjects {
  constructor(private projectRepository: ProjectRepository) {}

  async execute(options?: ProjectListOptions) {
    return await this.projectRepository.getAll(options);
  }
}
