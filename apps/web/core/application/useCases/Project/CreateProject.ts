import type { ProjectRepository } from "../../../domain/repositories/ProjectRepository";
import type { Project, CreateInput } from "../../../domain/entities";

export class CreateProject {
  constructor(private projectRepository: ProjectRepository) {}

  async execute(data: CreateInput<Project>) {
    return await this.projectRepository.create(data);
  }
}
