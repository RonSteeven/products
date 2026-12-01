import { BadRequestException, Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ProductsService } from './products.service.js';

const idPipe = new ParseIntPipe({
  exceptionFactory: () =>
    new BadRequestException('El id del producto debe ser un número entero'),
});

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  /** GET /products · admin y manager. */
  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  /** GET /products/:id · admin y manager. 404 si no existe. */
  @Get(':id')
  findOne(@Param('id', idPipe) id: number) {
    return this.productsService.findOne(id);
  }
}
