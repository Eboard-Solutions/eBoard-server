import { Module } from '@nestjs/common';
import { MinutesService } from './minutes.service';
import { MinutesController } from './minutes.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Meeting } from '../meetings/entities';
import { Organisation } from '../organisations/entities/organisation.entity';
import { User } from '../users/entities/user.entity';
import { MeetingMinutes, MinuteItem } from './entities';
import { EmailService } from '../email/email.service';
import { CacheInvalidatorsModule } from 'src/common/helper/cache/cacheInvalidator.helper';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Meeting,
      Organisation,
      User,
      MinuteItem,
      MeetingMinutes,
    ]),
    CacheInvalidatorsModule
  ],
  controllers: [MinutesController],
  providers: [MinutesService, EmailService],
  exports: [MinutesService],
})
export class MinutesModule {}
