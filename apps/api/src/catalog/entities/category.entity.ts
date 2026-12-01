import { Column, Entity, OneToMany, PrimaryColumn, type Relation } from 'typeorm';
import { Subcategory } from './subcategory.entity.js';

@Entity('category')
export class Category {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  name: string | null;

  @OneToMany(() => Subcategory, (subcategory) => subcategory.category)
  subcategories: Relation<Subcategory[]>;
}
