import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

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

  @ApiProperty({ example: '+1-800-555-1234' })
  @IsString()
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
