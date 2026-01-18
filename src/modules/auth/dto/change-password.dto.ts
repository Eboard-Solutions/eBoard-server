import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @ApiProperty({ description: 'Current password of the user' })
  @IsNotEmpty()
  currentPassword: string;

  @IsString()
  @ApiProperty({ description: 'New password for the user' })
  @IsNotEmpty()
  @MinLength(8, { message: 'New password must be at least 8 characters long' })
  newPassword: string;
}
