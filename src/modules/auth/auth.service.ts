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
    const org = await this.OrgRepo.findOne({
      where: { orgCode: dto.orgCode, isActive: true },
      // select: ['organisationId', 'orgCode', 'name', 'isActive', 'createdAt', 'updatedAt'],
    });

    if (!org) {
      throw new UnauthorizedException('Invalid organisation code');
    }

    const user = await this.userRepository.findOne({
      where: {
        email: dto.email,
        organisationId: org.organisationId,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User account is not active');
    }

    const passwordMatch = await compareHashData(dto.password, user.password);

    if (!passwordMatch) {
      throw new UnauthorizedException('Wrong Password');
    }

    const organisation = await this.OrgRepo.findOne({
      where: {
        organisationId: org.organisationId,
      },
    });

    if (!organisation) {
      throw new UnauthorizedException('Organisation not found');
    }

    if (organisation.status !== OrgStatus.APPROVED) {
      throw new ForbiddenException('Organisation not approved');
    }

    user.lastLogin = new Date();
    await this.userRepository.save(user);

    return this.genTokens(user);
  }

  //login super admin
  async loginSuperAdmin(dto: SuperAdminLoginDto) {
    const user = await this.userRepository.findOne({
      where: {
        email: dto.email,
        role: eROLE.SUPER_ADMIN,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User account is not active');
    }

    const passwordMatch = await compareHashData(dto.password, user.password);

    if (!passwordMatch) {
      throw new UnauthorizedException('Wrong Password');
    }

    user.lastLogin = new Date();
    await this.userRepository.save(user);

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
