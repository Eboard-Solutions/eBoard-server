import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { OrganisationsService } from './organisations.service';
import { RegisterOrganisationDto } from './dto/register-organisation.dto';
import { ApproveOrganisationDto } from './dto/approve-organisation.dto';
import { eROLE } from 'src/common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AtGuard, RolesGuard } from '../auth/guards';
// import { UpdateOrganisationDto } from './dto/update-organisation.dto';

@ApiBearerAuth('access-token')
@Controller('organisations')
@UseGuards(AtGuard, RolesGuard)
export class OrganisationsController {
  constructor(private readonly organisationsService: OrganisationsService) {}

  @Post('register')
  @Roles(eROLE.ORG_ADMIN)
  registerOrganisation(
    @GetUser('userId') userId: string,
    @GetUser() fullUser: any, //for debugging to be removed
    @Body() dto: RegisterOrganisationDto,
  ) {
    //console logs
    console.log('Register org - userId:', userId);
    console.log('Register org - fullUser:', fullUser);

    if (!userId) {
      throw new BadRequestException('User Id not found in token');
    }

    return this.organisationsService.registerOrganisation(userId, dto);
  }

  @Roles(eROLE.SUPER_ADMIN)
  @Patch(':id/approve')
  async approveOrganisation(
    @GetUser('userId') superAdminId: string,
    @Param('id') organisationId: string,
    @Body() dto: ApproveOrganisationDto,
  ) {
    return this.organisationsService.approveOrganisation(
      superAdminId,
      organisationId,
      dto,
    );
  }

  //get pending organisations
  @Get('pending')
  @Roles(eROLE.SUPER_ADMIN)
  async getPendingOrganisations() {
    return this.organisationsService.getPendingOrganisations();
  }

  //get organisation details
  @Get(':id')
  @Roles(eROLE.SUPER_ADMIN)
  async getOrganisation(@Param('id') organisationId: string) {
    return this.organisationsService.getOrganisation(organisationId);
  }

  @Roles(eROLE.SUPER_ADMIN)
  @Get()
  findAll() {
    return this.organisationsService.findAll();
  }

  @Patch(':id')
  // update(
  //   @Param('id') id: string,
  //   @Body() updateOrganisationDto: UpdateOrganisationDto,
  // ) {
  //   return this.organisationsService.update(+id, updateOrganisationDto);
  // }
  @Delete(':id')
  remove(@Param('id') organisationId: string) {
    return this.organisationsService.deleteOrganisation(organisationId);
  }
}
