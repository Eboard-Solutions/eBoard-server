import { Module } from '@nestjs/common';
import { CustomRolesService } from './custom-roles.service';
import { CustomRolesController } from './custom-roles.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomRole } from './entities/custom-role.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CustomRole])],
  controllers: [CustomRolesController],
  providers: [CustomRolesService],
  exports: [CustomRolesService],
})
export class CustomRolesModule {}
