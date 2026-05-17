import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Repository, IsNull } from 'typeorm';
import { CustomRole } from './entities/custom-role.entity';
import { InjectRepository } from '@nestjs/typeorm/dist/common/typeorm.decorators';
import { CreateCustomRoleDto } from './dto/create-custom-role.dto';
import { RoleType } from '../../common/enums/role.enums';
import { UpdateCustomRoleDto } from './dto/update-custom-role.dto';

@Injectable()
export class CustomRolesService {
  constructor(
    @InjectRepository(CustomRole)
    private readonly customRoleRepo: Repository<CustomRole>,
  ) {}

  //create custom role
  async createRole(
    organisationId: string,
    dto: CreateCustomRoleDto,
    createdBy: string,
  ): Promise<CustomRole> {
    //TODO
    //do we limit the number of roles an organisation can do?
    const newRole = this.customRoleRepo.create({
      ...dto,
      organisationId,
      createdBy,
      roleType: RoleType.CUSTOM,
    });

    return await this.customRoleRepo.save(newRole);
  }

  //get all roles for an organisation
  async getCustomRolesByOrg(organisationId: string): Promise<CustomRole[]> {
    return await this.customRoleRepo.find({
      where: [
        { organisationId }, //custom roles for this org
        { roleType: RoleType.SYSYTEM, organisationId: IsNull() }, //system wide roles
      ],
      order: { roleType: 'ASC', roleName: 'ASC' },
    });
  }

  //get a single role by ID
  async getRoleById(
    roleId: string,
    organisationId?: string,
  ): Promise<CustomRole> {
    if (organisationId) {
      const role = await this.customRoleRepo.findOne({
        where: [
          { roleId, organisationId },
          { roleId, roleType: RoleType.SYSYTEM },
        ],
      });
      if (!role) {
        throw new NotFoundException('Role not found');
      }

      return role;
    }

    const role = await this.customRoleRepo.findOne({ where: { roleId } });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return role;
  }

  //update a custom role
  async updateRole(
    roleId: string,
    organisationId: string,
    dto: UpdateCustomRoleDto,
  ): Promise<CustomRole> {
    const role = await this.customRoleRepo.findOne({
      where: { roleId, organisationId },
    });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    if (role.roleType === RoleType.SYSYTEM) {
      throw new ForbiddenException('Cannot modify system roles');
    }

    //check for name conflicts if name is being changed
    if (dto.roleName && dto.roleName !== role.roleName) {
      const existingRole = await this.customRoleRepo.findOne({
        where: {
          roleName: dto.roleName,
          organisationId,
        },
      });

      if (existingRole) {
        throw new ConflictException(
          `Role with name '${dto.roleName}' already exists`,
        );
      }
    }

    Object.assign(role, dto);
    return await this.customRoleRepo.save(role);
  }

  //delete a custome role
  async deleteRole(roleId: string, organisationId: string): Promise<void> {
    const role = await this.customRoleRepo.findOne({
      where: { roleId, organisationId },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }
    if (role.roleType === RoleType.SYSYTEM) {
      throw new ForbiddenException('Cannot deleye system roles');
    }
    //TODO: check if any users have this role assigned. if yes, prevent deletion or reassign users
    await this.customRoleRepo.delete(roleId);
  }

  //toggle role active status
  async toggleRoleStatus(
    roleId: string,
    organisationId: string,
    isActive: boolean,
  ): Promise<CustomRole> {
    const role = await this.customRoleRepo.findOne({
      where: { roleId, organisationId },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    if (role.roleType === RoleType.SYSYTEM) {
      throw new ForbiddenException('Cannot modify system role status');
    }

    role.isActive = isActive;
    return await this.customRoleRepo.save(role);
  }
}
