import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsObject,
  MaxLength,
} from 'class-validator';

export class CreateCustomRoleDto {
  @ApiProperty({ example: 'Finance Manager' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  roleName: string;

  @ApiProperty({ example: 'Manages financial documents and reports' })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: {
      meetings: { create: false, read: true, update: false, delete: false },
      documents: { create: true, read: true, update: true, delete: false },
      users: { create: false, read: true, update: false, delete: false },
    },
  })
  @IsObject()
  @IsOptional()
  permissions?: any;
}
