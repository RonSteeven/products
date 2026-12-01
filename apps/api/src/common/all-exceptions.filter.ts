import {
  type ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Response } from 'express';
import { QueryFailedError } from 'typeorm';

interface PgError {
  code?: string;
  detail?: string;
  constraint?: string;
}

/**
 * - HttpException: respuesta estándar de Nest.
 * - Violaciones de llaves en PostgreSQL (carreras entre requests): 409 / 400.
 * - Cualquier otro error: 500 con el mensaje técnico y el detalle, por
 *   requisito (HU-02 #10: "para que soporte lo identifique rápido").
 *   No se expone el stack trace; queda en el log del servidor.
 */
@Catch()
export class AllExceptionsFilter extends BaseExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  override catch(exception: unknown, host: ArgumentsHost): void {
    if (exception instanceof HttpException) {
      super.catch(exception, host);
      return;
    }

    const response = host.switchToHttp().getResponse<Response>();
    const pg = (exception instanceof QueryFailedError ? exception.driverError : {}) as PgError;

    if (pg.code === '23505') {
      response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        error: 'Conflict',
        message: 'El registro ya existe',
        detail: pg.detail,
      });
      return;
    }
    if (pg.code === '23503') {
      response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        message: 'El registro hace referencia a datos que no existen',
        detail: pg.detail,
      });
      return;
    }

    const error = exception instanceof Error ? exception : new Error(String(exception));
    this.logger.error(error.message, error.stack);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: `${error.name}: ${error.message}`,
      detail: pg.detail ?? null,
      code: pg.code ?? null,
    });
  }
}
