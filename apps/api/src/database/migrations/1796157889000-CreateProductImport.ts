import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Bitácora de la carga del CSV: guarda TODAS las filas del archivo tal como
 * vienen (el CSV es la fuente oficial y no se debe perder ningún registro).
 *
 * - is_valid / errors: las filas incorrectas solo se marcan, no se corrigen.
 * - product_id: producto creado a partir de la fila (solo filas válidas).
 * - line_number: línea física en el archivo; es la llave que hace la carga
 *   idempotente (re-ejecutar actualiza la misma fila, no la duplica).
 * - Los valores se guardan como texto crudo porque pueden ser inválidos.
 */
export class CreateProductImport1796157889000 implements MigrationInterface {
  name = 'CreateProductImport1796157889000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "product_import" (
        "line_number" integer NOT NULL,
        "raw_line" text NOT NULL,
        "source_id" text,
        "upc_description" text,
        "upc_code" text,
        "category_code" text,
        "subcategory_code" text,
        "date_added" text,
        "updated_date" text,
        "added_by" text,
        "modified_by" text,
        "is_valid" boolean NOT NULL,
        "errors" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "product_id" integer,
        "imported_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_product_import" PRIMARY KEY ("line_number"),
        CONSTRAINT "CHK_product_import_errors" CHECK (
          jsonb_typeof("errors") = 'array'
          AND "is_valid" = (jsonb_array_length("errors") = 0)
        ),
        CONSTRAINT "FK_product_import_product" FOREIGN KEY ("product_id")
          REFERENCES "product" ("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_product_import_is_valid" ON "product_import" ("is_valid")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_product_import_product_id" ON "product_import" ("product_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "product_import"`);
  }
}
