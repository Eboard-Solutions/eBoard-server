import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Like, Repository } from 'typeorm';
import { DocumentEntity } from './entities/document.entity';
import { StorageService } from 'src/storage/storage.service';
import { StorageDirectory } from 'src/common/enums/storage-directory.enum';
import { ResponseObject } from 'src/common/interfaces/api-response';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { use } from 'passport';

@Injectable()
export class DocumentService {
  constructor(
    @InjectRepository(DocumentEntity)
    private readonly documentRepository: Repository<DocumentEntity>,
    private readonly storageService: StorageService,
  ) {}

  async findAll(
    user: RequestWithUser,
    query: string = '',
    level: string = 'All',
    page: number = 1,
  ) {
    const limit = 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.documentRepository.createQueryBuilder('document');

    if (user.organisationId) {
      queryBuilder.where('document.organisationId = :organisationId', {
        organisationId: user.organisationId,
      });
    }

    if (query) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('document.title LIKE :query', {
            query: `%${query}%`,
          }).orWhere('document.fileName LIKE :query', { query: `%${query}%` });
        }),
      );
    }

    if (level && level !== 'All') {
      queryBuilder.andWhere('document.accessLevel = :level', {
        level: level.toUpperCase(),
      });
    }

    queryBuilder.orderBy('document.createdAt', 'DESC').take(limit).skip(skip);

    const [documents, total] = await queryBuilder.getManyAndCount();

    return {
      message: 'Documents retrieved successfully',
      statusCode: 200,
      data: documents,
      pageSize: limit,
      totalRecords: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    };
  }

  async create(
    user: RequestWithUser,
    dto: CreateDocumentDto,
    file: Express.Multer.File,
  ) {
    const result = await this.storageService.uploadFile(
      user.organisationId,
      file,
      StorageDirectory.DOCUMENTS,
    );

    if (!result) {
      throw new InternalServerErrorException('Upload failed');
    }

    try {
      const document = this.documentRepository.create({
        ...dto,
        fileUrl: result.url,
        fileName: result.fileName,
        fileSize: file.size,
        fileType: file.mimetype,
        organisationId: user.organisationId,
        uploadedBy: user.userId,
        version: 1,
      });

      const savedDocument = await this.documentRepository.save(document);

      return {
        message: 'Document saved successfully',
        data: savedDocument,
      };
    } catch (error) {
      await this.storageService.deleteFile(result.url);
      throw new InternalServerErrorException(
        'Failed to save document record, upload reverted',
      );
    }
  }

  async findOne(user: RequestWithUser, id: string) {
    const document = await this.documentRepository.findOne({
      where: {
        id: id,
        organisationId: user.organisationId,
      },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    return {
      data: document,
    };
  }

  async update(
    user: RequestWithUser,
    id: string,
    updateDto: UpdateDocumentDto,
    file?: any,
  ) {
    const existingDocument = await this.documentRepository.findOne({
      where: {
        id: id,
        organisationId: user.organisationId,
      },
    });

    if (!existingDocument) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    if (file) {
      const storageResult = await this.storageService.uploadFile(
        user.organisationId,
        file,
        StorageDirectory.DOCUMENTS,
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
      organisationId: user.organisationId,
      ...updateDto,
    });

    if (!updatedDocument) {
      throw Error('Failed to update');
    }

    const saved = await this.documentRepository.save(updatedDocument);

    return {
      message: 'Document updated successfully',
      data: saved,
    };
  }

  async remove(user: RequestWithUser, id: string) {
    const document = await this.documentRepository.findOne({
      where: {
        id: id,
        organisationId: user.organisationId,
      },
    });

    if (!document) {
      throw Error('Failed, document does not exist');
    }

    const deleted = await this.documentRepository.remove(document);

    await this.storageService.deleteFile(deleted.fileUrl);

    return {
      message: 'Document deleted successfully',
      data: deleted,
    };
  }

  async removeMany(user: RequestWithUser, ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No IDs provided for deletion');
    }

    const documentsToRemove = await this.documentRepository.find({
      where: {
        id: In(ids),
        organisationId: user.organisationId,
      },
    });

    if (documentsToRemove.length === 0) {
      throw new NotFoundException('No documents found with the provided IDs');
    }

    const deletedItems =
      await this.documentRepository.remove(documentsToRemove);

    const fileUrls = documentsToRemove
      .map((doc) => doc.fileUrl)
      .filter((url) => url !== null && url !== undefined);

    await this.storageService.deleteFiles(fileUrls);

    return {
      message: `${deletedItems.length} documents deleted successfully`,
      data: deletedItems,
    };
  }
}
