import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ProductInputDto } from './product-input.dto.js';
import { ProductsService } from './products.service.js';

const idPipe = new ParseIntPipe({
  exceptionFactory: () =>
    new BadRequestException('El id del producto debe ser un número entero'),
});

/**
 * Permisos (RolesGuard): GET para admin y manager; el resto solo admin.
 * Token: GET por "Authorization: Bearer"; POST/PUT/PATCH/DELETE en el body.
 */
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', idPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Post()
  create(@Body() input: ProductInputDto, @CurrentUser() user: AuthenticatedUser) {
    return this.productsService.create(input, user);
  }

  @Put(':id')
  replace(
    @Param('id', idPipe) id: number,
    @Body() input: ProductInputDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.update(id, input, user);
  }

  @Patch(':id')
  update(
    @Param('id', idPipe) id: number,
    @Body() input: ProductInputDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.update(id, input, user);
  }

  /** Endpoint del enunciado (enlace en la tabla). Es GET pero elimina: solo admin. */
  @Roles('admin')
  @Get(':id/delete')
  removeViaLink(@Param('id', idPipe) id: number) {
    return this.productsService.remove(id);
  }

  /** Equivalente REST; el Front lo usa para enviar el token en el body. */
  @Delete(':id')
  remove(@Param('id', idPipe) id: number) {
    return this.productsService.remove(id);
  }
}
