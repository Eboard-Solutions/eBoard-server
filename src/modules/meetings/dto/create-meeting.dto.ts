import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsDateString } from 'class-validator';
import {
  eFREQUENCY,
  eMEETING_FORMAT,
  eMEETING_PRIORITY,
  eMEETING_TYPE,
} from 'src/common/enums/meeting.enum';
import { User } from 'src/modules/users/entities/user.entity';
export class CreateMeetingDto {
  @ApiProperty({ description: 'Title of the meeting' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Description of the meeting', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Format of the meeting',
    enum: eMEETING_FORMAT,
    default: eMEETING_FORMAT.ONLINE,
  })
  @IsEnum(eMEETING_FORMAT)
  meetingFormat: eMEETING_FORMAT;

  @ApiProperty({
    description: 'Frequency of the meeting',
    enum: eFREQUENCY,
    default: eFREQUENCY.ONCE,
  })
  @IsEnum(eFREQUENCY)
  meetingFrequency?: eFREQUENCY;

  @IsEnum(eMEETING_TYPE)
  @ApiProperty({
    description: 'Type of the meeting',
    enum: eMEETING_TYPE,
    default: eMEETING_TYPE.REGULAR,
  })
  meetingType?: eMEETING_TYPE;

  @ApiProperty({
    description: 'Priority of the meeting',
    enum: eMEETING_PRIORITY,
    default: eMEETING_PRIORITY.MEDIUM,
  })
  @IsEnum(eMEETING_PRIORITY)
  meetingPriority?: eMEETING_PRIORITY;

  @ApiProperty({ description: 'Location of the meeting', required: false })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ description: 'Online meeting link', required: false })
  @IsOptional()
  @IsString()
  onlineMeetingLink?: string;

  @ApiProperty({ description: 'Date and time of the meeting' })
  @IsDateString()
  date: Date;

  @IsDateString()
  @ApiProperty({
    description: 'Start time of the meeting',
    example: '2023-10-01T10:00:00Z',
  })
  startTime: Date;

  @IsDateString()
  @ApiProperty({
    description: 'End time of the meeting',
    example: '2023-10-01T11:00:00Z',
  })
  endTime: Date;

  @ApiProperty({ description: 'User who created the meeting' })
  @IsString()
  createdByUser: User;

  attendeeIds?: string[];
}
