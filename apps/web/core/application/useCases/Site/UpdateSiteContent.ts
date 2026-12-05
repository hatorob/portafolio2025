import type { SiteRepository } from "../../../domain/repositories/SiteRepository";
import type { UpdateSiteContentInput } from "../../../domain/entities";

export class UpdateSiteContent {
  constructor(private siteRepository: SiteRepository) {}

  async execute(data: UpdateSiteContentInput) {
    return await this.siteRepository.update(data);
  }
}
