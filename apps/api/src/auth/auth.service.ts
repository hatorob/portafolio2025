import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthUser, LoginInput, Session } from '@portafolio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AccessTokenPayload } from './guards.js';
import { verifyPassword } from './passwords.js';

// La sesión dura lo mismo desde el login: rotar el refresh token no la alarga.
export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const INVALID_CREDENTIALS = 'Credenciales inválidas';
const INVALID_SESSION = 'Sesión no válida';

export type RequestMeta = { ip?: string; userAgent?: string };
/** Resultado de un login o refresh: el cuerpo de la respuesta y el refresh token para la cookie. */
export type IssuedSession = { session: Session; refreshToken: string; refreshExpiresAt: Date };

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

/** Token opaco de 32 bytes aleatorios; en la base solo se guarda su hash SHA-256. */
export function newOpaqueToken() {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: sha256(token) };
}

const userSelect = { id: true, email: true, role: true } as const;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(input: LoginInput, meta: RequestMeta): Promise<IssuedSession> {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    // Se compara siempre (contra un hash falso si no hay usuario) para que el tiempo de respuesta sea similar.
    const passwordOk = await verifyPassword(user?.passwordHash, input.password);
    if (!user || !passwordOk) {
      // Sin el correo en el log: es un dato personal y no hace falta para investigar.
      this.logger.warn(`Login fallido (${user ? 'contraseña' : 'correo desconocido'}) desde ${meta.ip ?? 'IP desconocida'}`);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return this.startSession({ id: user.id, email: user.email, role: user.role }, meta);
  }

  /**
   * Abre una sesión nueva: refresh token de una familia nueva.
   * shortcut: los refresh tokens vencidos no se purgan; con un solo administrador la tabla casi no crece.
   */
  async startSession(user: AuthUser, meta: RequestMeta): Promise<IssuedSession> {
    const refresh = newOpaqueToken();
    const refreshExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        familyId: randomUUID(),
        tokenHash: refresh.hash,
        expiresAt: refreshExpiresAt,
        ip: meta.ip,
        userAgent: meta.userAgent?.slice(0, 300),
      },
    });
    return { session: await this.session(user), refreshToken: refresh.token, refreshExpiresAt };
  }

  /** Cambia el refresh token por uno nuevo (rotación). Reutilizar uno ya rotado revoca toda la familia. */
  async refresh(token: string | undefined, meta: RequestMeta): Promise<IssuedSession> {
    const current = token
      ? await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: { select: userSelect } } })
      : null;
    if (!current) throw new UnauthorizedException(INVALID_SESSION);

    const now = new Date();
    if (current.revokedAt) {
      // Un token ya rotado que vuelve a aparecer: alguien lo copió. Se cierra la sesión entera.
      if (current.replacedById) await this.revokeFamily(current, meta);
      throw new UnauthorizedException(INVALID_SESSION);
    }
    if (current.expiresAt <= now) throw new UnauthorizedException(INVALID_SESSION);

    const next = newOpaqueToken();
    const nextId = randomUUID();
    const rotated = await this.prisma.$transaction(async (tx) => {
      // Condicional: si dos peticiones rotan el mismo token a la vez, solo una gana; la otra cuenta como reutilización.
      const { count } = await tx.refreshToken.updateMany({
        where: { id: current.id, revokedAt: null },
        data: { revokedAt: now, replacedById: nextId },
      });
      if (count === 0) return false;
      await tx.refreshToken.create({
        data: {
          id: nextId,
          userId: current.userId,
          familyId: current.familyId,
          tokenHash: next.hash,
          expiresAt: current.expiresAt,
          ip: meta.ip,
          userAgent: meta.userAgent?.slice(0, 300),
        },
      });
      return true;
    });
    if (!rotated) {
      await this.revokeFamily(current, meta);
      throw new UnauthorizedException(INVALID_SESSION);
    }
    return { session: await this.session(current.user), refreshToken: next.token, refreshExpiresAt: current.expiresAt };
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    const current = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!current || current.revokedAt) return;
    await this.prisma.refreshToken.update({ where: { id: current.id }, data: { revokedAt: new Date() } });
  }

  private async session(user: AuthUser): Promise<Session> {
    const payload: AccessTokenPayload = { sub: user.id };
    return { accessToken: await this.jwt.signAsync(payload), user: { id: user.id, email: user.email, role: user.role } };
  }

  private async revokeFamily(token: { familyId: string; userId: string }, meta: RequestMeta) {
    await this.prisma.refreshToken.updateMany({ where: { familyId: token.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
    this.logger.warn(`Refresh token reutilizado: se revocó la sesión del usuario ${token.userId} (IP ${meta.ip ?? 'desconocida'})`);
  }
}
