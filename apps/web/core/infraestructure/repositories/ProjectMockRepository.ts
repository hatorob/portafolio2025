import type { Project } from "../../domain/entities";
import type { ProjectFilter, ProjectSortField } from "../../domain/filters";
import type { ProjectRepository } from "../../domain/repositories/ProjectRepository";
import { projectsSeed } from "../mock/data";
import { MockRepository, contains, hasAnySkill } from "../mock/MockRepository";

export class ProjectMockRepository
  extends MockRepository<Project, ProjectFilter, ProjectSortField>
  implements ProjectRepository
{
  constructor() {
    super(projectsSeed);
  }

  protected matches(p: Project, f: ProjectFilter) {
    return (
      (f.type === undefined || p.type === f.type) &&
      (f.slug === undefined || p.slug === f.slug) &&
      (f.featured === undefined || p.featured === f.featured) &&
      (f.published === undefined || p.published === f.published) &&
      (!f.search || contains(p.title, f.search)) &&
      (!f.skills || hasAnySkill(p.skills, f.skills))
    );
  }
}
