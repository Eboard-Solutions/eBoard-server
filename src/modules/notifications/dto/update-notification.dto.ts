import { PartialType, ApiProperty } from '@nestjs/swagger';
import { CreateNotificationDto } from './create-notification.dto';
import { IsBoolean, IsOptional, IsNumber } from 'class-validator';

export class UpdateNotificationDto extends PartialType(CreateNotificationDto) {
  @ApiProperty({ 
    example: true, 
    description: 'Mark the notification as read', 
    required: false 
  })
  @IsOptional()
  @IsBoolean()
  isRead?: boolean;

  @ApiProperty({ 
    example: false, 
    description: 'Pin or unpin the notification', 
    required: false 
  })
  @IsOptional()
  @IsBoolean()
  isFlagged?: boolean;

  @ApiProperty({ 
    example: 1700000000000, 
    description: 'Expiration timestamp', 
    required: false, 
    nullable: true 
  })
  @IsOptional()
  @IsNumber()
  expiresAt?: number;
}