import type { SiteRepository } from "../../../domain/repositories/SiteRepository";

export class GetSiteContent {
  constructor(private siteRepository: SiteRepository) {}

  async execute() {
    return await this.siteRepository.get();
  }
}
