import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { type AuthUser, type LoginInput, loginSchema, type Session } from '@portafolio/shared';
import type { Request, Response } from 'express';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { CurrentUser } from './auth-user.js';
import { AuthService } from './auth.service.js';
import { Public } from './decorators.js';
import { COOKIE_OPTIONS, metaOf, REFRESH_COOKIE, refreshCookie, sendSession } from './session-cookie.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @Public()
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Session> {
    return sendSession(res, await this.auth.login(body, metaOf(req)));
  }

  @Post('refresh')
  @Public()
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<Session> {
    try {
      return sendSession(res, await this.auth.refresh(refreshCookie(req), metaOf(req)));
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE, COOKIE_OPTIONS);
      throw error;
    }
  }

  @Post('logout')
  @Public()
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.auth.logout(refreshCookie(req));
    res.clearCookie(REFRESH_COOKIE, COOKIE_OPTIONS);
  }

  /** Quién soy según el access token. Cualquier sesión válida. */
  @Get('me')
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}
