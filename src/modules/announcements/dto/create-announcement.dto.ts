import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
  IsNumber,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  Audience,
  AudienceType,
} from '../../../common/enums/announcement-audience.enum';

export class CreateAnnouncementDto {
  @ApiProperty({ example: 'Annual Board Meeting' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'The meeting will held on the 20th of December.' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  isPinned: boolean = false;

  @ApiProperty({
    example: { type: AudienceType.ALL },
    description: 'The target audience for this announcement',
  })
  @IsNotEmpty()
  @IsObject()
  audience: Audience;

  @ApiProperty({ example: 'publisher-uuid' })
  @IsString()
  @IsNotEmpty()
  publishedBy: string;

  @ApiProperty({ example: 'John Doe', required: false })
  @IsOptional()
  @IsString()
  publishedByName?: string;

  @ApiProperty({ example: 1715846400000, required: false })
  @IsOptional()
  @IsNumber()
  publishedAt?: number;

  @ApiProperty({ example: 1715932800000, required: false })
  @IsOptional()
  @IsNumber()
  expiresAt?: number;
}
