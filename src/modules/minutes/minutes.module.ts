import { Module } from '@nestjs/common';
import { MinutesService } from './minutes.service';
import { MinutesController } from './minutes.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Meeting } from '../meetings/entities';
import { Organisation } from '../organisations/entities/organisation.entity';
import { User } from '../users/entities/user.entity';
import { MeetingMinutes, MinuteItem } from './entities';
import { EmailService } from '../email/email.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Meeting,
      Organisation,
      User,
      MinuteItem,
      MeetingMinutes,
    ]),
  ],
  controllers: [MinutesController],
  providers: [MinutesService, EmailService],
  exports: [MinutesService],
})
export class MinutesModule {}
