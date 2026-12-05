import type { SkillGroup } from "../../domain/entities";
import type { SkillGroupRepository } from "../../domain/repositories/SkillGroupRepository";
import { skillGroupsSeed } from "../mock/site";
import { MockRepository } from "../mock/MockRepository";

export class SkillGroupMockRepository extends MockRepository<SkillGroup, never, never> implements SkillGroupRepository {
  constructor() {
    super(skillGroupsSeed);
  }

  protected matches() {
    return true;
  }

  // La API los devuelve ordenados por `order` y luego por nombre.
  override async getAll(): Promise<SkillGroup[]> {
    return (await super.getAll()).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  }
}
