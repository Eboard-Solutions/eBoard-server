import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsEnum, IsOptional } from 'class-validator';
import { eROLE } from 'src/common/enums/role.enums';

export class AssignRoleDto {
  @ApiProperty({
    example: 'custom',
    enum: ['system', 'custom'],
    description: 'Type of role to assign',
  })
  @IsEnum(['system', 'custom'] as const)
  @IsNotEmpty()
  roleType: 'system' | 'custom';

  @ApiProperty({
    example: 'uuid-of-custom-role',
    description: 'Required if roleType is custom',
    required: false,
  })
  @IsString()
  @IsOptional()
  customRoleId?: string;

  @ApiProperty({
    example: eROLE.BOARD_MEMBER,
    enum: eROLE,
    description: 'Required if roleType is system',
    required: false,
  })
  @IsEnum(eROLE)
  @IsOptional()
  systemRole?: eROLE;
}
