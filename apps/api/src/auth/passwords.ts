import { hash, verify } from '@node-rs/argon2';

// argon2id con los parámetros por defecto de la librería (los recomendados por OWASP: 19 MiB, 2 iteraciones).
export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

// Hash de una contraseña que nadie conoce: se compara contra él cuando el correo no existe,
// para que la respuesta tarde lo mismo y no revele qué correos tienen cuenta.
const DUMMY_HASH = hash('contraseña-ficticia-para-igualar-tiempos');

export async function verifyPassword(passwordHash: string | undefined, password: string): Promise<boolean> {
  try {
    const ok = await verify(passwordHash ?? (await DUMMY_HASH), password);
    return ok && passwordHash !== undefined;
  } catch {
    return false;
  }
}
