import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';

export class UpdateProfileDto {
  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'John', required: false })
  firstName?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'Doe', required: false })
  lastName?: string;

  @IsEmail()
  @IsOptional()
  @ApiProperty({ example: 'jh@example.com', required: false })
  email?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'Software Engineer', required: false })
  title?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'https://example.com/profile.jpg', required: false })
  profilePictureUrl?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: '+1234567890', required: false })
  phoneNumber?: string;
}
