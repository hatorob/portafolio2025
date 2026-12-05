import type { Experience } from "../../domain/entities";
import type { ExperienceListOptions } from "../../domain/filters";
import type { ExperienceRepository } from "../../domain/repositories/ExperienceRepository";
import type { GraphqlRequest } from "../graphql/client";
import { experienceConfig } from "../graphql/entities";
import { GraphqlRepository } from "../graphql/GraphqlRepository";

export class ExperienceGraphqlRepository extends GraphqlRepository<Experience, ExperienceListOptions> implements ExperienceRepository {
  constructor(request: GraphqlRequest) {
    super(request, experienceConfig);
  }
}
