import type { SkillGroupRepository } from "../../../domain/repositories/SkillGroupRepository";

export class DeleteSkillGroup {
  constructor(private skillGroupRepository: SkillGroupRepository) {}

  async execute(id: string) {
    return await this.skillGroupRepository.delete(id);
  }
}
