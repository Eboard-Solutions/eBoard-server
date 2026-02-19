import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Organisation } from '../organisations/entities/organisation.entity';
import { OrganisationsModule } from '../organisations/organisations.module';
import { DatabaseModule } from 'src/config/database/database.module';
import { AtStrategy } from './strategies';

@Module({
  imports: [
    UsersModule,
    OrganisationsModule,
    DatabaseModule,
    TypeOrmModule.forFeature([User, Organisation]),
    JwtModule.register({
      global: true,
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AtStrategy, JwtModule],
  exports: [AuthService],
})
export class AuthModule {}
