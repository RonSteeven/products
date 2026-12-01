import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  type Relation,
  Unique,
} from 'typeorm';
import { Category } from './category.entity.js';
import { Product } from './product.entity.js';

@Entity('subcategory')
@Unique('UQ_subcategory_category_code', ['categoryCode', 'code'])
export class Subcategory {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Column({ name: 'category_code', type: 'varchar', length: 20 })
  categoryCode: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  name: string | null;

  @ManyToOne(() => Category, (category) => category.subcategories, {
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'category_code', referencedColumnName: 'code' })
  category: Relation<Category>;

  @OneToMany(() => Product, (product) => product.subcategory)
  products: Relation<Product[]>;
}
