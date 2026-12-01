import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../users/user.entity.js';
import { extractToken } from './auth.guard.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { IS_PUBLIC_KEY, ROLES_KEY } from './decorators.js';
import { RolesGuard } from './roles.guard.js';

function contextFor(
  method: string,
  role: Role | undefined,
  metadata: Record<string, unknown> = {},
): { ctx: ExecutionContext; reflector: Reflector } {
  const handler = () => undefined;
  const reflector = new Reflector();
  vi.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => metadata[key as string]);
  const request = { method, user: role ? { id: 1, username: 'u', role } : undefined };
  const ctx = {
    getHandler: () => handler,
    getClass: () => Object,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { ctx, reflector };
}

describe('RolesGuard', () => {
  it.each(['GET', 'HEAD'])('permite %s a manager', (method) => {
    const { ctx, reflector } = contextFor(method, 'manager');
    expect(new RolesGuard(reflector).canActivate(ctx)).toBe(true);
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('rechaza %s de manager con 403', (method) => {
    const { ctx, reflector } = contextFor(method, 'manager');
    expect(() => new RolesGuard(reflector).canActivate(ctx)).toThrow(ForbiddenException);
  });

  it.each(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])('permite %s a admin', (method) => {
    const { ctx, reflector } = contextFor(method, 'admin');
    expect(new RolesGuard(reflector).canActivate(ctx)).toBe(true);
  });

  it('respeta @Roles("admin") en un GET (ej. GET /products/:id/delete)', () => {
    const meta = { [ROLES_KEY]: ['admin'] };
    const manager = contextFor('GET', 'manager', meta);
    expect(() => new RolesGuard(manager.reflector).canActivate(manager.ctx)).toThrow(
      ForbiddenException,
    );
    const admin = contextFor('GET', 'admin', meta);
    expect(new RolesGuard(admin.reflector).canActivate(admin.ctx)).toBe(true);
  });

  it('deja pasar rutas @Public sin usuario', () => {
    const { ctx, reflector } = contextFor('GET', undefined, { [IS_PUBLIC_KEY]: true });
    expect(new RolesGuard(reflector).canActivate(ctx)).toBe(true);
  });
});

describe('extractToken', () => {
  const req = (headers: Record<string, string>, body?: unknown) =>
    ({ headers, body }) as unknown as AuthenticatedRequest;

  it('lee Authorization: Bearer', () => {
    expect(extractToken(req({ authorization: 'Bearer abc' }))).toBe('abc');
  });

  it('lee el campo token del body', () => {
    expect(extractToken(req({}, { token: 'xyz', upcCode: '1' }))).toBe('xyz');
  });

  it('devuelve null sin token', () => {
    expect(extractToken(req({}, { token: '' }))).toBeNull();
    expect(extractToken(req({ authorization: 'Basic abc' }))).toBeNull();
  });
});
