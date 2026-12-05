import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const ROLES = ['ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

/** Respuesta de login y refresh. El refresh token va aparte, en una cookie httpOnly. */
export interface Session {
  accessToken: string;
  user: AuthUser;
}
