import type { ExperienceRepository } from "../../../domain/repositories/ExperienceRepository";
import type { Experience, UpdateInput } from "../../../domain/entities";

export class UpdateExperience {
  constructor(private experienceRepository: ExperienceRepository) {}

  async execute(id: string, data: UpdateInput<Experience>) {
    return await this.experienceRepository.update(id, data);
  }
}
