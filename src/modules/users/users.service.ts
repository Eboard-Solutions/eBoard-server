import { Injectable } from '@nestjs/common';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { hashData } from 'src/common/helper/hashdata.helper';
import { randomBytes } from 'crypto';
import { UserStatus } from 'src/common/enums/status.enum';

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

    //send email with temp password (to be implemented)
    console.log('Temporary password:', tempPassword);

    return user;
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
