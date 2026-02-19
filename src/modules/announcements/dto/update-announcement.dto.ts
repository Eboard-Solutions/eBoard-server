import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CreateAnnouncementDto } from './create-announcement.dto';
import { IsNumber, IsOptional } from 'class-validator';

export class UpdateAnnouncementDto extends PartialType(CreateAnnouncementDto) {
  @ApiProperty({ 
    example: 1, 
    description: 'The version of the entity for optimistic locking',
    required: false 
  })
  @IsOptional()
  @IsNumber()
  version?: number;
}