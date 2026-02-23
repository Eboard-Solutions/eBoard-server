import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateAgendaDto } from './create-agenda.dto';

export class UpdateAgendaDto extends PartialType(
  OmitType(CreateAgendaDto, ['meetingId'] as const),
) {}
