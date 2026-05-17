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

  // BUG FIX: previously `@IsEnum({ type: TaskStatus })` — the @IsEnum
  // decorator takes the enum object directly, not a wrapper. With the wrapper
  // it matched against the wrapper's keys (['type']) instead of the enum
  // values, so any real status like 'IN_PROGRESS' was rejected with 400 and
  // the UI showed "Failed to update task".
  //
  // Also: must be declared optional. PartialType(CreateTaskDto) already makes
  // `status` optional via inheritance; redeclaring it as `status: TaskStatus`
  // (non-optional) overrode that and forced every PATCH to include status —
  // which broke partial updates (e.g. just changing the title).
  @ApiProperty({
    enum: TaskStatus,
    required: false,
    description: 'Status of the task',
  })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;
}
