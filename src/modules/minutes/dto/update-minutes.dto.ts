import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateMinutesDto } from './create-minutes.dto';

export class UpdateMinuteDto extends PartialType(
  OmitType(CreateMinutesDto, ['meetingId'] as const),
) {}
