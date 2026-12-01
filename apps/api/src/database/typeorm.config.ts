import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export const DEFAULT_DATABASE_URL =
  'postgresql://prueba:prueba123@localhost:5432/productos_upc';

/** Opciones comunes a la app Nest y a la CLI de TypeORM. El esquema solo cambia por migraciones. */
export function buildTypeOrmOptions(url: string | undefined) {
  return {
    type: 'postgres' as const,
    url: url ?? DEFAULT_DATABASE_URL,
    migrations: [join(here, 'migrations', '*.js')],
    migrationsTableName: 'migrations',
    synchronize: false,
  };
}
