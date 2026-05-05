import { Logger, Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { DatabaseModule } from 'src/config/database/database.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Organisation } from '../organisations/entities/organisation.entity';
import { AuthService } from '../auth/auth.service';
import { CustomRole } from '../custom-roles/entities/custom-role.entity';
import { CacheInvalidators, CacheInvalidatorsModule } from 'src/common/helper/cache/cacheInvalidator.helper';

@Module({
  imports: [
    DatabaseModule,
    TypeOrmModule.forFeature([User, Organisation, CustomRole]),
    CacheInvalidatorsModule
  ],
  controllers: [UsersController],
  providers: [UsersService, AuthService, Logger],
  exports: [UsersService],
})
export class UsersModule {}
