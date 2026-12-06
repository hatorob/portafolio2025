import type { SkillGroupRepository } from "../../../domain/repositories/SkillGroupRepository";

export class GetSkillGroups {
  constructor(private skillGroupRepository: SkillGroupRepository) {}

  async execute() {
    return await this.skillGroupRepository.getAll();
  }
}
