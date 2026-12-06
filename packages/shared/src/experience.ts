import { z } from 'zod';
import { paginationSchema, skillsSchema, sortDirectionSchema } from './common.js';

// Base sin valores por defecto (ver project.ts).
const experienceBase = z.object({
  company: z.string().trim().min(1).max(200),
  companyDescription: z.string().trim().min(1).max(1000).nullish(),
  role: z.string().trim().min(1).max(200),
  area: z.string().trim().min(1).max(200).nullish(),
  responsibilities: z.array(z.string().trim().min(1).max(500)).max(50),
  skills: skillsSchema,
  dateInit: z.iso.date(),
  dateEnd: z.iso.date().nullish(),
  current: z.boolean(),
  // Línea de la tarjeta de terminal de la portada: si se muestra y con qué texto (vacío = área o cargo).
  showInTerminal: z.boolean(),
  terminalLabel: z.string().trim().min(1).max(40).nullish(),
});

// shortcut: la regla "fin no anterior al inicio" solo se valida al crear; al editar, el servicio la comprueba
// contra el registro guardado (un update parcial puede traer solo una de las dos fechas).
export const createExperienceSchema = experienceBase
  .extend({
    responsibilities: experienceBase.shape.responsibilities.default([]),
    skills: skillsSchema.default([]),
    current: z.boolean().default(false),
    showInTerminal: z.boolean().default(false),
  })
  .refine((e) => !e.dateEnd || e.dateEnd >= e.dateInit, { path: ['dateEnd'], message: 'no puede ser anterior al inicio' });
export type CreateExperienceInput = z.infer<typeof createExperienceSchema>;

export const updateExperienceSchema = experienceBase.partial();
export type UpdateExperienceInput = z.infer<typeof updateExperienceSchema>;

export const experienceFilterSchema = z.object({
  current: z.boolean().optional(),
});
export type ExperienceFilterInput = z.infer<typeof experienceFilterSchema>;

export const EXPERIENCE_SORT_FIELDS = ['createdAt', 'dateInit', 'dateEnd'] as const;

export const experienceListOptionsSchema = paginationSchema.extend({
  filter: experienceFilterSchema.optional(),
  orderBy: z.object({ field: z.enum(EXPERIENCE_SORT_FIELDS), direction: sortDirectionSchema }).optional(),
});
export type ExperienceListOptionsInput = z.infer<typeof experienceListOptionsSchema>;
