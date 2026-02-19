import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsArray,
} from 'class-validator';

export class CreateMinutesDto {
  @ApiProperty({ example: 'Board Meeting Minutes - Q4 2026' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Summary of key decisions made...', required: false })
  @IsString()
  @IsOptional()
  summary?: string;

  @ApiProperty({ example: 'meeting-uuid' })
  @IsUUID()
  @IsNotEmpty()
  meetingId: string;

  @ApiProperty({
    example: ['user-uuid-1', 'user-uuid-2'],
    required: false,
    description: 'User IDs who can collaborate on editing',
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  collaborators?: string[];
}
