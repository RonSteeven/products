import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Public } from '../auth/decorators.js';

const DB_TIMEOUT_MS = 3000;

/**
 * GET /health (HU-E2) · público, sin token ni X-Jwt-Secret.
 * 200 solo si la base de datos responde a "SELECT 1"; si no, 503.
 */
@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Public()
  @Get()
  async check() {
    try {
      await this.pingDatabase();
    } catch (error) {
      throw new ServiceUnavailableException({
        status: 'error',
        api: 'up',
        database: 'down',
        detail: describe(error),
      });
    }
    return { status: 'ok', api: 'up', database: 'up' };
  }

  private async pingDatabase(): Promise<void> {
    // El timeout evita que el healthcheck quede colgado si la BD no responde.
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`La base de datos no respondió en ${DB_TIMEOUT_MS} ms`)),
        DB_TIMEOUT_MS,
      );
    });
    try {
      await Promise.race([this.dataSource.query('SELECT 1'), timeout]);
    } finally {
      clearTimeout(timer);
    }
  }
}

/** Los errores de conexión de pg (AggregateError) a veces no traen mensaje. */
function describe(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const code = (error as { code?: unknown }).code;
  const inner = error instanceof AggregateError ? error.errors[0] : undefined;
  const innerMessage = inner instanceof Error ? inner.message : undefined;
  return error.message || innerMessage || (typeof code === 'string' ? code : error.name);
}
