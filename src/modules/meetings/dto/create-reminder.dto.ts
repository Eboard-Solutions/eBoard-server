import { ApiProperty } from '@nestjs/swagger';
import {
  IsUUID,
  IsEnum,
  IsInt,
  IsString,
  IsOptional,
  IsArray,
} from 'class-validator';
import { eREMINDER_TYPE } from 'src/common/enums/meeting.enum';

export class CreateReminderDto {
  @ApiProperty({ example: 'meeting-uuid' })
  @IsUUID()
  meetingId: string;

  @ApiProperty({
    example: [eREMINDER_TYPE.EMAIL, eREMINDER_TYPE.IN_APP],
    enum: eREMINDER_TYPE,
    isArray: true,
  })
  @IsArray()
  @IsEnum(eREMINDER_TYPE, { each: true })
  types: eREMINDER_TYPE[];

  @ApiProperty({ example: 30, description: 'Minutes before meeting' })
  @IsInt()
  minutesBefore: number;

  @ApiProperty({ example: "Don't forget the board meeting!", required: false })
  @IsString()
  @IsOptional()
  customMessage?: string;

  @ApiProperty({
    example: ['user-uuid-1', 'user-uuid-2'],
    required: false,
    description: 'Specific users to remind. If empty, remind all attendees',
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  userIds?: string[];
}
