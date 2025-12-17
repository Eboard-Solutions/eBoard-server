import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
export class SuperAdminLoginDto {
  @IsEmail()
  @ApiProperty({ example: 'superadmin@example.com' })
  email: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'superAdmin@123' })
  password: string;
}
