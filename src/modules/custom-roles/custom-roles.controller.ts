import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common';
import { CustomRolesService } from './custom-roles.service';
import { CreateCustomRoleDto } from './dto/create-custom-role.dto';
import { UpdateCustomRoleDto } from './dto/update-custom-role.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { eROLE } from 'src/common/enums/role.enums';
import { ApiOperation } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('custom-roles')
export class CustomRolesController {
  constructor(private readonly customRolesService: CustomRolesService) {}

  @Post('custom-role')
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a custom role for organisation' })
  async create(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Body() dto: CreateCustomRoleDto,
  ) {
    return this.customRolesService.createRole(organisationId, dto, userId);
  }

  @Get()
  @Roles(eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get all roles for organisation' })
  async findAll(@GetUser('organisationId') organisationId: string) {
    return this.customRolesService.getCustomRolesByOrg(organisationId);
  }

  @Get(':roleId')
  async findOne(
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @GetUser('organisationId') organisationId: string,
  ) {
    return this.customRolesService.getRoleById(roleId, organisationId);
  }

  @Patch(':roleId')
  async update(
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @GetUser('organisationId') organisationId: string,
    @Body() dto: UpdateCustomRoleDto,
  ) {
    return this.customRolesService.updateRole(roleId, organisationId, dto);
  }

  @Delete(':roleId')
  async remove(
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @GetUser('organisationId') organisationId: string,
  ) {
    await this.customRolesService.deleteRole(roleId, organisationId);
  }

  @Patch(':roleId/toggle-status')
  async toggleStatus(
    @Param('roleId') roleId: string,
    @Param('organisation') organisationId: string,
    @Body() body: { isActive: boolean },
  ) {
    return this.customRolesService.toggleRoleStatus(
      roleId,
      organisationId,
      body.isActive,
    );
  }
}
