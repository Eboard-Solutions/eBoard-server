import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsNumber,
  IsUUID,
} from 'class-validator';
import { TaskStatus } from 'src/common/enums/task-status.enum';
import { TaskPriority } from 'src/common/enums/task-priority.enum';

export class CreateTaskDto {
  @ApiProperty({ example: 'Review Financial Statement' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 'Please review the Q3 reports before the next meeting.',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: TaskStatus, default: TaskStatus.TODO })
  @IsEnum(TaskStatus)
  status: TaskStatus = TaskStatus.TODO;

  @ApiProperty({ enum: TaskPriority, default: TaskPriority.MEDIUM })
  @IsEnum(TaskPriority)
  priority: TaskPriority = TaskPriority.MEDIUM;

  @ApiProperty({ example: 'assignee-uuid' })
  @IsString()
  @IsNotEmpty()
  assigneeId: string;

  @ApiProperty({ example: 1715846400000 })
  @IsNumber()
  @IsNotEmpty()
  dueDate: number;

  @ApiProperty({ example: 'meeting-uuid', required: false })
  @IsOptional()
  @IsString()
  meetingId?: string;

  @ApiProperty({ example: 'creator-uuid' })
  @IsString()
  @IsNotEmpty()
  createdBy: string;
}
