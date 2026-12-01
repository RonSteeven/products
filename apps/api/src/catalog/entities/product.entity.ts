import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Subcategory } from './subcategory.entity.js';

@Entity('product')
export class Product {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
  id: number;

  /** UPC de 12 dígitos como texto para conservar ceros a la izquierda. */
  @Column({ name: 'upc_code', type: 'char', length: 12, unique: true })
  upcCode: string;

  @Column({ name: 'upc_description', type: 'varchar', length: 255, nullable: true })
  upcDescription: string | null;

  @Column({ name: 'category_code', type: 'varchar', length: 20 })
  categoryCode: string;

  @Column({ name: 'subcategory_code', type: 'varchar', length: 20 })
  subcategoryCode: string;

  /** FK compuesta: la SubCategoría debe pertenecer a la Categoría del producto. */
  @ManyToOne(() => Subcategory, (subcategory) => subcategory.products, {
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn([
    { name: 'category_code', referencedColumnName: 'categoryCode' },
    { name: 'subcategory_code', referencedColumnName: 'code' },
  ])
  subcategory: Relation<Subcategory>;

  @Column({ name: 'date_added', type: 'timestamptz' })
  dateAdded: Date;

  @Column({ name: 'updated_date', type: 'timestamptz' })
  updatedDate: Date;

  @Column({ name: 'added_by', type: 'varchar', length: 100 })
  addedBy: string;

  @Column({ name: 'modified_by', type: 'varchar', length: 100 })
  modifiedBy: string;
}
