import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';
import { UserStatus } from 'src/common/enums/status.enum';
import { eROLE } from 'src/common/enums/role.enums';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @IsOptional()
  @ApiProperty({ example: UserStatus.ACTIVE, enum: UserStatus })
  @IsEnum(UserStatus)
  status?: UserStatus;

  @IsOptional()
  @ApiProperty({ example: eROLE.BOARD_MEMBER, enum: eROLE })
  @IsEnum(eROLE)
  role?: eROLE;
}
