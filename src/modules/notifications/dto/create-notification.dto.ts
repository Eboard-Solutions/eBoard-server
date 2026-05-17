import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsNumber,
  IsBoolean,
} from 'class-validator';
import { NotificationCategory } from '../../../common/enums/notification-category.enum';
import { NotificationPriority } from '../../../common/enums/notification-priority.enum';

export class CreateNotificationDto {
  @ApiProperty({ example: 'Meeting Reminder' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'You have a board meeting at 10 AM' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiProperty({
    enum: NotificationCategory,
    default: NotificationCategory.SYSTEM,
  })
  @IsEnum(NotificationCategory)
  category: NotificationCategory = NotificationCategory.SYSTEM;

  @ApiProperty({
    enum: NotificationPriority,
    default: NotificationPriority.NORMAL,
  })
  @IsEnum(NotificationPriority)
  priority: NotificationPriority = NotificationPriority.NORMAL;

  @ApiProperty({
    example: '/dashboard/meetings/123',
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  targetRoute?: string;

  @ApiProperty({ example: 'View Meeting', required: false, nullable: true })
  @IsOptional()
  @IsString()
  actionLabel?: string;

  @ApiProperty({ example: 'Admin User', default: '' })
  @IsString()
  senderName: string = '';

  @ApiProperty({ example: 'sender-uuid', default: '' })
  @IsString()
  senderId: string = '';

  @ApiProperty({ example: 'recipient-uuid' })
  @IsString()
  @IsNotEmpty()
  recipientId: string;

  @IsString()
  type: string;

  @IsString()
  content: string;

  @IsBoolean()
  isRead: boolean;

  @ApiProperty({ required: false, nullable: true })
  @IsOptional()
  @IsString()
  attachmentId?: string;

  @ApiProperty({ example: 'DOCUMENT', required: false, nullable: true })
  @IsOptional()
  @IsString()
  attachmentType?: string;

  @ApiProperty({ example: 1700000000000, required: false, nullable: true })
  @IsOptional()
  @IsNumber()
  expiresAt?: number;
}
