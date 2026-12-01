import type { Request } from 'express';
import type { Role } from '../users/user.entity.js';

export const JWT_SECRET_HEADER = 'x-jwt-secret';

/** Contenido del JWT. Sin "exp": por requisito el token no expira. */
export interface JwtPayload {
  sub: number;
  username: string;
  role: Role;
}

export interface AuthenticatedUser {
  id: number;
  username: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
