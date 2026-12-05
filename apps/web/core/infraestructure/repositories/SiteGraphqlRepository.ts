import type { SiteContent, UpdateSiteContentInput } from "../../domain/entities";
import type { SiteRepository } from "../../domain/repositories/SiteRepository";
import type { GraphqlRequest } from "../graphql/client";
import { SITE_INPUT_FIELDS, siteDocuments } from "../graphql/site";

export class SiteGraphqlRepository implements SiteRepository {
  constructor(private readonly request: GraphqlRequest) {}

  async get(): Promise<SiteContent> {
    const data = await this.request<{ siteContent: SiteContent }>(siteDocuments.get);
    return data.siteContent;
  }

  async update(input: UpdateSiteContentInput): Promise<SiteContent> {
    // Solo los campos que la API admite y sin undefined: GraphQL rechaza los desconocidos.
    const clean = Object.fromEntries(SITE_INPUT_FIELDS.filter((f) => input[f] !== undefined).map((f) => [f, input[f]]));
    const data = await this.request<{ updateSiteContent: SiteContent }>(siteDocuments.update, { input: clean });
    return data.updateSiteContent;
  }
}
