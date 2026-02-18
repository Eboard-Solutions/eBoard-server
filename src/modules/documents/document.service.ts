import { BadRequestException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Like, Repository } from 'typeorm';
import { DocumentEntity } from './entities/document.entity';
import { StorageService } from 'src/storage/storage.service';
import { StorageDirectory } from 'src/common/enums/storage-directory.enum';
import { ResponseObject } from 'src/common/interfaces/api-response';

@Injectable()
export class DocumentService {
  constructor(
    @InjectRepository(DocumentEntity)
    private readonly documentRepository: Repository<DocumentEntity>,
     private readonly storageService: StorageService
  ) {}

async findAll(query: string = "", level: string = "All", page: number = 1) {
  const limit = 10;
  const skip = (page - 1) * limit;

  const queryBuilder = this.documentRepository.createQueryBuilder('document');

  if (query) {
    queryBuilder.andWhere(
      new Brackets((qb) => {
        qb.where('document.title LIKE :query', { query: `%${query}%` })
          .orWhere('document.fileName LIKE :query', { query: `%${query}%` });
      }),
    );
  }

  if (level && level !== 'All') {
    queryBuilder.andWhere(
      new Brackets((qb) => {
         queryBuilder.andWhere('document.accessLevel = :level', { 
        level: level.toUpperCase() 
      });
      }),
    );
  }

  queryBuilder
    .orderBy('document.uploadedAt', 'DESC')
    .take(limit)
    .skip(skip);

  const [documents, total] = await queryBuilder.getManyAndCount();

  return {
    message: "Documents retrieved successfully",
    statusCode: 200,
    data: documents,
    pageSize:limit,
    totalRecords:total,
  };
}

async create(dto: CreateDocumentDto, file: Express.Multer.File) {
  const result = await this.storageService.uploadFile(file, StorageDirectory.DOCUMENTS);
  
  if (!result) throw new InternalServerErrorException("Upload failed");

  const document = this.documentRepository.create({
    ...dto,
    fileUrl: result.url,
    folderId: result.folder
  });

  const savedDocument = await this.documentRepository.save(document);

  return {
    message: "Document saved successfully",
    data: savedDocument,
  };
}

  async findOne(id: string) {
    const document = await this.documentRepository.findOneBy({ id });
    
    if (!document) {  
      throw new NotFoundException(`Document with ID ${id} not found`);
    }
    
    return {
      data:document
    }
  }

 async update(
  id: string, 
  updateDto: UpdateDocumentDto, 
  file?: Express.Multer.File 
) {
  const existingDocument = (await this.findOne(id)).data;

  if (file) {
    const storageResult = await this.storageService.uploadFile(
      file, 
      StorageDirectory.DOCUMENTS
    );

    if (existingDocument.fileUrl) {
      await this.storageService.deleteFile(existingDocument.fileUrl);
    }

    updateDto.fileUrl = storageResult.url;
    updateDto.fileName = storageResult.fileName;
    updateDto.fileSize = file.size;
    updateDto.fileType = file.mimetype;
    
    updateDto.version = (existingDocument.version || 1) + 1;
  }

  const updatedDocument = await this.documentRepository.preload({
    id: id,
    ...updateDto,
  });

  if (!updatedDocument) {
    throw new NotFoundException(`Document with ID ${id} not found`);
  }

  const saved = await this.documentRepository.save(updatedDocument);

  return {
    message: "Document updated successfully",
    data: saved
  };
}

 async remove(id: string) {
    const document = await this.findOne(id);
    
    const deleted = await this.documentRepository.remove(document.data);

    await this.storageService.deleteFile(deleted.fileUrl)

    return {
      message: "Document deleted successfully",
      data: deleted 
    };
  }

  async removeMany(ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No IDs provided for deletion');
    }

    const documentsToRemove = await this.documentRepository.findByIds(ids);

    if (documentsToRemove.length === 0) {
      throw new NotFoundException('No documents found with the provided IDs');
    }

    const deletedItems = await this.documentRepository.remove(documentsToRemove);

    const fileUrls = documentsToRemove
    .map(doc => doc.fileUrl)
    .filter(url => url !== null && url !== undefined);

     await this.storageService.deleteFiles(fileUrls)

    return {
      message: `${deletedItems.length} documents deleted successfully`,
      data: deletedItems 
    };
  }

}