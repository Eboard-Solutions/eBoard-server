import { ApiProperty } from '@nestjs/swagger';
import {
  IsUUID,
  IsOptional,
  IsBoolean,
  IsInt,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class SessionConfigurationDto {
  @ApiProperty({ example: true, default: true })
  @IsBoolean()
  allowRecording: boolean;

  @ApiProperty({ example: true, default: true })
  @IsBoolean()
  allowScreenShare: boolean;

  @ApiProperty({ example: true, default: true })
  @IsBoolean()
  allowChat: boolean;

  @ApiProperty({ example: 100, default: 100 })
  @IsInt()
  maxParticipants: number;

  @ApiProperty({ example: false, default: false })
  @IsBoolean()
  waitingRoomEnabled: boolean;

  @ApiProperty({ example: false, default: false })
  @IsBoolean()
  muteParticipantsOnEntry: boolean;

  @ApiProperty({ example: false, default: false })
  @IsBoolean()
  requireApprovalToJoin: boolean;
}

export class CreateSessionDto {
  @ApiProperty({ example: 'meeting-uuid' })
  @IsUUID()
  meetingId: string;

  @ApiProperty({ type: SessionConfigurationDto, required: false })
  @ValidateNested()
  @Type(() => SessionConfigurationDto)
  @IsOptional()
  configuration?: SessionConfigurationDto;
}
