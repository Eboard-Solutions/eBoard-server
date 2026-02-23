import { ApiProperty } from '@nestjs/swagger';
import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class ItemOrderDto {
  @ApiProperty({ example: 'item-uuid' })
  itemId: string;

  @ApiProperty({ example: 1 })
  orderIndex: number;
}

export class ReorderItemsDto {
  @ApiProperty({ type: [ItemOrderDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemOrderDto)
  items: ItemOrderDto[];
}
