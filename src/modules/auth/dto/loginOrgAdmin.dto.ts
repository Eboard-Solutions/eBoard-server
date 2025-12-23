import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString } from 'class-validator';

export class LoginOrgAdminDto {
  @ApiProperty({ example: "jane@example.com" })
  @IsEmail()
  @Transform(({ value }: { value: string }) => value?.toLowerCase())
  email: string;

  @ApiProperty({ example: '' })
  @IsString()
  password: string;
}
