import type { CreateInput, SkillGroup, UpdateInput } from "../entities";

export interface SkillGroupRepository {
  getAll(): Promise<SkillGroup[]>;
  create(data: CreateInput<SkillGroup>): Promise<SkillGroup>;
  update(id: string, data: UpdateInput<SkillGroup>): Promise<SkillGroup>;
  delete(id: string): Promise<void>;
}
