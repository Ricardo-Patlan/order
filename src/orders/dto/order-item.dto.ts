/* import { Type } from 'class-transformer';
import { IsNumber, IsPositive } from 'class-validator';

export class OrderItemDto {
  @IsNumber()
  @IsPositive()
  productId!: number;
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  quantity!: number;
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  price!: number;
}
 */

import { Type } from 'class-transformer';
import { IsInt, IsPositive } from 'class-validator';

export class OrderItemDto {
  // Id del producto: entero positivo (coincide con `productId Int` en Prisma).
  // @Type convierte el valor a número antes de validar, por si llega como string.
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  productId!: number;

  // Cantidad: entero mayor a 0. Evita cantidades negativas, en cero o decimales,
  // que alterarían el total de la orden.
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  quantity!: number;

  // `price` se eliminó a propósito: el precio lo obtiene el servidor desde el
  // microservicio de productos, nunca se confía en el valor del cliente.
}
