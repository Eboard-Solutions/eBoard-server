import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsUrl,
  IsArray,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentAccessLevel } from '../../../common/enums/document-access-level.enum';

export class CreateDocumentDto {
  @ApiProperty({ example: 'Annual Budget 2026' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({ example: 'finance-folder-uuid' })
  @IsString()
  @IsOptional()
  folderId?: string;

  @ApiPropertyOptional({ example: 'meeting-uuid' })
  @IsString()
  @IsOptional()
  meetingId?: string;

  @ApiPropertyOptional({ example: 'CONFIDENTIAL', enum: ['PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED'] })
  @IsString()
  @IsOptional()
  confidentiality?: string;

  @ApiProperty({ example: ['finance', 'urgent', '2026'] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiProperty({
    enum: DocumentAccessLevel,
    default: DocumentAccessLevel.VIEWER,
  })
  @IsEnum(DocumentAccessLevel)
  @IsOptional()
  accessLevel: DocumentAccessLevel = DocumentAccessLevel.VIEWER;
}
