import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsDate } from 'class-validator';

export class MeetingAttendeeDto {
  @IsBoolean()
  @ApiProperty({ type: 'boolean' })
  attended: boolean;
  @IsDate()
  @ApiProperty({ type: 'string', format: 'date-time' })
  checkedInAt: Date;
}
