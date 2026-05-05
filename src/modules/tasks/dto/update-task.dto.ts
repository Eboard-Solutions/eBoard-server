import { PartialType } from '@nestjs/mapped-types';
import { CreateTaskDto } from './create-task.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional } from 'class-validator';
import {TaskStatus} from '../../../common/enums/task-status.enum';
export class UpdateTaskDto extends PartialType(CreateTaskDto) {
  @ApiProperty({
    example: 1715846400000,
    required: false,
    description: 'Timestamp when the task was completed',
  })
  @IsOptional()
  @IsNumber()
  completedAt?: number;

  @ApiProperty({
    example: 'LOW | MEDIUM | HIGH | URGENT',
    required: false,
    description: 'Priority level of the task',
  })
  @IsOptional()
  @IsEnum({
    type: TaskStatus,
  })
  status: TaskStatus;
}
