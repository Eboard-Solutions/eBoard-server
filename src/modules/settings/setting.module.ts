import { Module } from '@nestjs/common';
import { SettingService } from './setting.service';
import { SettingController } from './setting.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrganizationSettingEntity } from './entities/organization-setting.entity';
import { AuthModule } from '../auth/auth.module';
import { StorageService } from 'src/storage/storage.service';

@Module({
  imports:[
    TypeOrmModule.forFeature([OrganizationSettingEntity]),
    AuthModule
  ],
  controllers: [SettingController],
  providers: [SettingService, StorageService],
})
export class SettingModule {}
