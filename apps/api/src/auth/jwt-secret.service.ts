import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * El Front envía el JWT_SECRET en el header X-Jwt-Secret en cada request.
 *
 * Decisión de seguridad: la API NO firma ni valida con cualquier secreto que
 * reciba. Si lo hiciera, cualquiera podría elegir un secreto, firmar su propio
 * token con rol admin y la API lo aceptaría. El header es obligatorio, pero
 * solo se acepta si coincide con el JWT_SECRET configurado en la API; ese es
 * el secreto con el que se firma y valida.
 */
@Injectable()
export class JwtSecretService {
  private readonly secret: string;

  constructor(config: ConfigService) {
    const secret = config.get<string>('JWT_SECRET');
    if (!secret) throw new Error('Falta la variable de entorno JWT_SECRET');
    this.secret = secret;
  }

  /** Devuelve el secreto para firmar/validar o lanza 401. */
  resolve(headerValue: string | string[] | undefined): string {
    if (typeof headerValue !== 'string' || headerValue === '') {
      throw new UnauthorizedException('Falta el header X-Jwt-Secret');
    }
    if (!safeEqual(headerValue, this.secret)) {
      throw new UnauthorizedException('El header X-Jwt-Secret no es válido');
    }
    return this.secret;
  }
}

/** Comparación en tiempo constante (los hash igualan la longitud). */
export function safeEqual(a: string, b: string): boolean {
  const digest = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}
