import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Patch, Query,
  UseGuards, UseInterceptors,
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
import { FileInterceptor } from '@nestjs/platform-express';
// import { ApiTags } from '@nestjs/swagger';
// import { InjectRepository } from '@nestjs/typeorm';
// import { Repository } from 'typeorm';
// import { User } from './entities/user.entity';

@Controller('user')
@UseGuards(AtGuard, RolesGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
  ) {}

  @ApiBearerAuth('access-token')
  @Post()
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  async create(
    @Body() dto: CreateUserDto,
    @GetUser('organisationId') organisationId: string,
  ) {
    return this.usersService.createUser(organisationId, dto);
  }

  //create super admin user
  @Public()
  @Post('super-admin')
  async createSuperAdmin(@Body() dto: CreateSuperAdminDto) {
    return this.usersService.createSuperAdmin(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles(eROLE.SUPER_ADMIN)
  @Get('user')
  @ApiOperation({ summary: 'Get all users (Super Admin only)' })
  findAll(
    @Query('query') query?: string,
    @Query('role') role?: string,
    @Query('page') page: number = 1,
  ) {
    return this.usersService.findAll(undefined, query, role, page);
  }

  //find users in an organisation
  @ApiBearerAuth('access-token')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @Get('organisation-users')
  @ApiOperation({ summary: 'Get users in current organisation with pagination and search' })
  async getOrgUsers(
    @GetUser('organisationId') organisationId: string,
    @Query('query') query?: string,
    @Query('role') role?: string,
    @Query('page') page: number = 1,
  ) {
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
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get single user by Id' })
  async getUserById(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.usersService.findUser(userId);
  }

  //toggle user status
  @ApiBearerAuth('access-token')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Activate or deactivate user' })
  @Patch(':userId/toggle-status')
  async toggleUserStatus(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() activate: boolean,
  ) {
    return this.usersService.toggleUserStatus(userId, activate);
  }

  //change user role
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

  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @Patch(':userId')
  @ApiOperation({ summary: 'Update user details' })
  async updateUser(
    @Param('userId') userId: string,
    @Body() dto: UpdateUserDto,
    //TODO: audit log
  ) {
    return this.usersService.updateUser(userId, dto);
  }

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

  @ApiBearerAuth('access-token')
  @Get(':userId/permissions')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get user effective permissions' })
  async getUserPermissions(@Param('userId', ParseUUIDPipe) userId: string) {
    return await this.usersService.getUserPermissions(userId);
  }

  @ApiBearerAuth('access-token')
  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @Delete(':userId')
  async removeUSer(
    @Param('userId', ParseUUIDPipe) userId: string,
    //TODO: audit log
  ) {
    return this.authService.deleteAccount(userId);
  }
}
