/**
 * Validación de las filas de data/productos.csv.
 *
 * Regla general: las filas incorrectas NO se corrigen (ni trim, ni mayúsculas,
 * ni reparación de fechas); solo se marcan con la lista de motivos.
 * Los duplicados se resuelven por orden en el archivo: gana la primera
 * ocurrencia válida y las siguientes se marcan como incorrectas.
 */

export const CSV_COLUMNS = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

export interface CsvRecord {
  /** Línea física del archivo (1 = encabezado). */
  lineNumber: number;
  rawLine: string;
  fields: string[];
}

/** Valores crudos de la fila (null si la fila no tiene el número de columnas esperado). */
export interface RawValues {
  sourceId: string | null;
  upcDescription: string | null;
  upcCode: string | null;
  categoryCode: string | null;
  subcategoryCode: string | null;
  dateAdded: string | null;
  updatedDate: string | null;
  addedBy: string | null;
  modifiedBy: string | null;
}

export interface ValidProduct {
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subcategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

export interface ValidatedRow {
  lineNumber: number;
  rawLine: string;
  values: RawValues;
  errors: string[];
  /** Solo presente si la fila es válida. */
  product: ValidProduct | null;
}

const ID_RE = /^[0-9]+$/;
const UPC_RE = /^[0-9]{12}$/;
const CATEGORY_RE = /^[A-Z][A-Z0-9]*$/;
const SUBCATEGORY_RE = /^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*$/;
const ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/** Dígito verificador UPC-A (posiciones impares x3). */
export function hasValidUpcCheckDigit(upc: string): boolean {
  const digits = upc.split('').map(Number);
  const sum = digits
    .slice(0, 11)
    .reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === digits[11];
}

/** Fecha estricta YYYY-MM-DDTHH:mm:ssZ que además exista en el calendario. */
export function parseIsoUtc(value: string): Date | null {
  if (!ISO_UTC_RE.test(value)) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  // 2026-02-30 se convierte en 2026-03-02: lo detectamos comparando de vuelta.
  return date.toISOString().replace('.000Z', 'Z') === value ? date : null;
}

export function assertHeader(fields: string[]): void {
  const ok =
    fields.length === CSV_COLUMNS.length &&
    CSV_COLUMNS.every((col, i) => fields[i] === col);
  if (!ok) {
    throw new Error(
      `Encabezado inesperado en el CSV: "${fields.join(',')}". Se esperaba "${CSV_COLUMNS.join(',')}".`,
    );
  }
}

function toRawValues(fields: string[]): RawValues {
  if (fields.length !== CSV_COLUMNS.length) {
    return {
      sourceId: null,
      upcDescription: null,
      upcCode: null,
      categoryCode: null,
      subcategoryCode: null,
      dateAdded: null,
      updatedDate: null,
      addedBy: null,
      modifiedBy: null,
    };
  }
  const [
    sourceId,
    upcDescription,
    upcCode,
    categoryCode,
    subcategoryCode,
    dateAdded,
    updatedDate,
    addedBy,
    modifiedBy,
  ] = fields;
  return {
    sourceId,
    upcDescription,
    upcCode,
    categoryCode,
    subcategoryCode,
    dateAdded,
    updatedDate,
    addedBy,
    modifiedBy,
  };
}

/** Validaciones que solo dependen de la fila. */
function validateRow(record: CsvRecord): ValidatedRow {
  const values = toRawValues(record.fields);
  const errors: string[] = [];
  const base = { lineNumber: record.lineNumber, rawLine: record.rawLine, values };

  if (record.fields.length !== CSV_COLUMNS.length) {
    errors.push(
      `La fila tiene ${record.fields.length} columnas y se esperaban ${CSV_COLUMNS.length} (posible coma sin comillas)`,
    );
    return { ...base, errors, product: null };
  }

  const v = values as { [K in keyof RawValues]: string };

  for (const [i, field] of record.fields.entries()) {
    if (field !== field.trim()) {
      errors.push(`${CSV_COLUMNS[i]} tiene espacios al inicio o al final`);
    }
  }

  if (!ID_RE.test(v.sourceId)) errors.push(`Id inválido: "${v.sourceId}"`);

  if (v.upcCode === '') {
    errors.push('UpcCode es obligatorio');
  } else if (!UPC_RE.test(v.upcCode)) {
    errors.push(`UpcCode debe tener exactamente 12 dígitos: "${v.upcCode}"`);
  } else if (!hasValidUpcCheckDigit(v.upcCode)) {
    errors.push(`UpcCode con dígito verificador inválido: "${v.upcCode}"`);
  }

  if (v.categoryCode === '') {
    errors.push('CategoryCode es obligatorio');
  } else if (!CATEGORY_RE.test(v.categoryCode)) {
    errors.push(`CategoryCode con formato inválido (se esperan mayúsculas): "${v.categoryCode}"`);
  }

  if (v.subcategoryCode === '') {
    errors.push('SubCategoryCode es obligatorio');
  } else if (!SUBCATEGORY_RE.test(v.subcategoryCode)) {
    errors.push(
      `SubCategoryCode con formato inválido (se esperan mayúsculas): "${v.subcategoryCode}"`,
    );
  }

  const dateAdded = parseIsoUtc(v.dateAdded);
  if (!dateAdded) {
    errors.push(`DateAdded no es una fecha UTC ISO 8601 válida: "${v.dateAdded}"`);
  }
  const updatedDate = parseIsoUtc(v.updatedDate);
  if (!updatedDate) {
    errors.push(`UpdatedDate no es una fecha UTC ISO 8601 válida: "${v.updatedDate}"`);
  }
  if (dateAdded && updatedDate && updatedDate < dateAdded) {
    errors.push('UpdatedDate es anterior a DateAdded');
  }

  if (v.addedBy === '') errors.push('AddedBy es obligatorio');
  if (v.modifiedBy === '') errors.push('ModifiedBy es obligatorio');

  if (errors.length > 0 || !dateAdded || !updatedDate) {
    return { ...base, errors, product: null };
  }

  return {
    ...base,
    errors,
    product: {
      upcCode: v.upcCode,
      upcDescription: v.upcDescription === '' ? null : v.upcDescription,
      categoryCode: v.categoryCode,
      subcategoryCode: v.subcategoryCode,
      dateAdded,
      updatedDate,
      addedBy: v.addedBy,
      modifiedBy: v.modifiedBy,
    },
  };
}

/**
 * Valida todas las filas (sin encabezado) en orden de archivo, incluyendo las
 * reglas entre filas: fila repetida, Id repetido, UpcCode repetido y
 * SubCategoría asignada a más de una Categoría.
 */
export function validateRecords(records: CsvRecord[]): ValidatedRow[] {
  const firstLineByRaw = new Map<string, number>();
  const firstLineById = new Map<string, number>();
  const firstLineByUpc = new Map<string, number>();
  const categoryBySubcategory = new Map<string, { category: string; line: number }>();

  return records.map((record) => {
    const row = validateRow(record);

    const duplicateOf = firstLineByRaw.get(record.rawLine);
    if (duplicateOf === undefined) {
      firstLineByRaw.set(record.rawLine, record.lineNumber);
    } else {
      return invalidate(row, `Fila repetida: idéntica a la línea ${duplicateOf}`);
    }

    const product = row.product;
    if (!product) return row;

    const crossErrors: string[] = [];
    const sourceId = row.values.sourceId as string;

    const idLine = firstLineById.get(sourceId);
    if (idLine !== undefined) crossErrors.push(`Id ${sourceId} repetido (línea ${idLine})`);

    const upcLine = firstLineByUpc.get(product.upcCode);
    if (upcLine !== undefined) {
      crossErrors.push(`UpcCode ${product.upcCode} repetido (línea ${upcLine})`);
    }

    const owner = categoryBySubcategory.get(product.subcategoryCode);
    if (owner && owner.category !== product.categoryCode) {
      crossErrors.push(
        `SubCategoría ${product.subcategoryCode} pertenece a la Categoría ${owner.category} (línea ${owner.line}), no a ${product.categoryCode}`,
      );
    }

    if (crossErrors.length > 0) return invalidate(row, ...crossErrors);

    firstLineById.set(sourceId, row.lineNumber);
    firstLineByUpc.set(product.upcCode, row.lineNumber);
    if (!owner) {
      categoryBySubcategory.set(product.subcategoryCode, {
        category: product.categoryCode,
        line: row.lineNumber,
      });
    }
    return row;
  });
}

function invalidate(row: ValidatedRow, ...errors: string[]): ValidatedRow {
  return { ...row, errors: [...row.errors, ...errors], product: null };
}
