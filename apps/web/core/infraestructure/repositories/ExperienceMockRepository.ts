import type { Experience } from "../../domain/entities";
import type { ExperienceFilter, ExperienceSortField } from "../../domain/filters";
import type { ExperienceRepository } from "../../domain/repositories/ExperienceRepository";
import { experiencesSeed } from "../mock/data";
import { MockRepository } from "../mock/MockRepository";

export class ExperienceMockRepository
  extends MockRepository<Experience, ExperienceFilter, ExperienceSortField>
  implements ExperienceRepository
{
  constructor() {
    super(experiencesSeed);
  }

  protected matches(e: Experience, f: ExperienceFilter) {
    return f.current === undefined || e.current === f.current;
  }
}
