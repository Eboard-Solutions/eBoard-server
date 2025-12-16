import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { OrganisationsService } from './organisations.service';
import { RegisterOrganisationDto } from './dto/register-organisation.dto';
import { ApproveOrganisationDto } from './dto/approve-organisation.dto';
import { eROLE } from 'src/common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
// import { UpdateOrganisationDto } from './dto/update-organisation.dto';

@Controller('organisations')
export class OrganisationsController {
  constructor(private readonly organisationsService: OrganisationsService) {}

  @Post('register')
  register(@Body() dto: RegisterOrganisationDto) {
    return this.organisationsService.registerOrganisation(dto);
  }

  @Roles(eROLE.SUPER_ADMIN)
  @Patch('organisations/approve')
  approve(@Body() dto: ApproveOrganisationDto) {
    return this.organisationsService.approveOrganisation(dto.organisationId);
  }

  @Get()
  findAll() {
    return this.organisationsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.organisationsService.findOne(+id);
  }

  @Patch(':id')
  // update(
  //   @Param('id') id: string,
  //   @Body() updateOrganisationDto: UpdateOrganisationDto,
  // ) {
  //   return this.organisationsService.update(+id, updateOrganisationDto);
  // }
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.organisationsService.remove(+id);
  }
}
