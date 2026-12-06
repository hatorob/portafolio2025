import type { SiteContent, SiteSectionKey } from "../../domain/entities";
import { SITE_SECTION_KEYS } from "../../domain/entities";

/** Campos del registro del sitio que acepta `updateSiteContent`. Los de lectura añaden id y fechas. */
export const SITE_INPUT_FIELDS = [
  "heroKicker", "heroAvailable", "heroAvailabilityLabel", "heroHeadline", "heroHeadlineHighlight", "heroIntro",
  "heroPrimaryCtaLabel", "heroSecondaryCtaLabel", "terminalCommand", "stats", "sections", "footerText",
  "projectCtaTitle", "projectCtaText", "projectCtaLabel",
  "seoTitle", "seoDescription", "ogImageKey", "accent",
] as const satisfies readonly (keyof SiteContent)[];

export const SITE_SECTION_FIELDS = ["visible", "navLabel", "kicker", "title", "titleHighlight", "subtitle"] as const;
export const SITE_STAT_FIELDS = ["value", "label"] as const;

const sectionsSelection = SITE_SECTION_KEYS.map((k: SiteSectionKey) => `${k} { ${SITE_SECTION_FIELDS.join(" ")} }`).join(" ");

const selection = [
  ...SITE_INPUT_FIELDS.map((f) =>
    f === "stats" ? `stats { ${SITE_STAT_FIELDS.join(" ")} }` : f === "sections" ? `sections { ${sectionsSelection} }` : f,
  ),
  "id", "createdAt", "updatedAt",
].join(" ");

/** Son texto plano: contract.test.ts los valida contra apps/api/schema.graphql. */
export const siteDocuments = {
  get: `query SiteContent { siteContent { ${selection} } }`,
  update: `mutation UpdateSiteContent($input: UpdateSiteContentInput!) { updateSiteContent(input: $input) { ${selection} } }`,
};
