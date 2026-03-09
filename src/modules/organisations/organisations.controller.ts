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
import { eROLE } from 'src/common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AtGuard, RolesGuard } from '../auth/guards';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';
// import { UpdateOrganisationDto } from './dto/update-organisation.dto';

@ApiBearerAuth('access-token')
@Controller('organisations')
@UseGuards(AtGuard, RolesGuard)
export class OrganisationsController {
  constructor(private readonly organisationsService: OrganisationsService) {}

  @Post('register')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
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

  //get pending organisations
  @Get('pending')
  @Roles(eROLE.SUPER_ADMIN)
  async getPendingOrganisations() {
    return this.organisationsService.getPendingOrganisations();
  }

  //get organisation details
  @Get(':id')
  @Roles(eROLE.SUPER_ADMIN)
  async getOrganisation(
    @GetUser('userId') userId: string,
    @Param('id') organisationId: string,
  ) {
    return this.organisationsService.getOrganisation(organisationId, userId);
  }

  @Roles(eROLE.SUPER_ADMIN)
  @Get()
  findAll() {
    return this.organisationsService.findAll();
  }

  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @Patch(':id')
  async update(
    @Param('id') organisationId: string,
    @GetUser('userId') userId: string,
    @Body() dto: UpdateOrganisationDto,
  ) {
    return this.organisationsService.updateOrganisation(
      organisationId,
      userId,
      dto,
    );
  }

  @Roles(eROLE.SUPER_ADMIN)
  @Delete(':id')
  remove(@Param('id') organisationId: string) {
    return this.organisationsService.deleteOrganisation(organisationId);
  }
}
