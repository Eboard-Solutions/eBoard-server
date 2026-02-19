<<<<<<< HEAD
import { ApiProperty } from '@nestjs/swagger';
import { 
  IsString, 
  IsNotEmpty, 
  IsEnum, 
  IsOptional, 
  IsNumber
} from 'class-validator';
import { NotificationCategory } from 'src/common/enums/notification-category.enum';
import { NotificationPriority } from 'src/common/enums/notification-priority.enum';

export class CreateNotificationDto {
  @ApiProperty({ example: 'Meeting Reminder' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'You have a board meeting at 10 AM' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiProperty({ enum: NotificationCategory, default: NotificationCategory.SYSTEM })
  @IsEnum(NotificationCategory)
  category: NotificationCategory = NotificationCategory.SYSTEM;

  @ApiProperty({ enum: NotificationPriority, default: NotificationPriority.NORMAL })
  @IsEnum(NotificationPriority)
  priority: NotificationPriority = NotificationPriority.NORMAL;

  @ApiProperty({ example: '/dashboard/meetings/123', required: false, nullable: true })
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
=======
import { IsBoolean, IsString } from 'class-validator';

export class CreateNotificationDto {
  @IsString()
  userId: string;
  @IsString()
  type: string;

  @IsString()
  content: string;

  @IsBoolean()
  isRead: boolean;
}
>>>>>>> ac5a54a5452337a3968c395ff5f8cd13b56f59e8
