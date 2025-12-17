import { Injectable } from '@nestjs/common';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { hashData } from 'src/common/helper/hashdata.helper';
import { randomBytes } from 'crypto';
import { UserStatus } from 'src/common/enums/status.enum';
import { CreateSuperAdminDto } from './dto/create-superAdmin.dto';
import { eROLE } from 'src/common/enums/role.enums';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
  ) {}

  //create user
  async createUser(organisationId: string, dto: CreateUserDto) {
    const tempPassword = randomBytes(8).toString('hex');

    const user = this.userRepository.create({
      ...dto,
      organisationId,
      password: await hashData(tempPassword),
      status: UserStatus.PENDING,
    });

    if (!user) {
      throw new Error('User already exists');
    } else {
      //send email with temp password (to be implemented)
      console.log('Temporary password:', tempPassword);

      return this.userRepository.save(user);
    }
  }

  //create super admin user
  async createSuperAdmin(dto: CreateSuperAdminDto) {
    const existingSuperAdmin = await this.userRepository.findOneBy({
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: eROLE.SUPER_ADMIN,
    });

    if (existingSuperAdmin) {
      throw new Error('Super Admin already exists');
    }

    if (!dto.password) {
      throw new Error('Password is required for Super Admin');
    }

    const hashedPassword = await hashData(dto.password);

    const superAdmin = this.userRepository.create({
      firstName: dto.firstName,
      email: dto.email,
      lastName: dto.lastName,
      password: hashedPassword,
      role: eROLE.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
      isOrganisationAdmin: false,
      organisationId: null,
    });

    return {
      message: 'Super Admin created successfully',
      user: await this.userRepository.save(superAdmin),
    };
  }
  //find all users
  async findAll(): Promise<User[]> {
    const users = await this.userRepository.find();

    if (!users) {
      throw new Error('No users found');
    }

    return users;
  }

  //find user by id
  async findUser(organisationId: string, userId: string): Promise<User> {
    const user = await this.userRepository.findOneBy({
      organisationId,
      userId,
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  //find users in an organisation
  async findOrganisationUsers(organisationId: string): Promise<User[]> {
    const users = await this.userRepository.findBy({ organisationId });

    if (!users) {
      throw new Error('No users found for this organisation');
    }

    return users;
  }
}
