import { Module } from '@nestjs/common';
import { SettingService } from './setting.service';
import { SettingController } from './setting.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrganizationSettingEntity } from './entities/organization-setting.entity';
import { AuthModule } from '../auth/auth.module';
import { StorageService } from 'src/storage/storage.service';
import { CacheInvalidatorsModule } from 'src/common/helper/cache/cacheInvalidator.helper';

@Module({
  imports: [TypeOrmModule.forFeature([OrganizationSettingEntity]), AuthModule, CacheInvalidatorsModule],
  controllers: [SettingController],
  providers: [SettingService, StorageService],
})
export class SettingModule {}
