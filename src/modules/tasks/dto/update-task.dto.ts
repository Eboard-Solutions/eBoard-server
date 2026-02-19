import { PartialType } from '@nestjs/mapped-types';
import { CreateTaskDto } from './create-task.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';

export class UpdateTaskDto extends PartialType(CreateTaskDto) {
  @ApiProperty({ 
    example: 1715846400000, 
    required: false, 
    description: 'Timestamp when the task was completed' 
  })
  @IsOptional()
  @IsNumber()
  completedAt?: number;
}