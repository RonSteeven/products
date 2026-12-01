import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../users/user.entity.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { IS_PUBLIC_KEY, ROLES_KEY } from './decorators.js';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Guard global de permisos (corre después de AuthGuard).
 * - Con @Roles(...): solo esos roles.
 * - Sin @Roles: consultas (GET) para cualquier rol; crear/editar/eliminar solo admin.
 * Ojo: GET /products/:id/delete elimina, por eso debe declarar @Roles('admin').
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const role = request.user?.role;
    if (!role) throw new ForbiddenException('No tienes permisos para esta acción');

    const required =
      this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets) ??
      (READ_METHODS.has(request.method) ? undefined : (['admin'] as Role[]));

    if (required && !required.includes(role)) {
      throw new ForbiddenException(
        `El rol ${role} no tiene permisos para esta acción`,
      );
    }
    return true;
  }
}
