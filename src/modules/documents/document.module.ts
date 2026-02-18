import { Module } from '@nestjs/common';
import { DocumentService } from './document.service';
import { DocumentController } from './document.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentEntity } from './entities/document.entity';
import { AuthModule } from '../auth/auth.module';
import { StorageService } from 'src/storage/storage.service';

@Module({
  imports:[
    TypeOrmModule.forFeature([DocumentEntity]),
    AuthModule
  ],
  controllers: [DocumentController],
  providers: [DocumentService, StorageService],
})
export class DocumentModule {}
