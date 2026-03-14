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
  ForbiddenException,
} from '@nestjs/common';
import { OrganisationsService } from './organisations.service';
import { RegisterOrganisationDto } from './dto/register-organisation.dto';
import { eROLE } from 'src/common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AtGuard, RolesGuard } from '../auth/guards';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';

@ApiTags('Organisations')
@ApiBearerAuth('access-token')
@Controller('organisations')
@UseGuards(AtGuard, RolesGuard)
export class OrganisationsController {
  constructor(private readonly organisationsService: OrganisationsService) {}

  // ── POST /organisations/register ─────────────────────────────────────────
  // OrgAdmin registers their new organisation
  @Post('register')
<<<<<<< Updated upstream
  @Roles(eROLE.ORG_ADMIN)
=======
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Register a new organisation (OrgAdmin / SuperAdmin)' })
>>>>>>> Stashed changes
  registerOrganisation(
    @GetUser('userId') userId: string,
    @Body() dto: RegisterOrganisationDto,
  ) {
    if (!userId) {
      throw new BadRequestException('User ID not found in token');
    }
    return this.organisationsService.registerOrganisation(userId, dto);
  }

  // ── GET /organisations/my-organisation ───────────────────────────────────
  // KEY FIX: OrgAdmin fetches ONLY their own organisation.
  // This must be declared BEFORE /:id so it is not swallowed by the param route.
  @Get('my-organisation')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get the calling OrgAdmin\'s own organisation' })
  async getMyOrganisation(
    @GetUser('userId') userId: string,
    @GetUser('organisationId') organisationId: string | null,
  ) {
    if (!organisationId) {
      // OrgAdmin has no org yet — return null so the frontend shows the
      // "Create Organisation" screen instead of a hard error.
      return { data: null, message: 'No organisation linked to this account yet.' };
    }
    return this.organisationsService.getOrganisation(organisationId, userId);
  }

  // ── GET /organisations/pending ───────────────────────────────────────────
  // SuperAdmin sees all pending organisations awaiting approval
  @Get('pending')
  @Roles(eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get all pending organisations (SuperAdmin only)' })
  async getPendingOrganisations() {
    return this.organisationsService.getPendingOrganisations();
  }

<<<<<<< Updated upstream
  //get organisation details
  @Get(':id')
  @Roles(eROLE.SUPER_ADMIN)
  async getOrganisation(@Param('id') organisationId: string) {
    return this.organisationsService.getOrganisation(organisationId);
  }

  @Roles(eROLE.SUPER_ADMIN)
=======
  // ── GET /organisations ───────────────────────────────────────────────────
  // SuperAdmin only — list ALL organisations
>>>>>>> Stashed changes
  @Get()
  @Roles(eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all organisations (SuperAdmin only)' })
  findAll() {
    return this.organisationsService.findAll();
  }

  // ── GET /organisations/:id ───────────────────────────────────────────────
  // FIX: Allow OrgAdmin too — they need to fetch their org by UUID.
  // The service layer should verify the OrgAdmin actually owns that org.
  @Get(':id')
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @ApiOperation({ summary: 'Get organisation by ID (SuperAdmin or owning OrgAdmin)' })
  async getOrganisation(
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @GetUser('organisationId') userOrgId: string | null,
    @Param('id') organisationId: string,
  ) {
    // OrgAdmin can only fetch their OWN organisation — enforce at controller level
    if (role === eROLE.ORG_ADMIN && userOrgId !== organisationId) {
      throw new ForbiddenException('You can only access your own organisation');
    }
    return this.organisationsService.getOrganisation(organisationId, userId);
  }

  // ── PATCH /organisations/:id ─────────────────────────────────────────────
  // OrgAdmin can update their own org; SuperAdmin can update any
  @Patch(':id')
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @ApiOperation({ summary: 'Update organisation (SuperAdmin or owning OrgAdmin)' })
  async update(
    @Param('id') organisationId: string,
<<<<<<< Updated upstream
    @Body() dto: UpdateOrganisationDto,
  ) {
    return this.organisationsService.updateOrganisation(organisationId, dto);
=======
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @GetUser('organisationId') userOrgId: string | null,
    @Body() dto: UpdateOrganisationDto,
  ) {
    // OrgAdmin can only update their own org
    if (role === eROLE.ORG_ADMIN && userOrgId !== organisationId) {
      throw new ForbiddenException('You can only update your own organisation');
    }
    return this.organisationsService.updateOrganisation(organisationId, userId, dto);
>>>>>>> Stashed changes
  }

  // ── DELETE /organisations/:id ────────────────────────────────────────────
  // SuperAdmin only
  @Delete(':id')
  @Roles(eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete organisation (SuperAdmin only)' })
  remove(@Param('id') organisationId: string) {
    return this.organisationsService.deleteOrganisation(organisationId);
  }
}