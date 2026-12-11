import { Type } from 'class-transformer';
import { IsInt, IsPositive } from 'class-validator';

export class OrderItemDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  bookId!: number;

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  quantity!: number;
}
