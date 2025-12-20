import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { OrgStatus, UserStatus } from 'src/common/enums/status.enum';
import { CreateSuperAdminDto } from './dto/create-superAdmin.dto';
import { eROLE } from 'src/common/enums/role.enums';
import { Organisation } from '../organisations/entities/organisation.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
    private dataSource: DataSource,
    @InjectRepository(Organisation)
    private organisationService: Repository<Organisation>,
  ) {}

  //hash password utility
  private async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  }

  //remove sensitive data
  private removeSensitiveData(
    user: User,
  ): Omit<User, 'password' | 'refreshToken'> {
    const { password, refreshToken, ...safeData } = user;
    void password;
    void refreshToken;
    return safeData;
  }

  private generateTempPassword(): string {
    return crypto.randomBytes(8).toString('hex');
  }

  //create user
  async createUser(organisationId: string, userDto: CreateUserDto) {
    //check if organisation was approved
    const org = await this.organisationService.findOneBy({ organisationId });

    if (!org || org.status !== OrgStatus.APPROVED) {
      throw new ForbiddenException(
        'Organisation not approved for user creation',
      );
    }
    const userExists = await this.userRepository.findOneBy({
      email: userDto.email,
      organisationId: organisationId,
    });

    if (userExists) {
      throw new ConflictException(
        `User with email ${userDto.email} and organisation ID ${organisationId} already exists`,
      );
    }

    //generate temporary password
    const tempPassword = this.generateTempPassword();
    const hashedPassword = await this.hashPassword(tempPassword);

    //create new user
    const newUser = this.userRepository.create({
      ...userDto,
      organisationId: organisationId,
      password: hashedPassword,
      status: UserStatus.INVITED,
      mustChangePassword: true,
      passwordChangeAt: new Date(),
    });

    const savedUser = await this.userRepository.save(newUser);

    //send onboarding email with temp password
    //TODO: Implement email service to send temp password to user
    console.log(`Temporary password for ${userDto.email}: ${tempPassword}`);

    return this.removeSensitiveData(savedUser);
  }

  //create super admin user
  async createSuperAdmin(dto: CreateSuperAdminDto) {
    const existingSuperAdmin = await this.userRepository.findOne({
      where: {
        email: dto.email,
        role: eROLE.SUPER_ADMIN,
      },
    });

    if (existingSuperAdmin) {
      throw new Error('Super Admin already exists');
    }

    if (!dto.password) {
      throw new Error('Password is required for Super Admin');
    }

    //use database transaction to create super admin
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const hashedPassword = await this.hashPassword(dto.password);

      const superAdmin = this.userRepository.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        password: hashedPassword,
        role: eROLE.SUPER_ADMIN,
        status: UserStatus.ACTIVE,
        isOrganisationAdmin: false,
        organisationId: null,
      });

      const savedSuperAdmin = await queryRunner.manager.save(superAdmin);
      await queryRunner.commitTransaction();

      return this.removeSensitiveData(savedSuperAdmin);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new Error('Error creating Super Admin: ' + message);
    } finally {
      await queryRunner.release();
    }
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
