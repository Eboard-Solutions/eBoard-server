import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsInt,
  IsUUID,
  IsBoolean,
  IsDateString,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { eNOTE_TYPE } from 'src/common/enums/meeting.enum';

class VotingDetailsDto {
  @ApiProperty({ example: 'Should we approve the budget?' })
  @IsString()
  @IsNotEmpty()
  question: string;

  @ApiProperty({ example: 8 })
  @IsInt()
  inFavor: number;

  @ApiProperty({ example: 2 })
  @IsInt()
  against: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  abstain: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  isPassed: boolean;
}

class ActionItemDetailsDto {
  @ApiProperty({ example: 'Prepare Q1 financial report' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    example: [{ userId: 'uuid', name: 'John Doe' }],
  })
  @IsArray()
  assignedTo: { userId: string; name: string }[];

  @ApiProperty({ example: '2026-03-15', required: false })
  @IsDateString()
  @IsOptional()
  dueDate?: Date;

  @ApiProperty({ example: 'high', enum: ['low', 'medium', 'high'] })
  @IsString()
  priority: 'low' | 'medium' | 'high';
}

export class CreateMinuteItemDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  orderIndex: number;

  @ApiProperty({
    enum: eNOTE_TYPE,
    example: eNOTE_TYPE.GENERAL,
  })
  @IsEnum(eNOTE_TYPE)
  type: eNOTE_TYPE;

  @ApiProperty({ example: 'Financial Report Discussion' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 'The board discussed the Q4 financial performance...',
  })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({ example: 'agenda-item-uuid', required: false })
  @IsUUID()
  @IsOptional()
  agendaItemId?: string;

  @ApiProperty({ example: '2026-02-18T10:30:00Z', required: false })
  @IsDateString()
  @IsOptional()
  timestamp?: Date;

  @ApiProperty({ type: VotingDetailsDto, required: false })
  @ValidateNested()
  @Type(() => VotingDetailsDto)
  @IsOptional()
  votingDetails?: VotingDetailsDto;

  @ApiProperty({ type: ActionItemDetailsDto, required: false })
  @ValidateNested()
  @Type(() => ActionItemDetailsDto)
  @IsOptional()
  actionItemDetails?: ActionItemDetailsDto;
}
