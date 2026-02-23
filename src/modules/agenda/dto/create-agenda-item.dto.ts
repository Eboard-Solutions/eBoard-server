import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsInt,
  IsUUID,
  ValidateNested,
  IsArray,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { eAGENDA_ITEM_TYPE } from '../../../common/enums/meeting.enum';

class AttachmentDto {
  @ApiProperty({ example: 'attachment-uuid' })
  @IsString()
  id: string;

  @ApiProperty({ example: 'Financial Report Q4.pdf' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'https://storage.example.com/files/report.pdf' })
  @IsString()
  url: string;

  @ApiProperty({ example: 'application/pdf' })
  @IsString()
  type: string;

  @ApiProperty({ example: 2048576 })
  @IsInt()
  size: number;
}

export class CreateAgendaItemDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(0)
  orderIndex: number;

  @ApiProperty({
    enum: eAGENDA_ITEM_TYPE,
    example: eAGENDA_ITEM_TYPE.DISCUSSION,
  })
  @IsEnum(eAGENDA_ITEM_TYPE)
  type: eAGENDA_ITEM_TYPE;

  @ApiProperty({ example: 'Financial Report Review' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Review Q4 financial performance', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    example: 30,
    description: 'Duration in minutes',
    required: false,
  })
  @IsInt()
  @IsOptional()
  duration?: number;

  @ApiProperty({ example: 'user-uuid', required: false })
  @IsUUID()
  @IsOptional()
  presenterId?: string;

  @ApiProperty({ example: 'John Smith (External)', required: false })
  @IsString()
  @IsOptional()
  presenterName?: string;

  @ApiProperty({ type: [AttachmentDto], required: false })
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  @IsArray()
  @IsOptional()
  attachments?: AttachmentDto[];

  @ApiProperty({ example: 'Important notes about this item', required: false })
  @IsString()
  @IsOptional()
  notes?: string;
}
