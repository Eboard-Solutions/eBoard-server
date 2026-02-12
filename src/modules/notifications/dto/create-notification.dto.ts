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
