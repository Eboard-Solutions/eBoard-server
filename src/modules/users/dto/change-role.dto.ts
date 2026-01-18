import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { eROLE } from 'src/common/enums/role.enums';

export class ChangeRoleDto {
  @ApiProperty({ example: eROLE.BOARD_MEMBER, enum: eROLE })
  @IsEnum(eROLE)
  @IsNotEmpty()
  role: eROLE;
}
