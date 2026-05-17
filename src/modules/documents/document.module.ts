import { Module } from '@nestjs/common';
import { DocumentService } from './document.service';
import { DocumentController } from './document.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentEntity } from './entities/document.entity';
import { AuthModule } from '../auth/auth.module';
import { StorageService } from '../../storage/storage.service';
import { CacheInvalidatorsModule } from '../../common/helper/cache/cacheInvalidator.helper';
import { DocumentVersion } from './entities/document-version.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentEntity, DocumentVersion]), AuthModule, CacheInvalidatorsModule],
  controllers: [DocumentController],
  providers: [DocumentService, StorageService],
})
export class DocumentModule { }
