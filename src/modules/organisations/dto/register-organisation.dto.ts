import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class RegisterOrganisationDto {
  @ApiProperty({ example: 'Acme Corporation' })
  @IsString()
  organisationName: string;

  @ApiProperty({ example: 'contact@acmecorp.com' })
  @IsEmail()
  OrgEmail: string;

  @IsString()
  @MinLength(10)
  @ApiProperty({ example: 'A leading provider of business solutions.' })
  description?: string;

  @ApiProperty({ example: '123 Main St, Springfield, USA' })
  @IsString()
  address: string;

  @ApiProperty({ example: '+254712345678', description: 'E.164 format phone number' })
  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'phoneNumber must be in E.164 format (e.g. +254712345678)' })
  phoneNumber: string;

  @ApiProperty({ example: 'https://www.acmecorp.com' })
  @IsString()
  @IsOptional()
  websiteUrl?: string;

  @ApiProperty({ example: 'https://www.acmecorp.com/logo.png' })
  @IsString()
  @IsOptional()
  logoUrl?: string;
}
