import type { SiteContent, UpdateSiteContentInput } from "../../domain/entities";
import type { SiteRepository } from "../../domain/repositories/SiteRepository";
import { siteSeed } from "../mock/site";

/** En memoria: los cambios se pierden al recargar. */
export class SiteMockRepository implements SiteRepository {
  private site: SiteContent = structuredClone(siteSeed);

  async get(): Promise<SiteContent> {
    return structuredClone(this.site);
  }

  async update(data: UpdateSiteContentInput): Promise<SiteContent> {
    this.site = { ...this.site, ...structuredClone(data), updatedAt: new Date().toISOString() };
    return structuredClone(this.site);
  }
}
