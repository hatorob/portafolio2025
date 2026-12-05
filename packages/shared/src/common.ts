import { z } from 'zod';

// Piezas reutilizables de los esquemas de entrada.

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'solo minúsculas, números y guiones');

export const skillsSchema = z.array(z.string().trim().min(1).max(50)).max(30);

export const httpUrlSchema = z.url({ protocol: /^https?$/ }).max(2000);

/** Carpetas del volumen de archivos (STORAGE_DIR). */
export const UPLOAD_FOLDERS = ['projects', 'profiles', 'blogs', 'site'] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

/** Extensiones que la API guarda (según el tipo real del archivo, nunca el nombre que manda el usuario). */
export const UPLOAD_EXTENSIONS = ['png', 'jpg', 'webp', 'gif', 'pdf'] as const;

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

/** Clave de un archivo subido, p. ej. `projects/<uuid>.png`. Impide apuntar a rutas ajenas al volumen. */
export const storageKeySchema = (folder: UploadFolder) =>
  z.string().regex(new RegExp(`^${folder}/${UUID}\\.(${UPLOAD_EXTENSIONS.join('|')})$`), 'clave de archivo inválida');

// --- Lectura: orden y paginación (se aplican en la base de datos) ---

export const DEFAULT_LIMIT = 50;
export const MAX_LIMIT = 100;

export const sortDirectionSchema = z.enum(['asc', 'desc']);
export type SortDirection = z.infer<typeof sortDirectionSchema>;

export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(MAX_LIMIT).optional(),
  offset: z.number().int().min(0).optional(),
});

export const searchSchema = z.string().trim().min(1).max(100);
