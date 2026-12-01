import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { Category } from '../catalog/entities/category.entity.js';
import { Product } from '../catalog/entities/product.entity.js';
import { Subcategory } from '../catalog/entities/subcategory.entity.js';
import { hasValidUpcCheckDigit, parseIsoUtc } from '../catalog/import/csv-row-validator.js';
import { validationException } from '../common/validation.js';
import type { ProductInputDto } from './product-input.dto.js';
import { type ProductResponse, toProductResponse } from './product-response.js';

type ProductValues = Omit<Product, 'id' | 'subcategory'>;

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Subcategory) private readonly subcategories: Repository<Subcategory>,
  ) {}

  async findAll(): Promise<ProductResponse[]> {
    const products = await this.products.find({ order: { id: 'ASC' } });
    return products.map(toProductResponse);
  }

  async findOne(id: number): Promise<ProductResponse> {
    return toProductResponse(await this.getOrFail(id));
  }

  async create(input: ProductInputDto, user: AuthenticatedUser): Promise<ProductResponse> {
    const now = new Date();
    const values = await this.validate(input, {
      dateAdded: now,
      addedBy: user.username,
      updatedDate: now,
      modifiedBy: user.username,
    });
    await this.assertUpcAvailable(values.upcCode);
    const saved = await this.products.save(this.products.create(values));
    return toProductResponse(saved);
  }

  /** PUT y PATCH: upcCode, categoryCode y subCategoryCode siempre obligatorios. */
  async update(
    id: number,
    input: ProductInputDto,
    user: AuthenticatedUser,
  ): Promise<ProductResponse> {
    const current = await this.getOrFail(id);
    const values = await this.validate(input, {
      dateAdded: current.dateAdded,
      addedBy: current.addedBy,
      updatedDate: new Date(),
      modifiedBy: user.username,
    });
    await this.assertUpcAvailable(values.upcCode, id);
    const saved = await this.products.save(this.products.merge(current, values));
    return toProductResponse(saved);
  }

  async remove(id: number): Promise<ProductResponse> {
    const product = await this.getOrFail(id);
    const response = toProductResponse(product);
    await this.products.delete({ id });
    return response;
  }

  private async getOrFail(id: number): Promise<Product> {
    const product = await this.products.findOneBy({ id });
    if (!product) throw new NotFoundException(`El producto con id ${id} no existe`);
    return product;
  }

  /** Reglas de negocio; los formatos básicos ya los validó el DTO. */
  private async validate(
    input: ProductInputDto,
    defaults: Pick<ProductValues, 'dateAdded' | 'addedBy' | 'updatedDate' | 'modifiedBy'>,
  ): Promise<ProductValues> {
    const errors: Record<string, string> = {};

    if (!hasValidUpcCheckDigit(input.upcCode)) {
      errors.upcCode = 'upcCode tiene un dígito verificador inválido';
    }

    const dateAdded = input.dateAdded ? parseIsoUtc(input.dateAdded) : defaults.dateAdded;
    const updatedDate = input.updatedDate ? parseIsoUtc(input.updatedDate) : defaults.updatedDate;
    if (!dateAdded) errors.dateAdded = 'dateAdded no es una fecha válida';
    if (!updatedDate) errors.updatedDate = 'updatedDate no es una fecha válida';
    if (dateAdded && updatedDate && updatedDate < dateAdded) {
      errors.updatedDate = 'updatedDate no puede ser anterior a dateAdded';
    }

    const categoryExists = await this.categories.existsBy({ code: input.categoryCode });
    if (!categoryExists) {
      errors.categoryCode = `La categoría ${input.categoryCode} no existe`;
    } else {
      const subcategory = await this.subcategories.findOneBy({ code: input.subCategoryCode });
      if (!subcategory) {
        errors.subCategoryCode = `La subcategoría ${input.subCategoryCode} no existe`;
      } else if (subcategory.categoryCode !== input.categoryCode) {
        errors.subCategoryCode = `La subcategoría ${input.subCategoryCode} no pertenece a la categoría ${input.categoryCode}`;
      }
    }

    if (Object.keys(errors).length > 0 || !dateAdded || !updatedDate) {
      throw validationException(errors);
    }

    return {
      upcCode: input.upcCode,
      upcDescription: input.upcDescription?.trim() ? input.upcDescription : null,
      categoryCode: input.categoryCode,
      subcategoryCode: input.subCategoryCode,
      dateAdded,
      updatedDate,
      addedBy: input.addedBy?.trim() ? input.addedBy : defaults.addedBy,
      modifiedBy: input.modifiedBy?.trim() ? input.modifiedBy : defaults.modifiedBy,
    };
  }

  private async assertUpcAvailable(upcCode: string, exceptId?: number): Promise<void> {
    const taken = await this.products.existsBy({
      upcCode,
      ...(exceptId === undefined ? {} : { id: Not(exceptId) }),
    });
    if (taken) {
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: [`El UpcCode ${upcCode} ya existe en el catálogo`],
        errors: { upcCode: `El UpcCode ${upcCode} ya existe en el catálogo` },
      });
    }
  }
}
