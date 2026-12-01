import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const ROLES = ['admin', 'manager'] as const;
export type Role = (typeof ROLES)[number];

@Entity('app_user')
export class User {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
  id: number;

  /** Email en minúsculas. */
  @Column({ type: 'varchar', length: 255, unique: true })
  username: string;

  /**
   * Texto plano por requisito del enunciado (soporte debe poder leerla).
   * select: false para que no salga en consultas por accidente.
   */
  @Column({ type: 'text', select: false })
  password: string;

  @Column({ type: 'varchar', length: 20 })
  role: Role;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
