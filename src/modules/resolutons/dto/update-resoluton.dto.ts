import { PartialType } from '@nestjs/swagger';
import { CreateResolutonDto } from './create-resoluton.dto';

export class UpdateResolutonDto extends PartialType(CreateResolutonDto) {}
