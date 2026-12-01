import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { parse } from 'csv-parse/sync';
import { readFile } from 'node:fs/promises';
import { DataSource, type EntityManager, In } from 'typeorm';
import { Category } from '../entities/category.entity.js';
import { ProductImport } from '../entities/product-import.entity.js';
import { Product } from '../entities/product.entity.js';
import { Subcategory } from '../entities/subcategory.entity.js';
import {
  assertHeader,
  type CsvRecord,
  validateRecords,
  type ValidatedRow,
} from './csv-row-validator.js';

interface Counts {
  categories: number;
  subcategories: number;
  products: number;
}

export interface ImportSummary {
  file: string;
  rows: { total: number; valid: number; invalid: number };
  /** Registros nuevos creados en esta ejecución. */
  inserted: Counts;
  /** Registros totales en la base de datos al terminar. */
  totals: Counts;
  invalidRows: { line: number; id: string | null; errors: string[] }[];
}

@Injectable()
export class CatalogImportService {
  private readonly logger = new Logger(CatalogImportService.name);

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * Carga el CSV. Es idempotente:
   * - category / subcategory / product: INSERT ... ON CONFLICT DO NOTHING, así
   *   una segunda ejecución no duplica ni pisa productos editados desde la app.
   * - product_import: upsert por número de línea.
   */
  async importFile(filePath: string): Promise<ImportSummary> {
    const rows = validateRecords(this.parse(await readFile(filePath, 'utf8')));
    const valid = rows.filter((r) => r.product !== null);

    const result = await this.dataSource.transaction(async (manager) => {
      const before = await this.count(manager);
      await this.insertCategories(manager, valid);
      await this.insertSubcategories(manager, valid);
      const productIds = await this.insertProducts(manager, valid);
      await this.upsertImportRows(manager, rows, productIds);
      const after = await this.count(manager);
      return { before, after };
    });

    const summary: ImportSummary = {
      file: filePath,
      rows: { total: rows.length, valid: valid.length, invalid: rows.length - valid.length },
      inserted: {
        categories: result.after.categories - result.before.categories,
        subcategories: result.after.subcategories - result.before.subcategories,
        products: result.after.products - result.before.products,
      },
      totals: result.after,
      invalidRows: rows
        .filter((r) => r.product === null)
        .map((r) => ({ line: r.lineNumber, id: r.values.sourceId, errors: r.errors })),
    };
    this.logger.log(
      `Carga terminada: ${summary.rows.valid} filas válidas, ${summary.rows.invalid} incorrectas`,
    );
    return summary;
  }

  private parse(content: string): CsvRecord[] {
    const parsed = parse(content, {
      bom: true,
      raw: true,
      info: true,
      relax_column_count: true,
      skip_empty_lines: true,
    }) as unknown as { record: string[]; raw: string; info: { lines: number } }[];

    const [header, ...data] = parsed;
    if (!header) throw new Error('El archivo CSV está vacío');
    assertHeader(header.record);

    return data.map((p) => ({
      lineNumber: p.info.lines,
      rawLine: p.raw.replace(/\r?\n$/, ''),
      fields: p.record,
    }));
  }

  private async insertCategories(manager: EntityManager, rows: ValidatedRow[]) {
    const codes = [...new Set(rows.map((r) => r.product!.categoryCode))];
    if (codes.length === 0) return;
    await manager
      .createQueryBuilder()
      .insert()
      .into(Category)
      .values(codes.map((code) => ({ code })))
      .orIgnore()
      .execute();
  }

  private async insertSubcategories(manager: EntityManager, rows: ValidatedRow[]) {
    const byCode = new Map<string, string>();
    for (const r of rows) byCode.set(r.product!.subcategoryCode, r.product!.categoryCode);
    if (byCode.size === 0) return;
    await manager
      .createQueryBuilder()
      .insert()
      .into(Subcategory)
      .values([...byCode].map(([code, categoryCode]) => ({ code, categoryCode })))
      .orIgnore()
      .execute();
  }

  /** Inserta los productos nuevos y devuelve el id de cada UPC del archivo. */
  private async insertProducts(
    manager: EntityManager,
    rows: ValidatedRow[],
  ): Promise<Map<string, number>> {
    if (rows.length === 0) return new Map();
    await manager
      .createQueryBuilder()
      .insert()
      .into(Product)
      .values(rows.map((r) => r.product!))
      .orIgnore()
      .execute();

    const products = await manager.find(Product, {
      select: { id: true, upcCode: true },
      where: { upcCode: In(rows.map((r) => r.product!.upcCode)) },
    });
    return new Map(products.map((p) => [p.upcCode, p.id]));
  }

  private async upsertImportRows(
    manager: EntityManager,
    rows: ValidatedRow[],
    productIds: Map<string, number>,
  ) {
    if (rows.length === 0) return;
    const values = rows.map((r) => ({
      lineNumber: r.lineNumber,
      rawLine: r.rawLine,
      ...r.values,
      isValid: r.product !== null,
      errors: r.errors,
      productId: r.product ? (productIds.get(r.product.upcCode) ?? null) : null,
      importedAt: () => 'now()',
    }));
    await manager
      .createQueryBuilder()
      .insert()
      .into(ProductImport)
      .values(values)
      .orUpdate(
        [
          'raw_line',
          'source_id',
          'upc_description',
          'upc_code',
          'category_code',
          'subcategory_code',
          'date_added',
          'updated_date',
          'added_by',
          'modified_by',
          'is_valid',
          'errors',
          'product_id',
          'imported_at',
        ],
        ['line_number'],
      )
      .execute();
  }

  private async count(manager: EntityManager): Promise<Counts> {
    // Secuencial: dentro de una transacción todas las consultas usan la misma conexión.
    return {
      categories: await manager.count(Category),
      subcategories: await manager.count(Subcategory),
      products: await manager.count(Product),
    };
  }
}
