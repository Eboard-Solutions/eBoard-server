import { Module } from '@nestjs/common';
import { ResolutonsService } from './resolutons.service';
import { ResolutonsController } from './resolutons.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Resolution } from './entities/resolution.entity';
import { ResolutionVote } from './entities/resolutonVote.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Resolution, ResolutionVote])
  ],
  controllers: [ResolutonsController],
  providers: [ResolutonsService],
})
export class ResolutonsModule {}
