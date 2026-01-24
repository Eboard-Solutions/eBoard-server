import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'KIR001', description: 'Organisation Code' })
  orgCode: string;

  @IsEmail()
  @ApiProperty({ example: 'user@example.com', description: 'User Email' })
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @ApiProperty({ example: 'strongPassword123', description: 'User Password' })
  password: string;
}
