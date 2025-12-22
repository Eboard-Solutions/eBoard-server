import { Transform } from 'class-transformer';
import { IsEmail, IsString } from 'class-validator';

export class LoginOrgAdminDto {
  @IsEmail()
  @Transform(({ value }: { value: string }) => value?.toLowerCase())
  email: string;

  @IsString()
  password: string;
}
