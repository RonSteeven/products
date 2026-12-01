import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DataSource } from 'typeorm';
import { buildTypeOrmOptions } from './typeorm.config.js';

const here = dirname(fileURLToPath(import.meta.url));

// Usa el .env de la raíz del repo si existe (cuando la CLI corre fuera de Nest).
const rootEnv = join(here, '..', '..', '..', '..', '.env');
if (!process.env.DATABASE_URL && existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}

/** DataSource usado por la CLI de TypeORM (migraciones). Corre desde dist/. */
export default new DataSource(buildTypeOrmOptions(process.env.DATABASE_URL));
