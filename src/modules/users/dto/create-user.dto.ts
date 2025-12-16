import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  IsEnum,
  IsOptional,
  IsNotEmpty,
} from 'class-validator';
import { eROLE } from 'src/common/enums/role.enums';
export class CreateUserDto {
  @ApiProperty({ example: 'John' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'johnDoe@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'role of the user' })
  @IsEnum(eROLE)
  role: eROLE;

  @ApiProperty({ example: 'Software Engineer' })
  @IsString()
  title?: string;

  @ApiProperty({ example: '123-456-7890' })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiProperty({ example: 'http://example.com/profile.jpg' })
  @IsOptional()
  @IsString()
  profilePictureUrl?: string;
}
