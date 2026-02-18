import { 
    IsString, 
    IsNotEmpty, 
    IsOptional, 
    IsNumber, 
    IsUrl, 
    IsArray, 
    IsEnum 
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentAccessLevel } from 'src/common/enums/document-access-level.enum';

export class CreateDocumentDto {
  @ApiProperty({ example: 'Annual Budget 2026' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'budget_2026.pdf' })
  @IsString()
  @IsNotEmpty()
  fileName: string;

  @ApiProperty({ example: 'https://storage.provider.com/files/budget.pdf' })
 @IsString()
  @IsOptional()
  fileUrl: string;

  @ApiProperty({ example: 'application/pdf' })
  @IsString()
  @IsNotEmpty()
  fileType: string;

  @ApiProperty({ example: 1024576 })
  @IsNumber()
  @IsNotEmpty()
  fileSize: number;

  @ApiPropertyOptional({ example: 'finance-folder-uuid' })
  @IsString()
  @IsOptional()
  folderId?: string;

  @ApiProperty({ example: ['finance', 'urgent', '2026'] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags: string[] = [];

  @ApiProperty({ example: 'user-uuid-123' })
  @IsString()
  @IsNotEmpty()
  uploadedBy: string;

  @ApiPropertyOptional({ example: 'John Doe' })
  @IsString()
  @IsOptional()
  uploadedByName?: string;

  @ApiProperty({ 
    enum: DocumentAccessLevel, 
    default: DocumentAccessLevel.VIEWER 
  })
  @IsEnum(DocumentAccessLevel)
  @IsOptional()
  accessLevel: DocumentAccessLevel = DocumentAccessLevel.VIEWER;
}