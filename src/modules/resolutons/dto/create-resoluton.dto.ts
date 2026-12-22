import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsIn,
  IsUUID,
} from 'class-validator';

export class CreateResolutonDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUUID()
  meetingId?: string;

  @IsDateString()
  votingDeadLine: string;
}

export class CastResolutionVoteDto {
  @IsUUID()
  resolutionId: string;

  @IsIn(['FOR', 'AGAINST', 'ABSTAIN'])
  vote: 'FOR' | 'AGAINST' | 'ABSTAIN';
}
