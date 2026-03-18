import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Repository, DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { compareHashData, hashData } from 'src/common/helper/hashdata.helper';
import { Organisation } from '../organisations/entities/organisation.entity';
import { LoginDto } from './dto/login.dto';
import { OrgStatus, UserStatus } from 'src/common/enums/status.enum';
import { SuperAdminLoginDto } from './dto/superAdmin-login.dto';
import { eROLE } from 'src/common/enums/role.enums';
import {
  ForgotPasswordDto,
  ForgotPasswordSuperAdminDto,
} from './dto/fogotPassword.dto';
import { ResetPasswordDto } from './dto/resetPassword.dto';
import * as crypto from 'crypto';
import { RegisterOrgAdminDto } from './dto/registerOrgAdmin.dto';
import { LoginOrgAdminDto } from './dto/loginOrgAdmin.dto';
import { safeData, removeSensitiveData } from 'src/common/helper/user.helper';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ActivateAccountDto } from './dto/activate-account.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { EmailService } from '../email/email.service';
import { ResponseObject } from '../../common/api-response.model';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
    @InjectRepository(Organisation) private OrgRepo: Repository<Organisation>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private dataSource: DataSource,
  ) { }

  //generate reset token
  private generateResetToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  //generate access tokens and refresh tokens
  private async genTokens(user: User): Promise<{ at: string; rt: string }> {
    const payload = {
      sub: user.userId,
      email: user.email,
      role: user.role,
      organisationId: user.organisationId,
    };

    const [at, rt] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_TOKEN'),
        expiresIn: this.configService.getOrThrow('JWT_ACCESS_TOKEN_EXPIRY'),
      }),

      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_TOKEN'),
        expiresIn: this.configService.getOrThrow('JWT_REFRESH_TOKEN_EXPIRY'),
      }),
    ]);

    await this.saveRt(user.userId, rt);

    return { at, rt };
  }

  //save refresh tokens
  private async saveRt(userId: string, rt: string) {
    const hashRt = await hashData(rt);
    await this.userRepository.update(userId, { refreshToken: hashRt });
  }

  //refresh tokens
  async refreshTokens(
    userId: string,
    rt: string,
  ): Promise<ResponseObject<{ accessToken: string; refreshToken: string }>> {
    const foundUser = await this.userRepository.findOne({
      where: { userId },
      select: ['userId', 'email', 'role', 'refreshToken', 'status'],
    });

    if (!foundUser || !foundUser.refreshToken) {
      throw new UnauthorizedException('Access Denied');
    }

    if (foundUser.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User account is not active');
    }

    if (!foundUser.refreshToken) {
      throw new UnauthorizedException(
        'No refresh token found, please login again',
      );
    }

    const rtMatch = await compareHashData(rt, foundUser.refreshToken);

    if (!rtMatch) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    await this.userRepository.update(foundUser.userId, {
      lastLogin: new Date(),
    });
    const tokens = await this.genTokens(foundUser);
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: {
        accessToken: tokens.at,
        refreshToken: tokens.rt,
      },
    });
  }

  //introspect token
  async introspectToken(token: string): Promise<{
    active: boolean;
    userId?: string;
    email?: string;
    role?: eROLE;
    organisationId?: string;
    exp?: number;
  }> {
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        email: string;
        role: eROLE;
        organisationId: string;
        exp: number;
      }>(token, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_TOKEN'),
      });

      //check if user still exist and is active
      const user = await this.userRepository.findOne({
        where: { userId: payload.sub },
        select: ['userId', 'status'],
      });

      if (!user || user.status !== UserStatus.ACTIVE) {
        return { active: false };
      }

      return {
        active: true,
        userId: payload.sub,
        email: payload.email,
        role: payload.role,
        organisationId: payload.organisationId,
        exp: payload.exp,
      };
    } catch (error) {
      console.log('Token introspection failed:', error);
      return {
        active: false,
      };
    }
  }

  //register organisation admin
  async signup(dto: RegisterOrgAdminDto): Promise<ResponseObject<safeData>> {
    //check if email exists(global check)
    const existingUser = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    //hash password
    const hashedPassword = await hashData(dto.password);

    //create active org (no organisation yet)
    const orgAdmin = this.userRepository.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      password: hashedPassword,
      role: eROLE.ORG_ADMIN,
      status: UserStatus.ACTIVE,
      organisationId: null,
      mustChangePassword: false,
    });

    //remove sensitive data before saving

    const savedOrgAdmin = await this.userRepository.save(orgAdmin);

    console.log(`OrgAdmin registered: ${dto.email} (pending org creation)`);

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message:
        'Account created successfully. please register your organisation to continue.',
      data: removeSensitiveData(savedOrgAdmin),
    });
  }

  //login user
  async loginUser(dto: LoginDto): Promise<
    ResponseObject<{
      user: any;
      accessToken: string;
      refreshToken: string;
    }>
  > {
    //fetch org and user in parallel performance
    const [org, user] = await Promise.all([
      this.OrgRepo.findOne({
        where: { orgCode: dto.orgCode, isActive: true },
        select: ['organisationId', 'orgCode', 'organisationName', 'status'],
      }),
      this.userRepository.findOne({
        where: { email: dto.email },
        select: [
          'userId',
          'email',
          'password',
          'organisationId',
          'status',
          'role',
          'mustChangePassword',
        ],
      }),
    ]);

    //generic error message to prevent enumaration attacks
    const invalidCredsError = new UnauthorizedException('Invalid credentials');

    if (!org) {
      //constant-time comparison: always check password
      await compareHashData(dto.password, '$2b$10$dummyHashToPreventTiming');
      throw invalidCredsError;
    }

    if (!user || user.organisationId !== org.organisationId) {
      await compareHashData(dto.password, '$2b$10$dummyHashToPreventTiming');
      throw invalidCredsError;
    }

    //check organisation approval before user validation
    if (org.status !== OrgStatus.APPROVED) {
      throw new ForbiddenException(
        `Organisation access ${org.status.toLowerCase()}. please contact support`,
      );
    }
    // validate user account status
    if (user.status === UserStatus.INVITED) {
      throw new ForbiddenException(
        'Account activation required. Please check your email.',
      );
    }

    // Check user status
    if (user.status === UserStatus.PENDING) {
      throw new ForbiddenException(
        'Your organization is pending approval. You will be notified once approved.',
      );
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Account is not active');
    }

    if (user.mustChangePassword) {
      throw new ForbiddenException(
        'Password change required. Please reset your password.',
      );
    }

    const passwordMatch = await compareHashData(dto.password, user.password);
    if (!passwordMatch) {
      //TODO: Implement rate limiting/account lockout here
      //await this.loginAttemptService.recordFailure(user.userId);
      throw invalidCredsError;
    }

    //update lastlogin automatically to avoid race conditions
    await this.userRepository.update(user.userId, { lastLogin: new Date() });

    const tokens: { at: string; rt: string } = await this.genTokens(user);
    const newUser = removeSensitiveData(user);
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: {
        user: newUser,
        accessToken: tokens.at,
        refreshToken: tokens.rt,
      },
    });
  }

  //login Org admin
  async loginOrgAdmin(dto: LoginOrgAdminDto): Promise<
    ResponseObject<{
      user: any;
      accessToken: string;
      refreshToken: string;
    }>
  > {
    const user = await this.userRepository.findOne({
      where: {
        email: dto.email,
        role: eROLE.ORG_ADMIN,
      },
      select: [
        'userId',
        'email',
        'password',
        'status',
        'role',
        'organisationId',
        'mustChangePassword',
        'firstName',
        'lastName',
      ],
      relations: ['organisation'],
    });

    const invalidCredsError = new UnauthorizedException('Invalid credentials');

    if (!user) {
      await compareHashData(dto.password, '$2b$10$dummyHashToPreventTiming');
      throw invalidCredsError;
    }

    // //allow login regardless of org status
    // if (
    //   user.status === UserStatus.PENDING ||
    //   user.status === UserStatus.SUSPENDED
    // ) {
    //   throw new UnauthorizedException('Account is not active');
    // }
    const allowedStatuses = [UserStatus.ACTIVE, UserStatus.PENDING];

    if (!allowedStatuses.includes(user.status)) {
      throw new UnauthorizedException(`
        Account is ${user.status.toLowerCase()}. Please contact support.`);
    }

    if (user.mustChangePassword) {
      throw new ForbiddenException('Password change required');
    }

    const passwordMatch = await compareHashData(dto.password, user.password);

    if (!passwordMatch) throw invalidCredsError;

    await this.userRepository.update(user.userId, { lastLogin: new Date() });

    //generate tokens for additional metadata
    const tokens = await this.genTokens(user);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: {
        accessToken: tokens.at,
        refreshToken: tokens.rt,
        user: {
          userId: user.userId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          hasOrganisation: !!user.organisationId,
          organisationStatus: user.organisation?.status || null,
          orgCode: user.organisation?.orgCode || null,
        },
      },
    });
  }

  //login super admin
  async loginSuperAdmin(dto: SuperAdminLoginDto): Promise<
    ResponseObject<{
      user: any;
      accessToken: string;
      refreshToken: string;
    }>
  > {
    const user = await this.userRepository.findOne({
      where: {
        email: dto.email,
        role: eROLE.SUPER_ADMIN,
      },
      select: ['userId', 'email', 'password', 'status', 'role'],
    });

    const invalidCredsError = new UnauthorizedException('Invalid credentials');

    if (!user) {
      //timing-safe dummy comparison
      await compareHashData(dto.password, '$2b$10$dummyHashToPreventTiming');
      throw invalidCredsError;
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User account is not active');
    }

    const passwordMatch = await compareHashData(dto.password, user.password);

    console.log('Password match result:', passwordMatch);

    if (!passwordMatch) {
      throw invalidCredsError;
    }

    await this.userRepository.update(user.userId, { lastLogin: new Date() });
    const tokens = await this.genTokens(user);

    const newUser = removeSensitiveData(user);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: {
        accessToken: tokens.at,
        refreshToken: tokens.rt,
        user: newUser,
      },
    });
  }

  //get current user
  async getCurrentUser(userId: string): Promise<ResponseObject<Partial<User>>> {
    const user = await this.userRepository.findOne({
      where: { userId },
      select: [
        'userId',
        'email',
        'firstName',
        'lastName',
        'role',
        'phoneNumber',
        'profilePictureUrl',
        'title',
        'organisation',
        'organisationId',
        'status',
        'lastLogin',
        'createdAt',
      ],
      relations: ['organisation'],
    });
    if (!user) throw new NotFoundException('User not found');

    if (user.status !== UserStatus.ACTIVE)
      throw new UnauthorizedException('Account not active');

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: removeSensitiveData(user),
    });
  }

  //update user profile
  async updateMyProfile(
    userId: string,
    updateDto: UpdateProfileDto,
  ): Promise<ResponseObject<Partial<User>>> {
    const user = await this.userRepository.findOne({
      where: { userId },
      select: ['userId', 'email', 'status'],
    });

    if (!user) throw new UnauthorizedException('user not authorized');

    if (user.status !== UserStatus.ACTIVE)
      throw new UnauthorizedException('Account not active');

    //check if there are any fields to update
    const fieldsToUpdate = Object.keys(updateDto).filter(
      (key) => updateDto[key] !== undefined,
    );

    if (fieldsToUpdate.length == 0)
      throw new BadRequestException('No fields  provided for update');

    //update only allowed fields
    await this.userRepository.update(userId, updateDto);

    const updateUser = await this.userRepository.findOne({
      where: { userId },
      select: [
        'userId',
        'firstName',
        'lastName',
        'email',
        'role',
        'title',
        'phoneNumber',
        'profilePictureUrl',
        'status',
      ],
    });

    if (!updateUser)
      throw new BadGatewayException('Error fetching updated user');

    console.log(`User ${user.email} updated their profile`);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Profile updated successfully',
      data: removeSensitiveData(updateUser),
    });
  }

  //logout user
  async logoutUser(userId: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { userId },
      select: ['userId', 'email'],
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    //clear refresh token to invalidate all sessions
    await this.userRepository.update(userId, { refreshToken: undefined });
    return { message: 'Logged out successfuly' };
  }

  //forgot password for normal user
  async forgotPassword(
    forgotDto: ForgotPasswordDto,
  ): Promise<ResponseObject<void>> {
    const [org, user] = await Promise.all([
      this.OrgRepo.findOne({
        where: { orgCode: forgotDto.orgCode, isActive: true },
        select: ['organisationId', 'orgCode', 'status'],
      }),
      this.userRepository.findOne({
        where: { email: forgotDto.email },
        select: [
          'userId',
          'email',
          'organisationId',
          'status',
          'firstName',
          'lastName',
        ],
      }),
    ]);

    //generic response message to prevent enumeration attacks
    const successMessage = {
      message:
        'If the email is registered, a password reset link has been sent.',
    };

    //check if org exists
    if (!org) {
      console.log(
        `Password reset requested for non-existing org code: ${forgotDto.orgCode}`,
      );
      return new ResponseObject({
        statusCode: HttpStatus.OK,
        message: successMessage.message,
      });
    }

    //check if user exists and belongs to the org
    if (!user || user.organisationId !== org.organisationId) {
      console.log(
        `Password reset requested for non-existing user or mismatched org. Email: ${forgotDto.email}, OrgCode: ${forgotDto.orgCode}`,
      );
      return new ResponseObject({
        statusCode: HttpStatus.OK,
        message: successMessage.message,
      });
    }

    //don't allow password reset for non-active users
    if (user.status !== UserStatus.ACTIVE) {
      console.log(
        `Password reset requested for non-active user. UserId: ${user.userId}, Status: ${user.status}`,
      );
      return new ResponseObject({
        statusCode: HttpStatus.OK,
        message: successMessage.message,
      });
    }

    //generate reset token
    const resetToken = this.generateResetToken();
    const hashedToken = await hashData(resetToken);
    const expiryDate = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

    await this.userRepository.update(user.userId, {
      passwordResetToken: hashedToken,
      passwordResetTokenExpiry: expiryDate, //1 hour expiry
    });

    //TODO: Send password reset email with the resetToken
    this.emailService
      .sendPasswordReset(
        { email: user.email, name: user.firstName },
        { firstName: user.firstName, resetToken: resetToken },
      )
      .catch((err) =>
        console.error('Failed to send password reset email:', err),
      );

    //TODO: to be removed in production
    console.log(
      `Password reset token for userId ${user.userId}: ${resetToken} (valid for 1 hour)`,
    );

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: successMessage.message,
    });
  }

  //forgot password for super admin
  async ForgotPasswordSuperAdmin(
    dto: ForgotPasswordSuperAdminDto,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { email: dto.email, role: eROLE.SUPER_ADMIN },
      select: ['userId', 'email', 'status', 'firstName', 'lastName'],
    });

    //generic msg
    const successMessage = {
      message:
        'if the user exists a password reset has been sent to there email',
    };

    if (!user) {
      console.log(
        `Super admin password reset attempted for non-existing user: ${dto.email}`,
      );
      return successMessage;
    }
    if (user.status !== UserStatus.ACTIVE) {
      console.log(
        `Super admin password reset attempted for ${user.status} user: ${dto.email}`,
      );
      return successMessage;
    }

    const resetToken = this.generateResetToken();
    const hashedToken = await hashData(resetToken);
    const expiryDate = new Date(Date.now() + 60 * 60 * 1000);

    await this.userRepository.update(user.userId, {
      passwordResetToken: hashedToken,
      passwordResetTokenExpiry: expiryDate,
    });

    //TODO: send email
    this.emailService
      .sendPasswordReset(
        { email: user.email, name: user.firstName },
        { firstName: user.firstName, resetToken },
      )
      .catch((err) =>
        console.error('Failed to send superAdmin password reset email: ', err),
      );

    console.log(
      `Super admin password reset token generated for: ${user.email}`,
    );
    console.debug(`Reset token for ${user.email}: ${resetToken}`);

    return successMessage;
  }

  //reset password
  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    // const hashedToken = await hashData(dto.token);

    //find user with valid token
    const users = await this.userRepository
      .createQueryBuilder('user')
      .where('user.passwordResetToken IS NOT NULL')
      .andWhere('user.passwordResetTokenExpiry > :now', { now: new Date() })
      .select([
        'user.userId',
        'user.email',
        'user.passwordResetToken',
        'user.passwordResetTokenExpiry',
        'user.status',
      ])
      .getMany();

    let user = null as User | null;
    for (const candidate of users) {
      if (!candidate.passwordResetToken) continue;
      if (await compareHashData(dto.token, candidate.passwordResetToken)) {
        user = candidate;
        break;
      }
    }

    if (!user) throw new UnauthorizedException('Invalid or expired reset');
    if (user.status !== UserStatus.ACTIVE)
      throw new UnauthorizedException('Account is not active');

    //hash new password
    const hashedPassword = await hashData(dto.newPassword);

    //update password and clear reset token
    await this.userRepository.update(user.userId, {
      password: hashedPassword,
      passwordResetToken: undefined,
      passwordResetTokenExpiry: undefined,
      mustChangePassword: false,
      passwordChangeAt: new Date(),
      //clear rt to force re-login
      refreshToken: undefined,
    });

    return {
      message: 'Password reset succesful. please login with your new password',
    };
  }

  //change password
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<ResponseObject<void>> {
    const user = await this.userRepository.findOne({
      where: { userId },
      select: ['userId', 'email', 'password', 'status', 'role'],
    });

    if (!user) {
      throw new NotFoundException('user not found');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Account is not active');
    }

    //verify current password
    const passwordMatch = await compareHashData(
      dto.currentPassword,
      user.password,
    );

    if (!passwordMatch) {
      throw new UnauthorizedException('current password is incorrect');
    }

    //check if new password is same as current
    const samePassword = await compareHashData(dto.newPassword, user.password);
    if (samePassword) {
      throw new ForbiddenException(
        'New password must be different from current password',
      );
    }

    //hash new password
    const hashedPassword = await hashData(dto.newPassword);

    //update password
    await this.userRepository.update(userId, {
      password: hashedPassword,
      mustChangePassword: false,
      passwordChangeAt: new Date(),
    });

    //TODO: send email to the user

    this.emailService
      .sendPasswordChanged(
        { email: user.email, name: user.firstName },
        { firstName: user.firstName },
      )
      .catch((err) =>
        console.error('Failed to send password changed email:', err),
      );
    console.log(`Password changed successfully for user: ${user.email}`);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Password changed successfully',
    });
  }

  //activate account (email verification)
  async activateAccount(
    dto: ActivateAccountDto,
  ): Promise<ResponseObject<{ accessToken: string; refreshToken: string }>> {
    //find invited users with an active activation token and then match token securely
    const users = await this.userRepository
      .createQueryBuilder('user')
      .where('user.status = :status', { status: UserStatus.INVITED })
      .andWhere('user.passwordResetToken IS NOT NULL')
      .andWhere('user.passwordResetTokenExpiry > :now', { now: new Date() })
      .select([
        'user.userId',
        'user.email',
        'user.status',
        'user.role',
        'user.organisationId',
        'user.passwordResetToken',
      ])
      .getMany();

    let user = null as User | null;
    for (const candidate of users) {
      if (!candidate.passwordResetToken) continue;
      if (await compareHashData(dto.token, candidate.passwordResetToken)) {
        user = candidate;
        break;
      }
    }

    if (!user) {
      throw new UnauthorizedException('Invalid or expired activation token');
    }

    //hash the new password
    const hashedPassword = await hashData(dto.password);

    //activate user and set password
    await this.userRepository.update(user.userId, {
      password: hashedPassword,
      status: UserStatus.ACTIVE,
      mustChangePassword: false,
      passwordChangeAt: new Date(),
      passwordResetToken: undefined,
      passwordResetTokenExpiry: undefined,
    });

    //generat tokens for immediate login
    const tokens = await this.genTokens(user);

    console.log(`Account activated successfully for user: ${user.email}`);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Account activated successfully',
      data: {
        accessToken: tokens.at,
        refreshToken: tokens.rt,
      },
    });
  }

  //delete user
  async deleteAccount(userId: string): Promise<ResponseObject<void>> {
    const user = await this.userRepository.findOneBy({ userId: userId });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      //delete user
      await queryRunner.manager.delete(User, userId);
      console.log(`User with id ${userId} deleted successfully.`);
      await queryRunner.commitTransaction();
    } catch (error: any) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
    });
  }

  getAuthData(): { organizationId: string } {
    return {
      organizationId: 'orgoo1',
    };
  }
}
