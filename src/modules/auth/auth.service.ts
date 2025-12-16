import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Repository, DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { eROLE } from 'src/common/enums/role.enums';
import { ConfigService } from '@nestjs/config';
import { hashData } from 'src/common/helper/hashdata.helper';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private dataSource: DataSource,
  ) {}

  //generate access tokens and refresh tokens
  private async genTokens(userId: string, email: string, role: eROLE) {
    const payload = {
      sub: userId,
      email: email,
      role: role,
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

    return { at, rt };
  }

  //save refresh tokens
  private async saveRt(userId: string, rt: string) {
    const hashRt = await hashData(rt);
    await this.userRepository.update(userId, { refreshToken: hashRt });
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
