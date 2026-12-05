import type { Project } from "../../domain/entities";
import type { ProjectListOptions } from "../../domain/filters";
import type { ProjectRepository } from "../../domain/repositories/ProjectRepository";
import type { GraphqlRequest } from "../graphql/client";
import { projectConfig } from "../graphql/entities";
import { GraphqlRepository } from "../graphql/GraphqlRepository";

export class ProjectGraphqlRepository extends GraphqlRepository<Project, ProjectListOptions> implements ProjectRepository {
  constructor(request: GraphqlRequest) {
    super(request, projectConfig);
  }
}
