import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsNumber,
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

  // FIX 1: Added @IsOptional() so class-validator skips the @IsEnum check
  // when the field is absent. The class-level default (= TaskStatus.TODO)
  // only applies after validation passes it does NOT prevent validation
  // from running on an undefined value, which is why the 400 was thrown.
  @ApiProperty({ enum: TaskStatus, default: TaskStatus.TODO, required: false })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus = TaskStatus.TODO;

  @ApiProperty({
    enum: TaskPriority,
    default: TaskPriority.MEDIUM,
    required: false,
  })
  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority = TaskPriority.MEDIUM;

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

  @ApiProperty({ example: 'Board Resolution', required: false })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({ example: 'Follow up with finance team', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ example: 1715846400000, required: false })
  @IsOptional()
  @IsNumber()
  reminderAt?: number;

  // FIX 2: Removed createdBy entirely from the DTO.
  // The TaskService already sets createdBy: user.userId from the JWT via
  // @GetUser() sending it from the frontend is redundant and the
  // @IsNotEmpty() decorator caused a 400 whenever the frontend omitted it
  // (which it always should, since it's a server-side concern).
  //
  // If you need to keep this field for any reason, change it to:
  //   @IsOptional()
  //   @IsString()
  //   createdBy?: string;
}
