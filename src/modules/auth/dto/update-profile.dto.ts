import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Matches } from 'class-validator';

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

  @IsOptional()
  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'phoneNumber must be in E.164 format (e.g. +254712345678)' })
  @ApiProperty({ example: '+254712345678', required: false, description: 'E.164 format phone number' })
  phoneNumber?: string;
}
