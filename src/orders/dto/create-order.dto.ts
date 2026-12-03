import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { OrderItemDto } from './order-item.dto';
import { Type } from 'class-transformer';

export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];
  /* @IsNumber()
  @IsPositive()
  totalAmount!: number;

  @IsNumber()
  @IsPositive()
  totalItems!: number;

  @IsEnum(OrderStatusList, {
    // .join(', ') junta los elementos del array con una coma y elimina el error ts
    message: `Possible status values are ${OrderStatusList.join(', ')}`,
  })
  @IsOptional()
  status: OrderStatus = OrderStatus.PENDING; // Aquí se usa correctamente el objeto

  @IsBoolean()
  @IsOptional()
  paid: boolean = false; */
}
