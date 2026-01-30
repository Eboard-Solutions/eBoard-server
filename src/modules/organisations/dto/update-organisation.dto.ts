import { PartialType } from '@nestjs/swagger';
import { RegisterOrganisationDto } from './register-organisation.dto';

export class UpdateOrganisationDto extends PartialType(
  RegisterOrganisationDto,
) {}
