import {
  BadRequestException,
  ConflictException,
  ExecutionContext,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, In, Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import * as crypto from 'crypto';
import { hashData } from '../../common/helper/hashdata.helper';
import { OrgStatus, UserStatus } from '../../common/enums/status.enum';
import { CreateSuperAdminDto } from './dto/create-superAdmin.dto';
import { eROLE } from '../../common/enums/role.enums';
import { Organisation } from '../organisations/entities/organisation.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { removeSensitiveData } from '../../common/helper/user.helper';
import { CustomRole } from '../custom-roles/entities/custom-role.entity';
import { AssignRoleDto } from '../custom-roles/dto/assign-role.dto';
import { EmailService } from '../email/email.service';
import { ResponseObject } from '../../common/api-response.model';
import { CacheInvalidators } from '../../common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
    private dataSource: DataSource,
    @InjectRepository(Organisation)
    private orgRepo: Repository<Organisation>,
    @InjectRepository(CustomRole)
    private customRoleRepository: Repository<CustomRole>,
    private readonly emailService: EmailService,
    private cacheInvalidator: CacheInvalidators,
  ) {}

  // private generateTempPassword(): string {
  //   return crypto.randomBytes(8).toString('hex');
  // }

  //create user
  async createUser(organisationId: string, userDto: CreateUserDto) {
    //check if organisation was approved
    const org = await this.orgRepo.findOneBy({ organisationId });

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
      // Friendly, action-oriented message for the admin. Don't leak the
      // org UUID — the caller already knows their own org. The frontend
      // surfaces this verbatim, so keep it concise and explain the next step.
      throw new ConflictException(
        `A member with this email is already in your organisation. Use Invite to resend their activation link.`,
      );
    }
    const activationToken = crypto.randomBytes(32).toString('hex');
    const hashedActivationToken = await hashData(activationToken);
    const activationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    //create new user
    const newUser = this.userRepository.create({
      ...userDto,
      organisationId,
      status: UserStatus.INVITED,
      mustChangePassword: false,
      passwordChangeAt: null as any,
      passwordResetToken: hashedActivationToken,
      passwordResetTokenExpiry: activationExpiry,
    });

    let savedUser: User;
    try {
      savedUser = await this.userRepository.save(newUser);
    } catch (error: unknown) {
      const errorCode = (error as { code?: string })?.code;
      if (errorCode === '23505') {
        // unique_violation
        throw new ConflictException(
          'A user with this email already exists. Please use a different email or invite the existing user.',
        );
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException('Error creating user: ' + message);
    }

    // Send the onboarding email asynchronously — DO NOT await it. Awaiting
    // means a slow or 401-ing email provider blocks the response and the
    // frontend hangs (sometimes long enough to hit the axios timeout, so the
    // success toast never even fires). The user IS already saved at this
    // point; the email is best-effort. If it fails we log it server-side
    // and the admin can use "Invite" to resend.
    this.emailService
      .sendAccountActivation(
        {
          email: userDto.email,
          name: `${userDto.firstName} ${userDto.lastName}`,
        },
        {
          firstName: userDto.firstName,
          activationToken: activationToken,
          orgName: org?.organisationName || 'your organisation',
        },
      )
      .catch((err) =>
        console.error('[createUser] activation email failed:', err),
      );

    //invalidating
    await this.cacheInvalidator.invalidate(CacheKeys.userBaseKey);

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'User created successfully',
      data: removeSensitiveData(savedUser),
    });
  }

  //create super admin user
  async createSuperAdmin(dto: CreateSuperAdminDto) {
    const existingSuperAdmin = await this.userRepository.findOne({
      where: {
        email: dto.email,
      },
    });

    if (existingSuperAdmin) {
      if (existingSuperAdmin.role === eROLE.SUPER_ADMIN) {
        throw new ConflictException(
          'Super Admin with this email already exists',
        );
      }
      throw new ConflictException('Super Admin already exists');
    }
    if (!dto.password || dto.password.trim() === '') {
      throw new BadRequestException('Password is required for Super Admin');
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

      await this.cacheInvalidator.invalidate(CacheKeys.userBaseKey);

      return new ResponseObject({
        statusCode: HttpStatus.CREATED,
        message: 'Super Admin created successfully',
        data: removeSensitiveData(savedSuperAdmin),
      });
    } catch (error: unknown) {
      await queryRunner.rollbackTransaction();
      const errorCode = (error as { code?: string })?.code;
      if (errorCode === '23505') {
        throw new ConflictException('User with this email already exists');
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException('Error creating Super Admin: ' + message);
    } finally {
      await queryRunner.release();
    }
  }

  //find all users
  async findAll(
    organisationId?: string,
    query: string = '',
    role: string = 'All',
    page: number = 1,
  ) {
    const limit = 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.userRepository.createQueryBuilder('user');

    queryBuilder.select([
      'user.userId',
      'user.firstName',
      'user.lastName',
      'user.email',
      'user.role',
      'user.isOrganisationAdmin',
      'user.title',
      'user.phoneNumber',
      'user.status',
      'user.createdAt',
    ]);

    if (organisationId) {
      queryBuilder.where('user.organisationId = :organisationId', {
        organisationId,
      });
    }

    if (query) {
      const searchFilter = new Brackets((qb) => {
        qb.where('user.firstName LIKE :query', { query: `%${query}%` })
          .orWhere('user.lastName LIKE :query', { query: `%${query}%` })
          .orWhere('user.email LIKE :query', { query: `%${query}%` });
      });

      organisationId
        ? queryBuilder.andWhere(searchFilter)
        : queryBuilder.where(searchFilter);
    }

    if (role && role !== 'All') {
      queryBuilder.andWhere('user.role = :role', { role });
    }

    queryBuilder.orderBy('user.createdAt', 'DESC').take(limit).skip(skip);

    const [users, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Users retrieved successfully',
      data: users,
      pageInfo: {
        totalRecords: total,
        totalPages: totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  //find user by id
  async findUser(userId: string) {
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
      throw new NotFoundException('User not found');
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'User retrieved successfully',
      data: user,
    });
  }

  //find users in an organisation
  async findOrganisationUsers(
    organisationId: string,
    query: string = '',
    role: string = 'All',
    page: number = 1,
  ) {
    const limit = 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.userRepository.createQueryBuilder('user');

    queryBuilder.select([
      'user.userId',
      'user.firstName',
      'user.lastName',
      'user.email',
      'user.role',
      'user.isOrganisationAdmin',
      'user.title',
      'user.phoneNumber',
      'user.status',
      'user.profilePictureUrl',
      'user.createdAt',
    ]);

    queryBuilder.where('user.organisationId = :organisationId', {
      organisationId,
    });

    if (query) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('user.firstName LIKE :query', { query: `%${query}%` })
            .orWhere('user.lastName LIKE :query', { query: `%${query}%` })
            .orWhere('user.email LIKE :query', { query: `%${query}%` });
        }),
      );
    }

    if (role && role !== 'All') {
      queryBuilder.andWhere('user.role = :role', { role });
    }

    queryBuilder.orderBy('user.createdAt', 'DESC').take(limit).skip(skip);

    const [users, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Organisation users retrieved successfully',
      data: users,
      pageInfo: {
        totalRecords: total,
        totalPages: totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  //update users
  async updateUser(userId: string, updateDto: UpdateUserDto) {
    const user = await this.userRepository.findOne({
      where: { userId },
    });

    if (!user) throw new NotFoundException(`User with ID ${userId} not found`);

    //prevent updating SUPER_ADMIN
    if (user.role === eROLE.SUPER_ADMIN)
      throw new ForbiddenException('Cannot update Super Admin user');

    //check if there are any fields to update
    const fieldsToUpdate = Object.keys(updateDto).filter(
      (key) => updateDto[key] !== undefined,
    );

    if (fieldsToUpdate.length === 0)
      throw new BadRequestException('No fields provided for update');

    //update user
    Object.assign(user, updateDto);
    const updatedUser = await this.userRepository.save(user);

    console.log(`User ${userId} updated by admin`);

    await this.cacheInvalidator.invalidate(CacheKeys.userBaseKey);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `Updated successfully`,
      data: removeSensitiveData(updatedUser),
    });
  }

  //activate or deactivate user
  async toggleUserStatus(userId: string, activate: boolean) {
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
      return new ResponseObject({
        statusCode: HttpStatus.OK,
        message: `User is already ${newStatus}`,
        data: removeSensitiveData(user),
      });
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

    console.log(
      `User ${user.email} ${activate ? 'activated' : 'deactivated'} successfully`,
    );

    await this.cacheInvalidator.invalidate(CacheKeys.userBaseKey);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `User ${activate ? 'activated' : 'deactivated'} successfully`,
      data: removeSensitiveData(updatedUser!),
    });
  }

  //change user role
  async changeUserRole(userId: string, newRole: eROLE) {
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
      return new ResponseObject({
        statusCode: HttpStatus.OK,
        message: `User already has role: ${newRole}`,
        data: removeSensitiveData(user),
      });
    }

    await this.userRepository.update(userId, { role: newRole });

    const updatedUser = await this.userRepository.findOne({
      where: { userId },
      select: ['userId', 'email', 'role', 'firstName', 'lastName'],
    });

    console.log(
      `User ${user.email} role changed from ${user.role} to ${newRole}`,
    );

    await this.cacheInvalidator.invalidate('users');

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `User role changed to ${newRole} successfully`,
      data: removeSensitiveData(updatedUser!),
    });
  }

  //assign role to user (system or custom)
  async assignRole(userId: string, dto: AssignRoleDto, assignedBy: string) {
    const user = await this.userRepository.findOne({
      where: { userId },
      select: [
        'userId',
        'email',
        'role',
        'customRoleId',
        'firstName',
        'lastName',
        'organisationId',
      ],
    });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    //prevent role change for super admin
    if (user.role === eROLE.SUPER_ADMIN) {
      throw new ForbiddenException('Cannot change role of super Admin');
    }

    if (dto.roleType === 'system') {
      if (!dto.systemRole) {
        throw new BadRequestException(
          'systemRole is required when roleType is system',
        );
      }

      //prevent assigning superAdmin role
      if (dto.systemRole === eROLE.SUPER_ADMIN) {
        throw new ForbiddenException('cannot assign super admin role');
      }

      await this.userRepository.update(userId, {
        role: dto.systemRole,
        customRoleId: null,
      });

      console.log(
        `User ${user.email} assigned system role: ${dto.systemRole} by ${assignedBy}`,
      );

      const updatedUser = await this.userRepository.findOne({
        where: { userId },
      });

      return new ResponseObject({
        statusCode: HttpStatus.OK,
        message: `System role ${dto.systemRole} assigned successfully`,
        data: removeSensitiveData(updatedUser!),
      });
    } else if (dto.roleType === 'custom') {
      if (!dto.customRoleId) {
        throw new BadRequestException(
          'customRoleId is required when roleType is custom',
        );
      }

      //verify custom role exists and belongs to user's organisation
      const customRole = await this.customRoleRepository.findOne({
        where: {
          roleId: dto.customRoleId,
          organisationId: user.organisationId!,
          isActive: true,
        },
      });

      if (!customRole) {
        throw new NotFoundException(
          'Custom role not found or not active in this organisation',
        );
      }

      await this.userRepository.update(userId, {
        customRoleId: dto.customRoleId,
        role: eROLE.BOARD_MEMBER, //keep a default system role as fallback
      });

      console.log(
        `User ${user.email} assigned custom role: ${customRole.roleName} by ${assignedBy}`,
      );

      const updatedUser = await this.userRepository.findOne({
        where: { userId },
        relations: ['customRole'],
      });

      await this.cacheInvalidator.invalidate(CacheKeys.userBaseKey);

      return new ResponseObject({
        statusCode: HttpStatus.OK,
        message: `Custom role ${customRole.roleName} assigned successfully`,
        data: removeSensitiveData(updatedUser!),
      });
    }

    throw new BadRequestException('Invalid roleType');
  }

  //get user's effective permissions
  async getUserPermissions(userId: string) {
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['customRole'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    let permissions;
    //if user has custom role, return those permissions
    if (user.customRole) {
      permissions = {
        roleType: 'custom',
        roleName: user.customRole.roleName,
        permissions: user.customRole.permissions,
      };
    } else {
      //otherwise return system role permissions
      permissions = {
        roleType: 'system',
        roleName: user.role,
        permissions: this.getSystemRolePermissions(user.role),
      };
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'User permissions retrieved successfully',
      data: permissions,
    });
  }

  //helper method for system role permissions
  private getSystemRolePermissions(role: eROLE): any {
    const permissionsMap = {
      [eROLE.SUPER_ADMIN]: { all: true },
      [eROLE.ORG_ADMIN]: {
        meetings: { create: true, read: true, update: true, delete: true },
        documents: { create: true, read: true, update: true, delete: true },
        users: { create: true, read: true, update: true, delete: true },
        resolutions: { create: true, read: true, update: true, delete: true },
        reports: { view: true, export: true },
      },
      [eROLE.SECRETARY]: {
        meetings: { create: true, read: true, update: true, delete: false },
        documents: { create: true, read: true, update: true, delete: false },
        resolutions: {
          create: false,
          read: true,
          update: false,
          delete: false,
          vote: false,
        },
        reports: { view: true, export: false },
      },
      [eROLE.BOARD_MEMBER]: {
        meetings: { read: true, create: false, update: false, delete: false },
        documents: { read: true, create: false, update: false, delete: false },
        resolutions: {
          read: true,
          create: false,
          vote: true,
          update: false,
          delete: false,
        },
        reports: { view: true, export: false },
      },
    };

    return permissionsMap[role] || {};
  }

  async bulkDelete(user: RequestWithUser, userIds: string[]) {
    const uniqueIds = [...new Set(userIds)];
    const targets = await this.userRepository.find({
      where: { userId: In(uniqueIds) },
      select: ['userId', 'role', 'organisationId'],
    });

    if (targets.length !== uniqueIds.length) {
      throw new NotFoundException('One or more users were not found');
    }

    if (
      user.role !== eROLE.SUPER_ADMIN &&
      targets.some((x) => x.organisationId !== user.organisationId)
    ) {
      throw new ForbiddenException(
        'Cannot delete users outside your organisation',
      );
    }
    if (targets.some((x) => x.role === eROLE.SUPER_ADMIN)) {
      throw new ForbiddenException(
        'super-admin accounts cannot be bulk deleted',
      );
    }

    await this.userRepository.delete({ userId: In(uniqueIds) });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Users deleted',
      data: { deletedIds: uniqueIds },
    });
  }
}
