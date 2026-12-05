import type { SiteContent, UpdateSiteContentInput } from "../entities";

export interface SiteRepository {
  get(): Promise<SiteContent>;
  update(data: UpdateSiteContentInput): Promise<SiteContent>;
}
