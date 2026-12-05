import type { Session } from '@portafolio/shared';
import type { CookieOptions, Request, Response } from 'express';
import type { IssuedSession, RequestMeta } from './auth.service.js';

export const REFRESH_COOKIE = 'refresh_token';
// La cookie solo viaja a /api/auth y nunca a otro sitio (SameSite=Strict): el resto de la API usa el header Authorization.
export const COOKIE_OPTIONS: CookieOptions = { httpOnly: true, secure: true, sameSite: 'strict', path: '/api/auth' };

export const metaOf = (req: Request): RequestMeta => ({ ip: req.ip, userAgent: req.headers['user-agent'] });
export const refreshCookie = (req: Request): string | undefined => req.cookies?.[REFRESH_COOKIE];

/** Pone el refresh token en su cookie y devuelve el cuerpo de la respuesta (login y refresh). */
export function sendSession(res: Response, issued: IssuedSession): Session {
  res.cookie(REFRESH_COOKIE, issued.refreshToken, { ...COOKIE_OPTIONS, expires: issued.refreshExpiresAt });
  return issued.session;
}
