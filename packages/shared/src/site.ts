import { z } from 'zod';
import { storageKeySchema } from './common.js';

/** Acentos permitidos del tema (contraste verificado sobre las superficies oscuras). */
export const ACCENTS = ['#2DD4F0', '#3DDC97', '#8B7CF6', '#F5B748'] as const;
export const accentSchema = z.enum(ACCENTS);

export const SITE_SECTION_KEYS = ['experience', 'projects', 'skills', 'blog', 'contact'] as const;
export type SiteSectionKey = (typeof SITE_SECTION_KEYS)[number];

const text = (max: number) => z.string().trim().min(1).max(max);

export const siteStatSchema = z.object({ value: text(20), label: text(80) });

export const siteSectionSchema = z.object({
  visible: z.boolean(),
  navLabel: text(40),
  kicker: text(80),
  title: text(120),
  /** Parte del título que se resalta con el acento (vacío = ninguna). */
  titleHighlight: z.string().trim().max(120),
  subtitle: z.string().trim().max(400),
});
export type SiteSection = z.infer<typeof siteSectionSchema>;

/** Las cinco secciones, todas obligatorias: la Home siempre sabe qué pintar. */
export const siteSectionsSchema = z.object(
  Object.fromEntries(SITE_SECTION_KEYS.map((k) => [k, siteSectionSchema])) as Record<SiteSectionKey, typeof siteSectionSchema>,
);

// Registro único: no hay "crear". Edición parcial; stats y sections se reemplazan completos.
export const updateSiteContentSchema = z
  .object({
    heroKicker: text(120),
    heroAvailable: z.boolean(),
    heroAvailabilityLabel: text(80),
    heroHeadline: text(200),
    heroHeadlineHighlight: z.string().trim().max(200),
    heroIntro: text(600),
    heroPrimaryCtaLabel: text(40),
    heroSecondaryCtaLabel: text(40),
    terminalCommand: text(80),
    stats: z.array(siteStatSchema).max(4),
    sections: siteSectionsSchema,
    footerText: z.string().trim().max(300),
    // Franja de contacto al pie del detalle de proyecto.
    projectCtaTitle: text(120),
    projectCtaText: z.string().trim().max(300),
    projectCtaLabel: text(40),
    seoTitle: text(70),
    seoDescription: text(200),
    ogImageKey: storageKeySchema('site').nullable(),
    accent: accentSchema,
  })
  .partial();
export type UpdateSiteContentInput = z.infer<typeof updateSiteContentSchema>;

// Grupos de habilidades.
export const skillGroupBase = z.object({
  name: text(60),
  order: z.number().int().min(0).max(1000),
  items: z.array(text(50)).max(40),
});
export const createSkillGroupSchema = skillGroupBase.extend({ order: skillGroupBase.shape.order.default(0), items: skillGroupBase.shape.items.default([]) });
export type CreateSkillGroupInput = z.infer<typeof createSkillGroupSchema>;
export const updateSkillGroupSchema = skillGroupBase.partial();
export type UpdateSkillGroupInput = z.infer<typeof updateSkillGroupSchema>;
