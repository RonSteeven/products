import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../catalog/entities/category.entity.js';
import { Subcategory } from '../catalog/entities/subcategory.entity.js';

/** Consulta de solo lectura para llenar las listas del formulario. */
@Controller('categories')
export class CategoriesController {
  constructor(
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Subcategory) private readonly subcategories: Repository<Subcategory>,
  ) {}

  @Get()
  async findAll() {
    const categories = await this.categories.find({ order: { code: 'ASC' } });
    return categories.map((c) => ({ code: c.code, name: c.name }));
  }

  @Get(':categoryCode/subcategories')
  async findSubcategories(@Param('categoryCode') categoryCode: string) {
    if (!(await this.categories.existsBy({ code: categoryCode }))) {
      throw new NotFoundException(`La categoría ${categoryCode} no existe`);
    }
    const subcategories = await this.subcategories.find({
      where: { categoryCode },
      order: { code: 'ASC' },
    });
    return subcategories.map((s) => ({
      code: s.code,
      categoryCode: s.categoryCode,
      name: s.name,
    }));
  }
}
