import { BadRequestException, Controller, Get, Headers, Query } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { type AuthenticatedUser, JWT_SECRET_HEADER } from './auth.types.js';
import { CurrentUser, Public } from './decorators.js';
import { JwtSecretService } from './jwt-secret.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtSecret: JwtSecretService,
  ) {}

  /** GET /auth/login?username=...&password=... con header X-Jwt-Secret. */
  @Public()
  @Get('login')
  login(
    @Query('username') username: unknown,
    @Query('password') password: unknown,
    @Headers(JWT_SECRET_HEADER) secretHeader: string | undefined,
  ) {
    const missing = [
      typeof username === 'string' && username.trim() !== '' ? null : 'username',
      typeof password === 'string' && password !== '' ? null : 'password',
    ].filter((f): f is string => f !== null);
    if (missing.length > 0) {
      throw new BadRequestException(`Faltan parámetros obligatorios: ${missing.join(', ')}`);
    }

    const secret = this.jwtSecret.resolve(secretHeader);
    return this.authService.login(username as string, password as string, secret);
  }

  /** Usuario de la sesión actual (útil para el Front). */
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }
}
