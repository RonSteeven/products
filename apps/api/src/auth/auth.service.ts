import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity.js';
import type { JwtPayload } from './auth.types.js';
import { safeEqual } from './jwt-secret.service.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Valida credenciales y devuelve un JWT HS256 sin expiración con el rol.
   * Los mensajes distinguen usuario inexistente y contraseña incorrecta por
   * requisito (HU-03 criterio 2).
   */
  async login(
    username: string,
    password: string,
    secret: string,
  ): Promise<{ accessToken: string }> {
    const user = await this.users.findOne({
      where: { username: username.trim().toLowerCase() },
      select: { id: true, username: true, role: true, password: true },
    });
    if (!user) throw new UnauthorizedException('El usuario no existe');
    if (!safeEqual(password, user.password)) {
      throw new UnauthorizedException('La contraseña es incorrecta');
    }

    const payload: JwtPayload = { sub: user.id, username: user.username, role: user.role };
    const accessToken = await this.jwt.signAsync(payload, { secret, algorithm: 'HS256' });
    return { accessToken };
  }

  /** Verifica firma HS256 (solo ese algoritmo) y la forma del payload. */
  async verify(token: string, secret: string): Promise<JwtPayload> {
    const payload = await this.jwt.verifyAsync<JwtPayload>(token, {
      secret,
      algorithms: ['HS256'],
    });
    if (
      typeof payload.sub !== 'number' ||
      typeof payload.username !== 'string' ||
      (payload.role !== 'admin' && payload.role !== 'manager')
    ) {
      throw new UnauthorizedException('Token con contenido inválido');
    }
    return payload;
  }
}
