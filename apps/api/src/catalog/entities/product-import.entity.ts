import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { Product } from './product.entity.js';

/** Una fila del CSV tal como viene, marcada como válida o incorrecta. */
@Entity('product_import')
export class ProductImport {
  @PrimaryColumn({ name: 'line_number', type: 'integer' })
  lineNumber: number;

  @Column({ name: 'raw_line', type: 'text' })
  rawLine: string;

  @Column({ name: 'source_id', type: 'text', nullable: true })
  sourceId: string | null;

  @Column({ name: 'upc_description', type: 'text', nullable: true })
  upcDescription: string | null;

  @Column({ name: 'upc_code', type: 'text', nullable: true })
  upcCode: string | null;

  @Column({ name: 'category_code', type: 'text', nullable: true })
  categoryCode: string | null;

  @Column({ name: 'subcategory_code', type: 'text', nullable: true })
  subcategoryCode: string | null;

  @Column({ name: 'date_added', type: 'text', nullable: true })
  dateAdded: string | null;

  @Column({ name: 'updated_date', type: 'text', nullable: true })
  updatedDate: string | null;

  @Column({ name: 'added_by', type: 'text', nullable: true })
  addedBy: string | null;

  @Column({ name: 'modified_by', type: 'text', nullable: true })
  modifiedBy: string | null;

  @Column({ name: 'is_valid', type: 'boolean' })
  isValid: boolean;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  errors: string[];

  @Column({ name: 'product_id', type: 'integer', nullable: true })
  productId: number | null;

  @ManyToOne(() => Product, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'product_id' })
  product: Relation<Product> | null;

  @Column({ name: 'imported_at', type: 'timestamptz', default: () => 'now()' })
  importedAt: Date;
}
