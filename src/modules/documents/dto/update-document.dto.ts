import { PartialType } from '@nestjs/swagger';
import { CreateDocumentDto } from './create-document.dto';
import { IsOptional, IsNumber, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateDocumentDto extends PartialType(CreateDocumentDto) {
  @ApiPropertyOptional({
    description:
      'The current version of the document, incremented on file update',
    example: 2,
  })
  @IsNumber()
  @IsOptional()
  version?: number;

  @ApiPropertyOptional({
    description: 'ID of the user performing the update',
    example: 'user-uuid-456',
  })
  @IsString()
  @IsOptional()
  updatedBy?: string;
}
