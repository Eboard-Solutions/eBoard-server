import { Injectable } from '@nestjs/common';
import { CreateCustomRoleDto } from './dto/create-custom-role.dto';
import { UpdateCustomRoleDto } from './dto/update-custom-role.dto';

@Injectable()
export class CustomRolesService {
  create(createCustomRoleDto: CreateCustomRoleDto) {
    return 'This action adds a new customRole';
  }

  findAll() {
    return `This action returns all customRoles`;
  }

  findOne(id: number) {
    return `This action returns a #${id} customRole`;
  }

  update(id: number, updateCustomRoleDto: UpdateCustomRoleDto) {
    return `This action updates a #${id} customRole`;
  }

  remove(id: number) {
    return `This action removes a #${id} customRole`;
  }
}
