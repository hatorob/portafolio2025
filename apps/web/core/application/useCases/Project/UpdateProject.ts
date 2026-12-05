import type { ProjectRepository } from "../../../domain/repositories/ProjectRepository";
import type { Project, UpdateInput } from "../../../domain/entities";

export class UpdateProject {
  constructor(private projectRepository: ProjectRepository) {}

  async execute(id: string, data: UpdateInput<Project>) {
    return await this.projectRepository.update(id, data);
  }
}
