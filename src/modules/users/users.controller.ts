import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { Get } from '@nestjs/common';
import { Post } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { AtGuard, RolesGuard } from '../auth/guards';
import { CreateSuperAdminDto } from './dto/create-superAdmin.dto';
import { Public } from '../auth/decorators/public.decorator';
import { eROLE } from '../../common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthService } from '../auth/auth.service';
import { ChangeRoleDto } from './dto/change-role.dto';
import { AssignRoleDto } from '../custom-roles/dto/assign-role.dto';
import { Cached } from '../../common/helper/cache/cache.decorator';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';
import { BulkDeleteDto } from './dto/bulk-delete.dto';

// REMOVED: controller-level @UseInterceptors(CacheInterceptor).
// Two problems with that:
//   1. Perf — every request to ANY /user/* route did a Redis round-trip
//      (KeyvRedis store) before reaching the handler. On a cold DB or
//      slow Redis link this stacked with the auth guards and pushed
//      /user/organisation-users past the frontend's 12s timeout.
//   2. Correctness — the built-in CacheInterceptor caches by URL only.
//      For /user/organisation-users (a per-org route with the same URL
//      for everyone), that meant OrgAdmin B could see OrgAdmin A's
//      member list out of cache.
// The method-level @Cached() decorators (e.g. on findAll) provide
// explicit, scoped caching where it's actually wanted.

@Controller('user')
@UseGuards(AtGuard, RolesGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
  ) {}

  // ── POST /user ─────────────────────────────────────────────────────────────
  // organisationId is extracted from the JWT — not the request body.
  @ApiBearerAuth('access-token')
  @Post()
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: "Create a new user in the caller's organisation" })
  async create(
    @Body() dto: CreateUserDto,
    @GetUser('organisationId') organisationId: string,
  ) {
    return this.usersService.createUser(organisationId, dto);
  }

  // ── POST /user/super-admin ─────────────────────────────────────────────────
  @Public()
  @Post('super-admin')
  @ApiOperation({ summary: 'Create super admin account' })
  async createSuperAdmin(@Body() dto: CreateSuperAdminDto) {
    return this.usersService.createSuperAdmin(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles(eROLE.SUPER_ADMIN)
  @Get()
  @Cached(CacheKeys.users)
  async findAll(@Query('query') query: string = '') {
    return this.usersService.findAll(query);
  }


  //find users in an organisation
  @ApiBearerAuth('access-token')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @Get('organisation-users')
  @ApiOperation({
    summary: 'Get users in current organisation with pagination and search',
  })
  async getOrgUsers(
    @GetUser('organisationId') organisationId: string | null,
    @Query('query') query?: string,
    @Query('role') role?: string,
    @Query('page') page: number = 1,
  ) {
    // Fast-path: if the caller has no organisation linked yet (e.g. JWT was
    // issued before they registered an org), don't run the DB query — return
    // an empty page instantly. Avoids a needless full-table scan against
    // `organisationId IS NULL`.
    if (!organisationId) {
      return {
        statusCode: 200,
        message: 'Organisation users retrieved successfully',
        data: [],
        pageInfo: {
          totalRecords: 0,
          totalPages: 0,
          currentPage: 1,
          isLast: true,
        },
      };
    }
    return this.usersService.findOrganisationUsers(
      organisationId,
      query,
      role,
      Number(page),
    );
  }

  //get user by id
  @ApiBearerAuth('access-token')
  @Get(':userId')
  @Cached(CacheKeys.user(':userId'))
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get single user by ID' })
  async getUserById(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.usersService.findUser(userId);
  }

  // ── PATCH /user/:userId/toggle-status ──────────────────────────────────────
  // FIX: was @Body() activate: boolean — NestJS cannot deserialize
  // { isActive: true } to a raw boolean parameter. Use @Body('isActive') instead.
  @ApiBearerAuth('access-token')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @Patch(':userId/toggle-status')
  @ApiOperation({ summary: 'Activate or deactivate a user' })
  async toggleUserStatus(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.usersService.toggleUserStatus(userId, isActive);
  }

  // ── PATCH /user/:userId/change-role ────────────────────────────────────────
  @ApiBearerAuth('access-token')
  @Patch(':userId/change-role')
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @ApiOperation({ summary: 'Change user role' })
  async changeRole(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: ChangeRoleDto,
  ) {
    return this.usersService.changeUserRole(userId, dto.role);
  }

  // ── PATCH /user/:userId ────────────────────────────────────────────────────
  @ApiBearerAuth('access-token')
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @Patch(':userId')
  @ApiOperation({ summary: 'Update user details' })
  async updateUser(
    @Param('userId') userId: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateUser(userId, dto);
  }

  // ── POST /user/:userId/assign-role ─────────────────────────────────────────
  @ApiBearerAuth('access-token')
  @Post(':userId/assign-role')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Assign system or custom role to user' })
  async assignRole(
    @Param('userId', ParseUUIDPipe) userId: string,
    @GetUser('userId') assignedBy: string,
    @Body() dto: AssignRoleDto,
  ) {
    return this.usersService.assignRole(userId, dto, assignedBy);
  }

  // ── GET /user/:userId/permissions ──────────────────────────────────────────
  @ApiBearerAuth('access-token')
  @Get(':userId/permissions')
  @Cached(CacheKeys.userPermissions(':userId'))
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get effective permissions for a user' })
  async getUserPermissions(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.usersService.getUserPermissions(userId);
  }

  // ── DELETE /user/:userId ───────────────────────────────────────────────────
  @ApiBearerAuth('access-token')
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @Delete(':userId')
  @ApiOperation({ summary: 'Delete a user account' })
  async removeUser(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.authService.deleteAccount(userId);
  }

  @Post('bulk-delete')
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  bulkDelete(@Body() dto: BulkDeleteDto, @GetUser() user: RequestWithUser) {
    return this.usersService.bulkDelete(user, dto.userIds);
  }
}
