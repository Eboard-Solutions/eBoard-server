import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @ApiProperty({ example: 'reset-token-123456' })
  token: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @ApiProperty({ example: 'NewP@ssw0rd' })
  // @Matches(/(?:(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).*)/, {
  //     message: 'Password must contain at least one uppercase letter, one lowercase letter, and one number',
  // })
  newPassword: string;
}
