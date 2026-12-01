import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppModule } from './app.module.js';
import { CatalogImportService } from './catalog/import/catalog-import.service.js';
import { UsersSeedService } from './users/users-seed.service.js';

/**
 * Carga inicial del catálogo desde el CSV.
 * Uso: npm run load [-- ruta/al/archivo.csv]   (por defecto data/productos.csv)
 */
async function main() {
  const here = dirname(fileURLToPath(import.meta.url));
  const filePath = process.argv[2]
    ? resolve(process.argv[2])
    : join(here, '..', '..', '..', 'data', 'productos.csv');

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    const summary = await app.get(CatalogImportService).importFile(filePath);

    console.log(`\nArchivo: ${summary.file}`);
    console.log(
      `Filas: ${summary.rows.total} (válidas: ${summary.rows.valid}, incorrectas: ${summary.rows.invalid})\n`,
    );
    console.table({
      Categorías: { nuevas: summary.inserted.categories, total: summary.totals.categories },
      SubCategorías: {
        nuevas: summary.inserted.subcategories,
        total: summary.totals.subcategories,
      },
      Productos: { nuevas: summary.inserted.products, total: summary.totals.products },
    });
    const users = await app.get(UsersSeedService).seed();
    console.log(
      `\nUsuarios: ${users.total} en total` +
        (users.inserted.length ? ` · creados: ${users.inserted.join(', ')}` : '') +
        (users.existing.length ? ` · ya existían: ${users.existing.join(', ')}` : ''),
    );

    if (summary.invalidRows.length > 0) {
      console.log('\nFilas marcadas como incorrectas (tabla product_import):');
      for (const row of summary.invalidRows) {
        console.log(`  línea ${row.line} (Id ${row.id ?? '?'}): ${row.errors.join('; ')}`);
      }
    }
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
