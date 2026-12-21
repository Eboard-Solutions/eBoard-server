import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  IsBoolean,
  IsArray,
  IsDateString,
  Matches,
} from 'class-validator';
import { eROLE } from 'src/common/enums/role.enums';
export class CreateUserDto {
  @ApiProperty({ example: 'John' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'johnDoe@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: eROLE.ORG_ADMIN })
  @IsEnum(eROLE)
  role: eROLE;

  @ApiProperty({ example: 'Software Engineer' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ example: 'Chairperson', description: 'Board governance position' })
  @IsOptional()
  @IsString()
  boardPosition?: string;

  @ApiProperty({ example: true, description: 'Whether this member can vote on resolutions' })
  @IsOptional()
  @IsBoolean()
  hasVotingRights?: boolean;

  @ApiProperty({ example: ['Finance', 'Audit'], description: 'Committee assignments' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  committees?: string[];

  @ApiProperty({ example: '2024-01-01', description: 'Board term start date' })
  @IsOptional()
  @IsDateString()
  termStart?: string;

  @ApiProperty({ example: '2026-12-31', description: 'Board term end date' })
  @IsOptional()
  @IsDateString()
  termEnd?: string;

  @ApiProperty({ example: '+254712345678', description: 'E.164 format phone number' })
  @IsOptional()
  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'phoneNumber must be in E.164 format (e.g. +254712345678)' })
  phoneNumber?: string;

  @ApiProperty({ example: 'http://example.com/profile.jpg' })
  @IsOptional()
  @IsString()
  profilePictureUrl?: string;
}
