import { IsEmail, IsString, MinLength, Matches } from 'class-validator';

export class RegisterOrgAdminDto {
  @IsString()
  @MinLength(3)
  firstName: string;
  @IsString()
  @MinLength(3)
  lastName: string;
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/, {
    message:
      'Password too weak. It must contain at least 8 characters, including letters and numbers.',
  })
  password: string;
}
