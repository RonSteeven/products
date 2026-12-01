import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const ISO_MESSAGE = 'debe tener el formato UTC ISO 8601 (ej. 2026-01-15T14:30:00Z)';

/**
 * Cuerpo de POST /products y PUT|PATCH /products/:id.
 * upcCode, categoryCode y subCategoryCode son obligatorios al crear y editar.
 * Los campos de auditoría los envía el formulario (requisito HU-02 #7); si
 * faltan, la API usa la fecha actual y el usuario del token.
 * El campo "token" lo consume AuthGuard y la validación lo descarta.
 */
export class ProductInputDto {
  @IsOptional()
  @IsString({ message: 'upcDescription debe ser texto' })
  @MaxLength(255, { message: 'upcDescription admite máximo 255 caracteres' })
  upcDescription?: string | null;

  @IsNotEmpty({ message: 'upcCode es obligatorio' })
  @Matches(/^[0-9]{12}$/, { message: 'upcCode debe tener exactamente 12 dígitos' })
  upcCode: string;

  @IsNotEmpty({ message: 'categoryCode es obligatorio' })
  @IsString({ message: 'categoryCode debe ser texto' })
  categoryCode: string;

  @IsNotEmpty({ message: 'subCategoryCode es obligatorio' })
  @IsString({ message: 'subCategoryCode debe ser texto' })
  subCategoryCode: string;

  @ValidateIf((_o, v) => v !== undefined && v !== null && v !== '')
  @Matches(ISO_UTC, { message: `dateAdded ${ISO_MESSAGE}` })
  dateAdded?: string;

  @ValidateIf((_o, v) => v !== undefined && v !== null && v !== '')
  @Matches(ISO_UTC, { message: `updatedDate ${ISO_MESSAGE}` })
  updatedDate?: string;

  @IsOptional()
  @IsString({ message: 'addedBy debe ser texto' })
  @MaxLength(100, { message: 'addedBy admite máximo 100 caracteres' })
  addedBy?: string;

  @IsOptional()
  @IsString({ message: 'modifiedBy debe ser texto' })
  @MaxLength(100, { message: 'modifiedBy admite máximo 100 caracteres' })
  modifiedBy?: string;
}
