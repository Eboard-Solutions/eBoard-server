import {
  ForbiddenException,
  Injectable,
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

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
    @InjectRepository(Organisation) private OrgRepo: Repository<Organisation>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private dataSource: DataSource,
  ) {}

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
        expiresIn: this.configService.getOrThrow('JWT_ACCESS_EXPIRY'),
      }),

      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_TOKEN'),
        expiresIn: this.configService.getOrThrow('JWT_REFRESH_EXPIRY'),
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
  ): Promise<{ at: string; rt: string }> {
    const foundUser = await this.userRepository.findOneBy({ userId: userId });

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

    return this.genTokens(foundUser);
  }

  //login user
  async loginUser(dto: LoginDto) {
    //fetch org and user in parallel performance
    const [org, user] = await Promise.all([
      this.OrgRepo.findOne({
        where: { orgCode: dto.orgCode, isActive: true },
        select: ['organisationId', 'orgCode', 'status'],
      }),
      this.userRepository.findOne({
        where: { email: dto.email },
        select: [
          'userId',
          'email',
          'password',
          'organisationId',
          'status',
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
      throw new ForbiddenException('Organisation access suspended');
    }
    // validate user account status
    if (user.status === UserStatus.INVITED) {
      throw new ForbiddenException(
        'Account activation required. Please check your email.',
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

    return this.genTokens(user);
  }

  //login super admin
  async loginSuperAdmin(dto: SuperAdminLoginDto) {
    //debugging log
    //check if any super admin exists with given email
    const userByEmail = await this.userRepository.findOne({
      where: { email: dto.email },
      select: ['userId', 'email', 'role', 'status'],
    });

    console.log('user search by email only:', {
      found: !!userByEmail,
      email: userByEmail?.email,
      role: userByEmail?.role,
      expectedRole: eROLE.SUPER_ADMIN,
      rolesMatch: userByEmail?.role === eROLE.SUPER_ADMIN,
    });

    //check if any super admin exists (for verification)
    const anySuperAdmin = await this.userRepository.findOne({
      where: { role: eROLE.SUPER_ADMIN },
      select: ['userId', 'email', 'role'],
    });

    console.log('Any super admin in DB:', {
      exists: !!anySuperAdmin,
      email: anySuperAdmin?.email,
      user: anySuperAdmin?.userId,
    });

    const user = await this.userRepository.findOne({
      where: {
        email: dto.email,
        role: eROLE.SUPER_ADMIN,
      },
      select: ['userId', 'email', 'password', 'status', 'role'],
    });

    //debugging log
    console.log('Found user:', {
      found: !!user,
      userId: user?.userId,
      email: user?.email,
      hashedPassword: user?.password,
      status: user?.status,
      role: user?.role,
    });

    console.log('Password comparison:', {
      inputPassword: dto.password,
      hasStoredPassword: !!user?.password,
      storedPasswordLength: user?.password?.length,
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
    return this.genTokens(user);
  }

  //logout user
  async logoutUser(userId: string) {
    const user = await this.userRepository.findOneBy({ userId });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    await this.userRepository.update(userId, { refreshToken: undefined });
  }

  //delete user
  async deleteAccont(userId: string): Promise<void> {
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
  }
}
