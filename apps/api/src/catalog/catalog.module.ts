import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from './entities/category.entity.js';
import { ProductImport } from './entities/product-import.entity.js';
import { Product } from './entities/product.entity.js';
import { Subcategory } from './entities/subcategory.entity.js';
import { CatalogImportService } from './import/catalog-import.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Subcategory, Product, ProductImport])],
  providers: [CatalogImportService],
  exports: [CatalogImportService],
})
export class CatalogModule {}
