import type { ExperienceRepository } from "../../../domain/repositories/ExperienceRepository";
import type { ExperienceListOptions } from "../../../domain/filters";

export class GetExperiences {
  constructor(private experienceRepository: ExperienceRepository) {}

  async execute(options?: ExperienceListOptions) {
    return await this.experienceRepository.getAll(options);
  }
}
