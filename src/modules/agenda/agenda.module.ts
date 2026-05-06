import { Module } from '@nestjs/common';
import { AgendaService } from './agenda.service';
import { AgendaController } from './agenda.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agenda, AgendaItem } from './entities/index';
import { Meeting } from '../meetings/entities';
import { User } from '../users/entities/user.entity';
import { Organisation } from '../organisations/entities/organisation.entity';
import { CacheInvalidatorsModule } from 'src/common/helper/cache/cacheInvalidator.helper';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agenda, AgendaItem, Meeting, User, Organisation]),
    CacheInvalidatorsModule
  ],
  controllers: [AgendaController],
  providers: [AgendaService],
  exports: [AgendaService],
})
export class AgendaModule {}
