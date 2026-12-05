import { z } from 'zod';
import { paginationSchema, searchSchema, skillsSchema, slugSchema, sortDirectionSchema, storageKeySchema } from './common.js';

// Base sin valores por defecto (ver project.ts).
const blogBase = z.object({
  title: z.string().trim().min(1).max(200),
  slug: slugSchema,
  shortDescription: z.string().trim().min(1).max(500),
  content: z.string().min(1).max(100_000),
  coverImageKey: storageKeySchema('blogs').nullish(),
  skills: skillsSchema,
  published: z.boolean(),
  publishedAt: z.iso.datetime().nullish(),
});

export const createBlogSchema = blogBase.extend({
  skills: skillsSchema.default([]),
  published: z.boolean().default(false),
});
export type CreateBlogInput = z.infer<typeof createBlogSchema>;

export const updateBlogSchema = blogBase.partial();
export type UpdateBlogInput = z.infer<typeof updateBlogSchema>;

export const blogFilterSchema = z.object({
  slug: slugSchema.optional(),
  skills: skillsSchema.optional(),
  published: z.boolean().optional(),
  search: searchSchema.optional(),
});
export type BlogFilterInput = z.infer<typeof blogFilterSchema>;

export const BLOG_SORT_FIELDS = ['createdAt', 'publishedAt', 'title'] as const;

export const blogListOptionsSchema = paginationSchema.extend({
  filter: blogFilterSchema.optional(),
  orderBy: z.object({ field: z.enum(BLOG_SORT_FIELDS), direction: sortDirectionSchema }).optional(),
});
export type BlogListOptionsInput = z.infer<typeof blogListOptionsSchema>;
