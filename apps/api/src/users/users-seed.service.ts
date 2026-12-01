import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { type Role, User } from './user.entity.js';

/** Usuarios iniciales definidos en el enunciado de la prueba (HU-01 / HU-03). */
export const SEED_USERS: readonly { username: string; password: string; role: Role }[] = [
  { username: 'admin@prueba.local', password: 'Admin123!', role: 'admin' },
  { username: 'manager@prueba.local', password: 'Manager123!', role: 'manager' },
];

export interface UsersSeedSummary {
  inserted: string[];
  existing: string[];
  total: number;
}

@Injectable()
export class UsersSeedService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  /**
   * Idempotente: crea solo los usuarios que no existen. Si un usuario ya
   * existe no se toca (no se resetea una contraseña que alguien cambió).
   */
  async seed(): Promise<UsersSeedSummary> {
    const inserted: string[] = [];
    const existing: string[] = [];

    for (const seed of SEED_USERS) {
      const result = await this.users
        .createQueryBuilder()
        .insert()
        .into(User)
        .values({ username: seed.username, password: seed.password, role: seed.role })
        .orIgnore()
        .returning(['id'])
        .execute();
      (result.raw.length > 0 ? inserted : existing).push(seed.username);
    }

    return { inserted, existing, total: await this.users.count() };
  }
}
