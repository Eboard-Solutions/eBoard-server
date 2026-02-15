import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateMinutesDto {
  @ApiProperty({ example: 'Meeting minutes content...' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({ example: 'Summary of key decisions', required: false })
  @IsString()
  @IsOptional()
  summary?: string;
}

export class UpdateMinutesDto extends CreateMinutesDto {}
