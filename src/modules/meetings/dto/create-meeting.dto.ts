import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, IsEnum } from 'class-validator';
import { eFREQUENCY, eMEETING_FORMAT } from 'src/common/enums/meeting.enum';
import { User } from 'src/modules/users/entities/user.entity';
export class CreateMeetingDto {
  @ApiProperty({ description: 'Title of the meeting' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Description of the meeting', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Format of the meeting' })
  @IsEnum(eMEETING_FORMAT)
  format: eMEETING_FORMAT;

  @ApiProperty({ description: 'Frequency of the meeting' })
  @IsEnum(eFREQUENCY)
  meetingFrequency: eFREQUENCY;

  @ApiProperty({ description: 'Location of the meeting', required: false })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ description: 'Online meeting link', required: false })
  @IsOptional()
  @IsString()
  onlineMeetingLink?: string;

  @ApiProperty({ description: 'Participants of the meeting' })
  @IsArray()
  @IsString({ each: true })
  participants: string[];

  @ApiProperty({ description: 'User who created the meeting' })
  @IsString()
  createdByUser: User;
}
