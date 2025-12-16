import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString } from 'class-validator';

export class RegisterOrganisationDto {
  @ApiProperty({ example: 'Acme Corporation' })
  @IsString()
  organisationName: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  adminFirstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  adminLastName: string;

  @ApiProperty({ example: 'john.doe@acme.com' })
  @IsEmail()
  adminEmail: string;
}
