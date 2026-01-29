import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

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

  @IsString()
  @ApiProperty({ example: '+1234567890' })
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
