import { PartialType } from '@nestjs/swagger';
import { CreateMinuteItemDto } from './create-minute-item.dto';

export class UpdateMinuteItemDto extends PartialType(CreateMinuteItemDto) {}
