import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { Get } from '@nestjs/common';
import { Post } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { AtGuard, RolesGuard } from '../auth/guards';
import { CreateSuperAdminDto } from './dto/create-superAdmin.dto';
import { Public } from '../auth/decorators/public.decorator';
import { eROLE } from 'src/common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthService } from '../auth/auth.service';
import { ChangeRoleDto } from './dto/change-role.dto';
import { AssignRoleDto } from '../custom-roles/dto/assign-role.dto';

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
  @ApiOperation({ summary: 'Create a new user in the caller\'s organisation' })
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

<<<<<<< Updated upstream
  //get user by id
=======
  // ── GET /user/organisation-users ───────────────────────────────────────────
  // Must be declared BEFORE /:userId to avoid being caught by the param route.
  @ApiBearerAuth('access-token')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @Get('organisation-users')
  @ApiOperation({ summary: 'Get all users in the caller\'s organisation' })
  async getOrgUsers(@GetUser('organisationId') organisationId: string) {
    return this.usersService.findOrganisationUsers(organisationId);
  }

  // ── GET /user ──────────────────────────────────────────────────────────────
  // FIX: was @Get('user') which mapped to GET /user/user — wrong path.
  @ApiBearerAuth('access-token')
  @Roles(eROLE.SUPER_ADMIN)
  @Get()
  @ApiOperation({ summary: 'Get all users (SuperAdmin only)' })
  findAll() {
    return this.usersService.findAll();
  }

  // ── GET /user/:userId ──────────────────────────────────────────────────────
>>>>>>> Stashed changes
  @ApiBearerAuth('access-token')
  @Get(':userId')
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

<<<<<<< Updated upstream
  //change user role
=======
  // ── PATCH /user/:userId/change-role ────────────────────────────────────────
  @ApiBearerAuth('access-token')
>>>>>>> Stashed changes
  @Patch(':userId/change-role')
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @ApiOperation({ summary: 'Change user role' })
  async changeRole(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: ChangeRoleDto,
  ) {
    return this.usersService.changeUserRole(userId, dto.role);
  }

<<<<<<< Updated upstream
  // @Roles(eROLE.SUPER_ADMIN)
  @Public()
  @Get('user')
  findAll() {
    return this.usersService.findAll();
  }

  //find users in an organisation
  @ApiBearerAuth('access-token')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN) //orgAdmins to get users in their organisation only
  @Get('organisation-users')
  async getOrgUsers(@GetUser('organisationId') organisationId: string) {
    return this.usersService.findOrganisationUsers(organisationId);
  }

=======
  // ── PATCH /user/:userId ────────────────────────────────────────────────────
  @ApiBearerAuth('access-token')
>>>>>>> Stashed changes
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
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get effective permissions for a user' })
  async getUserPermissions(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.usersService.getUserPermissions(userId);
  }

<<<<<<< Updated upstream
=======
  // ── DELETE /user/:userId ───────────────────────────────────────────────────
  @ApiBearerAuth('access-token')
>>>>>>> Stashed changes
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @Delete(':userId')
  @ApiOperation({ summary: 'Delete a user account' })
  async removeUser(
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.authService.deleteAccount(userId);
  }
}