import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class StartRecordingDto {
  @ApiProperty({ description: 'Recording title' })
  @IsString()
  title: string;
}

export class UploadRecordingDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  file: Express.Multer.File;
}

export class UpdateRecordingDto {
  @ApiPropertyOptional({ description: 'Recording title' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: 'Is recording public' })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}
