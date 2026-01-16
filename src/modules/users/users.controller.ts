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

  // @Roles(eROLE.SUPER_ADMIN)
  @Public()
  @Get()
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

  @Roles(eROLE.SUPER_ADMIN, eROLE.ORG_ADMIN)
  @Delete(':userId')
  async removeUSer(
    @Param('userId', ParseUUIDPipe) userId: string,
    //TODO: audit log
  ) {
    return this.authService.deleteAccount(userId);
  }
}
