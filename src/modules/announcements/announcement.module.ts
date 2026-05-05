import { Module } from '@nestjs/common';
import { AnnouncementService } from './announcement.service';
import { AnnouncementController } from './announcement.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnnouncementEntity } from './entities/announcement.entity';
import { AuthModule } from '../auth/auth.module';
import { CacheInvalidatorsModule } from 'src/common/helper/cache/cacheInvalidator.helper';

@Module({
  imports: [TypeOrmModule.forFeature([AnnouncementEntity]), AuthModule, CacheInvalidatorsModule],
  controllers: [AnnouncementController],
  providers: [AnnouncementService],
})
export class AnnouncementModule {}
