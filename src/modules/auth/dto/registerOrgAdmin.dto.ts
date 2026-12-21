import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Matches, MinLength } from 'class-validator';

export class RegisterOrgAdminDto {
  @IsString()
  @MinLength(3)
  @ApiProperty({ example: 'John' })
  firstName: string;
  @IsString()
  @MinLength(3)
  @ApiProperty({ example: 'Smith' })
  lastName: string;

  @ApiProperty({ example: 'johnsmith@example.com' })
  @IsEmail()
  email: string;

  @IsString()
  @ApiProperty({ example: 'TechCorp' })
  organisationName: string;

  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'phoneNumber must be in E.164 format (e.g. +254712345678)' })
  @ApiProperty({ example: '+254712345678', description: 'E.164 format phone number' })
  phoneNumber: string;

  @IsString()
  @MinLength(8)
  // @Matches(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/, {
  //   message:
  //     'Password too weak. It must contain at least 8 characters, including letters and numbers.',
  // })
  @ApiProperty({ example: 'Password123' })
  password: string;
}
