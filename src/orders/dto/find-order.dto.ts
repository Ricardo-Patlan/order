import { IsOptional, IsString, IsUUID } from 'class-validator';

export class FindOrderDto {
  @IsUUID()
  id!: string;

  @IsOptional()
  @IsString()
  userId?: string;
}
