import { Controller, Patch, UseGuards, Param, Body } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { eROLE } from 'src/common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { AtGuard, RolesGuard } from '../auth/guards';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { ApproveOrganisationDto } from '../organisations/dto/approve-organisation.dto';
import { OrganisationsService } from '../organisations/organisations.service';

@ApiBearerAuth('access-token')
@Roles(eROLE.SUPER_ADMIN)
@UseGuards(RolesGuard, AtGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly organisationService: OrganisationsService) {}

  //get users in organisation

  //get all organisation admins

  //suspend orgnanisation

  //reactivate organisation

  //approve organisation
  @Patch('organisations/:id/approve')
  async approveOrganisation(
    @GetUser('userId') superAdminId: string,
    @Param('id') organisationId: string,
    @Body() dto: ApproveOrganisationDto,
  ) {
    return this.organisationService.approveOrganisation(
      superAdminId,
      organisationId,
      dto,
    );
  }
}
