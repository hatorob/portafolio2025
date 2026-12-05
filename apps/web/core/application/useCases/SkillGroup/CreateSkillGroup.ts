import type { SkillGroupRepository } from "../../../domain/repositories/SkillGroupRepository";
import type { CreateInput, SkillGroup } from "../../../domain/entities";

export class CreateSkillGroup {
  constructor(private skillGroupRepository: SkillGroupRepository) {}

  async execute(data: CreateInput<SkillGroup>) {
    return await this.skillGroupRepository.create(data);
  }
}
