import type { ExperienceRepository } from "../../../domain/repositories/ExperienceRepository";
import type { Experience, CreateInput } from "../../../domain/entities";

export class CreateExperience {
  constructor(private experienceRepository: ExperienceRepository) {}

  async execute(data: CreateInput<Experience>) {
    return await this.experienceRepository.create(data);
  }
}
