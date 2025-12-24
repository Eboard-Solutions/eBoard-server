import { Body, Controller, UseGuards } from '@nestjs/common';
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
import { ApiBearerAuth } from '@nestjs/swagger';
// import { ApiTags } from '@nestjs/swagger';
// import { InjectRepository } from '@nestjs/typeorm';
// import { Repository } from 'typeorm';
// import { User } from './entities/user.entity';

@ApiBearerAuth('access-token')
@Controller('user')
@UseGuards(AtGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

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

  @Get() findAll() {
    return this.usersService.findAll();
  }

  //find users in an organisation
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @Get('organisation-users')
  async getOrgUsers(@GetUser('organisationId') organisationId: string) {
    return this.usersService.findOrganisationUsers(organisationId);
  }
}
