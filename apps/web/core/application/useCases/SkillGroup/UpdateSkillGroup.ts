import type { SkillGroupRepository } from "../../../domain/repositories/SkillGroupRepository";
import type { SkillGroup, UpdateInput } from "../../../domain/entities";

export class UpdateSkillGroup {
  constructor(private skillGroupRepository: SkillGroupRepository) {}

  async execute(id: string, data: UpdateInput<SkillGroup>) {
    return await this.skillGroupRepository.update(id, data);
  }
}
