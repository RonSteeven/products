import { BadRequestException, ValidationPipe, type ValidationError } from '@nestjs/common';

/**
 * Cuerpo de los 400 de validación:
 * { statusCode, error, message: string[], errors: { campo: mensaje } }
 * "errors" permite al Front marcar el campo exacto.
 */
export function validationException(errors: Record<string, string>): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message: Object.values(errors),
    errors,
  });
}

function flatten(errors: ValidationError[], prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const error of errors) {
    const field = prefix + error.property;
    const constraints = error.constraints ?? {};
    // Si falta el valor, el mensaje útil es "es obligatorio", no el de formato.
    const message = constraints.isNotEmpty ?? Object.values(constraints)[0];
    if (message) result[field] = message;
    Object.assign(result, flatten(error.children ?? [], `${field}.`));
  }
  return result;
}

export function buildValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    // Descarta campos no declarados (ej. "token", que ya consumió AuthGuard).
    whitelist: true,
    transform: true,
    exceptionFactory: (errors) => validationException(flatten(errors)),
  });
}
