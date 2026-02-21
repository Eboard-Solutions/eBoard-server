import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { eCHECK_IN_METHOD } from 'src/common/enums/meeting.enum';

export class CheckInDto {
  @ApiProperty({ example: 'meeting-uuid' })
  @IsUUID()
  @IsNotEmpty()
  meetingId: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @IsOptional()
  checkInCode?: string;

  @ApiProperty({ enum: eCHECK_IN_METHOD, example: eCHECK_IN_METHOD.QR_CODE })
  @IsEnum(eCHECK_IN_METHOD)
  method: eCHECK_IN_METHOD;
}
