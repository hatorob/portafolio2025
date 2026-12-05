import type { CreateInput, SkillGroup, UpdateInput } from "../../domain/entities";
import type { SkillGroupRepository } from "../../domain/repositories/SkillGroupRepository";
import type { GraphqlRequest } from "../graphql/client";
import { documentsFor } from "../graphql/documents";
import { skillGroupConfig } from "../graphql/entities";
import { toInput } from "../graphql/GraphqlRepository";

export class SkillGroupGraphqlRepository implements SkillGroupRepository {
  private readonly docs = documentsFor(skillGroupConfig);

  constructor(private readonly request: GraphqlRequest) {}

  async getAll(): Promise<SkillGroup[]> {
    const data = await this.request<{ skillGroups: SkillGroup[] }>(this.docs.list);
    return data.skillGroups;
  }

  async create(data: CreateInput<SkillGroup>): Promise<SkillGroup> {
    const result = await this.request<{ createSkillGroup: SkillGroup }>(this.docs.create, { input: toInput(data, skillGroupConfig) });
    return result.createSkillGroup;
  }

  async update(id: string, data: UpdateInput<SkillGroup>): Promise<SkillGroup> {
    const result = await this.request<{ updateSkillGroup: SkillGroup }>(this.docs.update, { id, input: toInput(data, skillGroupConfig) });
    return result.updateSkillGroup;
  }

  async delete(id: string): Promise<void> {
    await this.request(this.docs.remove, { id });
  }
}
