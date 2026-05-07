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
  UseInterceptors,
  Query,
} from '@nestjs/common';
import { OrganisationsService } from './organisations.service';
import { RegisterOrganisationDto } from './dto/register-organisation.dto';
import { eROLE } from '../../common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AtGuard, RolesGuard } from '../auth/guards';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Cached } from '../../common/helper/cache/cache.decorator';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';

@ApiTags('Organisations')
@ApiBearerAuth('access-token')
@UseInterceptors(CacheInterceptor)
@Controller('organisations')
@UseGuards(AtGuard, RolesGuard)
export class OrganisationsController {
  constructor(private readonly organisationsService: OrganisationsService) { }

  // ── POST /organisations/register ─────────────────────────────────────────
  @Post('register')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Register a new organisation (OrgAdmin / SuperAdmin)' })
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
  // Must be declared BEFORE /:id so it is not swallowed by the param route.
  @Get('my-organisation')
  @Cached(CacheKeys.myOrganisation)
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: "Get the calling user's own organisation" })
  async getMyOrganisation(
    @GetUser('organisationId') organisationId: string | null,
  ) {
    if (!organisationId) {
      // No org linked yet — return null so the frontend shows the
      // "Create Organisation" screen instead of throwing an error.
      return { data: null, message: 'No organisation linked to this account yet.' };
    }
    // FIX: service no longer needs userId — ownership is enforced here
    const org = await this.organisationsService.getOrganisation(organisationId);
    return { data: org };
  }

  // ── GET /organisations/pending ───────────────────────────────────────────
  @Get('pending')
  @Roles(eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get all pending organisations (SuperAdmin only)' })
  async getPendingOrganisations() {
    return this.organisationsService.getPendingOrganisations();
  }

  // ── GET /organisations ───────────────────────────────────────────────────
  @Get()
  @Cached(CacheKeys.organisations)
  @Roles(eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all organisations (SuperAdmin only)' })
  findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.organisationsService.findAll(page, limit);
  }

  // ── GET /organisations/:id ───────────────────────────────────────────────
  @Get(':id')
  @Cached(CacheKeys.organisation(':id'))
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @ApiOperation({ summary: 'Get organisation by ID (SuperAdmin or owning OrgAdmin)' })
  async getOrganisation(
    @GetUser('role') role: string,
    @GetUser('organisationId') userOrgId: string | null,
    @Param('id') organisationId: string,
  ) {
    // OrgAdmin can only fetch their own organisation
    if (role === eROLE.ORG_ADMIN && userOrgId !== organisationId) {
      throw new ForbiddenException('You can only access your own organisation');
    }
    // FIX: service no longer needs userId
    const org = await this.organisationsService.getOrganisation(organisationId);
    return { data: org };
  }

  // ── PATCH /organisations/:id ─────────────────────────────────────────────
  @Patch(':id')
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @ApiOperation({ summary: 'Update organisation (SuperAdmin or owning OrgAdmin)' })
  async update(
    @Param('id') organisationId: string,
    @GetUser('role') role: string,
    @GetUser('organisationId') userOrgId: string | null,
    @Body() dto: UpdateOrganisationDto,
  ) {
    if (role === eROLE.ORG_ADMIN && userOrgId !== organisationId) {
      throw new ForbiddenException('You can only update your own organisation');
    }
    // FIX: service no longer needs userId
    const org = await this.organisationsService.updateOrganisation(organisationId, dto);
    return { data: org };
  }

  // ── DELETE /organisations/:id ────────────────────────────────────────────
  @Delete(':id')
  @Roles(eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete organisation (SuperAdmin only)' })
  remove(@Param('id') organisationId: string) {
    return this.organisationsService.deleteOrganisation(organisationId);
  }
}