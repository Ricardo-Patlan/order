import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OrderStatusList } from '../enum/order.enum';
import { PaginationDto } from '../../common/dto';
import { OrderStatus } from '../../generated/prisma/enums';

export class OrderPaginationDto extends PaginationDto {
  @IsOptional()
  @IsEnum(OrderStatusList, {
    message: `Valid status are ${OrderStatusList.join(', ')}`,
  })
  status?: OrderStatus;

  @IsOptional()
  @IsString()
  userId?: string;
}
