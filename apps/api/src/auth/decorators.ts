import { SetMetadata } from '@nestjs/common';
import type { Role } from '@portafolio/shared';

// Por defecto, todo endpoint exige sesión: lo que se olvide declarar queda protegido, no abierto.
// Para abrirlo hay que decirlo: @Public u @OptionalAuth.

export const IS_PUBLIC = 'auth:public';
export const OPTIONAL_AUTH = 'auth:optional';
export const ROLES = 'auth:roles';

/** Sin sesión: login, refresh, logout, health… El token que llegue se ignora. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/**
 * Lectura pública que cambia según quién pregunta (p. ej. el ADMIN ve también lo no publicado).
 * Sin header Authorization pasa como anónimo; con un token inválido o vencido responde 401, para que el cliente
 * renueve la sesión en vez de recibir en silencio menos datos de los que le corresponden.
 */
export const OptionalAuth = () => SetMetadata(OPTIONAL_AUTH, true);

/** Exige que el usuario tenga alguno de estos roles (leído de la base, no del token). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);
