import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID } from 'class-validator';

export class BulkDeleteDto {
  @ApiProperty({ example: ['uuid1', 'uuid2'], description: 'Array of IDs' })
  @IsArray()
  @IsUUID('all', { each: true })
  ids: string[];
}
