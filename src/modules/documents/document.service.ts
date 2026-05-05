import {
  BadRequestException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { DocumentEntity } from './entities/document.entity';
import { StorageService } from 'src/storage/storage.service';
import { StorageDirectory } from 'src/common/enums/storage-directory.enum';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { CacheInvalidators } from 'src/common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';

@Injectable()
export class DocumentService {
  constructor(
    @InjectRepository(DocumentEntity)
    private readonly documentRepository: Repository<DocumentEntity>,
    private readonly storageService: StorageService,
    private cacheInvalidator: CacheInvalidators
  ) {}

  async findAll(
    user: RequestWithUser,
    query: string = '',
    level: string = 'All',
    page: number = 1,
  ) {
    const limit = 10;
    const skip = (page - 1) * limit;

    const qb = this.documentRepository
      .createQueryBuilder('document')
      // Explicitly select all fields including those marked select:false
      // so that organisationId WHERE clause works and version/uploadedBy
      // are available in the response.
      .addSelect('document.organisationId')
      .addSelect('document.uploadedBy')
      .addSelect('document.version')
      .addSelect('document.createdAt');

    // Scope to the org admin's organisation — every member of the same org
    // can see all documents belonging to that org.
    if (user.organisationId) {
      qb.where('document.organisationId = :organisationId', {
        organisationId: user.organisationId,
      });
    }

    if (query) {
      qb.andWhere(
        new Brackets((inner) => {
          inner
            .where('document.title ILIKE :query', { query: `%${query}%` })
            .orWhere('document.fileName ILIKE :query', { query: `%${query}%` });
        }),
      );
    }

    if (level && level !== 'All') {
      qb.andWhere('document.accessLevel = :level', {
        level: level.toUpperCase(),
      });
    }

    qb.orderBy('document.createdAt', 'DESC').take(limit).skip(skip);

    const [documents, total] = await qb.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Documents retrieved successfully',
      data: documents,
      pageInfo: {
        totalRecords: total,
        totalPages: totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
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
        // Always overwrite file fields from the actual uploaded file —
        // values sent in the DTO are placeholders only.
        fileUrl: result.url,
        fileName: result.fileName ?? file.originalname,
        fileSize: file.size,
        fileType: file.mimetype,
        organisationId: user.organisationId,
        // uploadedBy comes from the JWT, not the DTO
        uploadedBy: user.userId,
        // uploadedByName: pulled from JWT payload role field as fallback;
        // ideally the JWT payload should include the user's display name.
        // For now we use email or a role label so the field is never blank.
        uploadedByName: (user as any).firstName
          ? `${(user as any).firstName} ${(user as any).lastName ?? ''}`.trim()
          : ((user as any).email ?? user.role ?? 'Unknown'),
        version: 1,
      });

      const savedDocument = await this.documentRepository.save(document);

      await this.cacheInvalidator.invalidate(CacheKeys.documents)
      return new ResponseObject({
        statusCode: HttpStatus.CREATED,
        message: 'Document saved successfully',
        data: savedDocument,
      });
    } catch (error) {
      await this.storageService.deleteFile(result.url);
      throw new InternalServerErrorException(
        'Failed to save document record, upload reverted',
      );
    }
  }

  async findOne(user: RequestWithUser, id: string) {
    const document = await this.documentRepository
      .createQueryBuilder('document')
      .addSelect('document.organisationId')
      .addSelect('document.uploadedBy')
      .addSelect('document.version')
      .addSelect('document.createdAt')
      .where('document.id = :id', { id })
      .andWhere('document.organisationId = :organisationId', {
        organisationId: user.organisationId,
      })
      .getOne();

    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Document retrieved successfully',
      data: document,
    });
  }

  async update(
    user: RequestWithUser,
    id: string,
    updateDto: UpdateDocumentDto,
    file?: Express.Multer.File,
  ) {
    // Org admins can update any document in their organisation,
    // not just their own — scope by organisationId only.
    const existingDocument = await this.documentRepository
      .createQueryBuilder('document')
      .addSelect('document.organisationId')
      .addSelect('document.uploadedBy')
      .addSelect('document.version')
      .where('document.id = :id', { id })
      .andWhere('document.organisationId = :organisationId', {
        organisationId: user.organisationId,
      })
      .getOne();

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
      updateDto.fileName = storageResult.fileName ?? file.originalname;
      updateDto.fileSize = file.size;
      updateDto.fileType = file.mimetype;
      updateDto.version = (existingDocument.version || 1) + 1;
    }

    const updatedDocument = await this.documentRepository.preload({
      id,
      organisationId: user.organisationId,
      ...updateDto,
    });

    if (!updatedDocument) {
      throw new BadRequestException('Failed to update document');
    }

    const saved = await this.documentRepository.save(updatedDocument);

    await this.cacheInvalidator.invalidate(CacheKeys.documents)
    await this.cacheInvalidator.invalidate(CacheKeys.document(saved.id))

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Document updated successfully',
      data: saved,
    });
  }

  async remove(user: RequestWithUser, id: string) {
    // Org admins can delete any document in their organisation
    const document = await this.documentRepository
      .createQueryBuilder('document')
      .addSelect('document.organisationId')
      .addSelect('document.uploadedBy')
      .where('document.id = :id', { id })
      .andWhere('document.organisationId = :organisationId', {
        organisationId: user.organisationId,
      })
      .getOne();

    if (!document) {
      throw new NotFoundException('Document not found or already deleted');
    }

    const fileUrl = document.fileUrl;
    const deleted = await this.documentRepository.remove(document);

    if (fileUrl) {
      await this.storageService.deleteFile(fileUrl);
    }

    await this.cacheInvalidator.invalidate(CacheKeys.documents)
    await this.cacheInvalidator.invalidate(CacheKeys.document(id))

    return {
      statusCode: HttpStatus.OK,
      message: 'Document deleted successfully',
      data: deleted,
    };
  }

  async removeMany(user: RequestWithUser, ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No IDs provided for deletion');
    }

    // Scope to org — admins can bulk-delete any docs in their organisation
    const documentsToRemove = await this.documentRepository
      .createQueryBuilder('document')
      .addSelect('document.organisationId')
      .addSelect('document.uploadedBy')
      .where('document.id IN (:...ids)', { ids })
      .andWhere('document.organisationId = :organisationId', {
        organisationId: user.organisationId,
      })
      .getMany();

    if (documentsToRemove.length === 0) {
      throw new NotFoundException('No documents found with the provided IDs');
    }

    const fileUrls = documentsToRemove
      .map((doc) => doc.fileUrl)
      .filter((url) => !!url);

    const deletedItems =
      await this.documentRepository.remove(documentsToRemove);

    if (fileUrls.length > 0) {
      await this.storageService.deleteFiles(fileUrls);
    }

    await this.cacheInvalidator.invalidate(CacheKeys.documents)
    for(const id in ids) {
      await this.cacheInvalidator.invalidate(CacheKeys.document(id))
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `${deletedItems.length} documents deleted successfully`,
      data: deletedItems,
    });
  }
}
