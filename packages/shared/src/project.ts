import { z } from 'zod';
import { httpUrlSchema, paginationSchema, searchSchema, skillsSchema, slugSchema, sortDirectionSchema, storageKeySchema } from './common.js';

export const PROJECT_TYPES = ['PROFESSIONAL', 'ACADEMIC'] as const;
export const projectTypeSchema = z.enum(PROJECT_TYPES);
export type ProjectType = z.infer<typeof projectTypeSchema>;

const text = (max: number) => z.string().trim().min(1).max(max);

/** Una imagen de la galería: misma carpeta de archivos que la imagen principal; el texto alternativo es obligatorio (accesibilidad). */
export const projectGalleryItemSchema = z.object({
  imageKey: storageKeySchema('projects'),
  alt: text(200),
  caption: text(200).nullish(),
});
export type ProjectGalleryItem = z.infer<typeof projectGalleryItemSchema>;

// Base sin valores por defecto: de aquí sale la edición parcial. Con defaults, un update sin `published`
// lo pondría en false sin que nadie lo pidiera.
const projectBase = z.object({
  title: z.string().trim().min(1).max(200),
  slug: slugSchema,
  shortDescription: z.string().trim().min(1).max(500),
  imageKey: storageKeySchema('projects').nullish(),
  demoUrl: httpUrlSchema.nullish(),
  repoUrl: httpUrlSchema.nullish(),
  skills: skillsSchema,
  featured: z.boolean(),
  published: z.boolean(),
  publishedAt: z.iso.datetime().nullish(),
  type: projectTypeSchema.nullish(),
  priority: z.number().int().min(0).max(10_000),
  /** Resultado en una línea (p. ej. «-40 % en tiempo de respuesta»); opcional. */
  impact: z.string().trim().min(1).max(200).nullish(),
  adminEmail: z.email().nullish(),
  // Caso de estudio (todo opcional: un proyecto sencillo no lo rellena).
  client: text(120).nullish(),
  role: text(120).nullish(),
  periodStart: z.iso.date().nullish(),
  /** Vacío con `periodStart` = proyecto en curso. */
  periodEnd: z.iso.date().nullish(),
  challenge: text(3000).nullish(),
  contributions: z.array(text(300)).max(12),
  results: z.array(text(200)).max(8),
  /** Ordenada; al editar se reemplaza completa. */
  gallery: z.array(projectGalleryItemSchema).max(12),
});

// shortcut: la regla "fin no anterior al inicio" solo se valida al crear; al editar, el servicio la comprueba
// contra lo guardado (un update parcial puede traer solo una de las dos fechas).
export const createProjectSchema = projectBase
  .extend({
    skills: skillsSchema.default([]),
    featured: z.boolean().default(false),
    published: z.boolean().default(false),
    priority: z.number().int().min(0).max(10_000).default(0),
    contributions: projectBase.shape.contributions.default([]),
    results: projectBase.shape.results.default([]),
    gallery: projectBase.shape.gallery.default([]),
  })
  .refine((p) => !p.periodStart || !p.periodEnd || p.periodEnd >= p.periodStart, { path: ['periodEnd'], message: 'no puede ser anterior al inicio' });
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = projectBase.partial();
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

// Filtros: todos los campos se combinan con AND.
export const projectFilterSchema = z.object({
  type: projectTypeSchema.optional(),
  /** Al menos una de estas tecnologías. */
  skills: skillsSchema.optional(),
  slug: slugSchema.optional(),
  featured: z.boolean().optional(),
  published: z.boolean().optional(),
  /** Texto contenido en el título, sin distinguir mayúsculas. */
  search: searchSchema.optional(),
});
export type ProjectFilterInput = z.infer<typeof projectFilterSchema>;

export const PROJECT_SORT_FIELDS = ['createdAt', 'publishedAt', 'priority', 'title'] as const;

export const projectListOptionsSchema = paginationSchema.extend({
  filter: projectFilterSchema.optional(),
  orderBy: z.object({ field: z.enum(PROJECT_SORT_FIELDS), direction: sortDirectionSchema }).optional(),
});
export type ProjectListOptionsInput = z.infer<typeof projectListOptionsSchema>;
