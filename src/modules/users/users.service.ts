import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import * as crypto from 'crypto';
import { hashData } from '../../common/helper/hashdata.helper';
import { OrgStatus, UserStatus } from 'src/common/enums/status.enum';
import { CreateSuperAdminDto } from './dto/create-superAdmin.dto';
import { eROLE } from 'src/common/enums/role.enums';
import { Organisation } from '../organisations/entities/organisation.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { removeSensitiveData } from 'src/common/helper/user.helper';
// import { AuditService } from '../audit/audit.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
    // private auditService: AuditService,
    private dataSource: DataSource,
    @InjectRepository(Organisation)
    private organisationService: Repository<Organisation>,
  ) {}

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
    const hashedPassword = await hashData(tempPassword);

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

    return removeSensitiveData(savedUser);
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
      const hashedPassword = await hashData(dto.password);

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

      return removeSensitiveData(savedSuperAdmin);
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
    const users = await this.userRepository.find({
      select: {
        userId: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isOrganisationAdmin: true,
        title: true,
        phoneNumber: true,
      },
    });

    if (!users) {
      throw new Error('No users found');
    }
    return users;
  }

  //find user by id
  async findUser(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { userId },
      select: {
        userId: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isOrganisationAdmin: true,
        title: true,
        phoneNumber: true,
        profilePictureUrl: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true,
        organisationId: true,
      },
      relations: ['organisation'],
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  //find users in an organisation
  async findOrganisationUsers(organisationId: string): Promise<User[]> {
    const users = await this.userRepository.find({
      where: {
        organisationId,
      },
      select: {
        userId: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isOrganisationAdmin: true,
        title: true,
        phoneNumber: true,
      },
    });

    if (!users) {
      throw new Error('No users found for this organisation');
    }

    return users;
  }

  //update users
  async updateUser(userId: string, updateUserDto: UpdateUserDto) {
    return await this.userRepository
      .update({ userId }, updateUserDto)
      .then((result) => {
        if (result.affected === 0) {
          return `User with ID ${userId} not found`;
        }
        return `User with ID ${userId} successfully updated`;
      })
      .catch((error) => {
        console.error('Error updating user:', error);
        throw new Error(`Failed to update user with id ${userId}`);
      });
  }

  //activate or deactivate user
  async toggleUserStatus(
    userId: string,
    activate: boolean,
  ): Promise<{ message: string; user: Partial<User> }> {
    const user = await this.userRepository.findOne({
      where: { userId },
      select: ['userId', 'email', 'status', 'firstName', 'lastName'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    //prevent status change if user is invited(must activate account first)
    if (user.status == UserStatus.INVITED) {
      throw new ForbiddenException(
        'Cannot change status of invited user. User must activate account first',
      );
    }

    const newStatus = activate ? UserStatus.ACTIVE : UserStatus.DEACTIVATED;

    //check if already in desired state
    if (user.status === newStatus) {
      return {
        message: `User is already ${newStatus}`,
        user: removeSensitiveData(user),
      };
    }

    //clear refresh token
    const updateData: Partial<User> = {
      status: newStatus,
      ...(activate ? {} : { refreshToken: undefined }),
    };

    await this.userRepository.update(userId, updateData);

    const updatedUser = await this.userRepository.findOne({
      where: { userId },
      select: ['userId', 'email', 'status', 'firstName', 'lastName'],
    });

    if (!updatedUser) {
      throw new NotFoundException(
        `User with ID ${userId} not found after update`,
      );
    }

    console.log(
      `User ${user.email} ${activate ? 'activated' : 'deactivated'} successfully`,
    );

    return {
      message: `User ${activate ? 'activated' : 'deactivated'} successfully`,
      user: removeSensitiveData(updatedUser),
    };
  }

  //change user role
  async changeUserRole(
    userId: string,
    newRole: eROLE,
  ): Promise<{ message: string; user: Partial<User> }> {
    const user = await this.userRepository.findOne({
      where: { userId },
      select: ['userId', 'email', 'role', 'firstName', 'lastName', 'status'],
    });

    if (!user) {
      throw new NotFoundException(`User with ${userId} not found`);
    }

    //prevent role change for super admin
    if (user.role === eROLE.SUPER_ADMIN) {
      throw new ForbiddenException('Cannot change role of super Admin');
    }

    //prevent changing to super admin role
    if (newRole === eROLE.SUPER_ADMIN) {
      throw new ForbiddenException('Cannot assign super Admin role');
    }

    //check if already has new role
    if (user.role === newRole) {
      return {
        message: `User already has role: ${newRole}`,
        user: removeSensitiveData(user),
      };
    }

    await this.userRepository.update(userId, { role: newRole });

    const updatedUser = await this.userRepository.findOne({
      where: { userId },
      select: ['userId', 'email', 'role', 'firstName', 'lastName'],
    });

    if (!updatedUser) {
      throw new NotFoundException(
        `User with ID ${userId} not found after update`,
      );
    }

    console.log(
      `User ${user.email} role changed from ${user.role} to ${newRole}`,
    );

    return {
      message: `User role changed to ${newRole} successfully`,
      user: removeSensitiveData(updatedUser),
    };
  }
}
