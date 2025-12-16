import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { DatabaseModule } from 'src/config/database/database.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Organisation } from '../organisations/entities/organisation.entity';
@Module({
  imports: [DatabaseModule, TypeOrmModule.forFeature([User, Organisation])],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
