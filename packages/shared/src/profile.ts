import { z } from 'zod';
import { httpUrlSchema, skillsSchema, storageKeySchema } from './common.js';

// Las redes vacías llegan como "" desde el formulario del panel.
const socialUrlSchema = httpUrlSchema.or(z.literal(''));

export const mediaSocialSchema = z
  .object({
    github: socialUrlSchema.optional(),
    linkedin: socialUrlSchema.optional(),
    portfolio: socialUrlSchema.optional(),
    facebook: socialUrlSchema.optional(),
    instagram: socialUrlSchema.optional(),
  })
  .strict();
export type MediaSocial = z.infer<typeof mediaSocialSchema>;

// Base sin valores por defecto (ver project.ts).
const profileBase = z.object({
  fullName: z.string().trim().min(1).max(200),
  role: z.string().trim().min(1).max(200),
  bio: z.string().trim().max(5000).nullish(),
  photo: storageKeySchema('profiles').nullish(),
  avatarKey: storageKeySchema('profiles').nullish(),
  email: z.email().nullish(),
  mediaSocial: mediaSocialSchema.nullish(),
  location: z.string().trim().max(200).nullish(),
  skills: skillsSchema,
  /** PDF del currículum. */
  cv: storageKeySchema('profiles').nullish(),
});

export const createProfileSchema = profileBase.extend({ skills: skillsSchema.default([]) });
export type CreateProfileInput = z.infer<typeof createProfileSchema>;

export const updateProfileSchema = profileBase.partial();
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
