import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateMinutesDto } from './create-minutes.dto';

export class UpdateMinutesDto extends PartialType(
  OmitType(CreateMinutesDto, ['meetingId'] as const),
) {}
