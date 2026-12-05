import { z } from 'zod';
import { httpUrlSchema, paginationSchema, searchSchema, skillsSchema, slugSchema, sortDirectionSchema, storageKeySchema } from './common.js';

export const PROJECT_TYPES = ['PROFESSIONAL', 'ACADEMIC'] as const;
export const projectTypeSchema = z.enum(PROJECT_TYPES);
export type ProjectType = z.infer<typeof projectTypeSchema>;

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
});

export const createProjectSchema = projectBase.extend({
  skills: skillsSchema.default([]),
  featured: z.boolean().default(false),
  published: z.boolean().default(false),
  priority: z.number().int().min(0).max(10_000).default(0),
});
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
