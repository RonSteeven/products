import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from './auth.service.js';
import { type AuthenticatedRequest, JWT_SECRET_HEADER } from './auth.types.js';
import { IS_PUBLIC_KEY } from './decorators.js';
import { JwtSecretService } from './jwt-secret.service.js';

/**
 * Guard global: toda ruta requiere token salvo las marcadas con @Public().
 * El token se toma de "Authorization: Bearer" (consultas) o del campo
 * "token" del body (crear, editar y eliminar), según el enunciado.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
    private readonly jwtSecret: JwtSecretService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const secret = this.jwtSecret.resolve(request.headers[JWT_SECRET_HEADER]);

    const token = extractToken(request);
    if (!token) throw new UnauthorizedException('Falta el token de acceso');

    try {
      const payload = await this.authService.verify(token, secret);
      request.user = { id: payload.sub, username: payload.username, role: payload.role };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Token inválido');
    }
    return true;
  }
}

export function extractToken(request: AuthenticatedRequest): string | null {
  const [scheme, value] = request.headers.authorization?.split(' ') ?? [];
  if (scheme?.toLowerCase() === 'bearer' && value) return value;

  const bodyToken: unknown = (request.body as { token?: unknown } | undefined)?.token;
  return typeof bodyToken === 'string' && bodyToken !== '' ? bodyToken : null;
}
