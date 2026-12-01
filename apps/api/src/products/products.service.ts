import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../catalog/entities/product.entity.js';
import { type ProductResponse, toProductResponse } from './product-response.js';

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private readonly products: Repository<Product>) {}

  async findAll(): Promise<ProductResponse[]> {
    const products = await this.products.find({ order: { id: 'ASC' } });
    return products.map(toProductResponse);
  }

  async findOne(id: number): Promise<ProductResponse> {
    const product = await this.products.findOneBy({ id });
    if (!product) throw new NotFoundException(`El producto con id ${id} no existe`);
    return toProductResponse(product);
  }
}
