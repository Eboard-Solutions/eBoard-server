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
import { StorageService } from '../../storage/storage.service';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { CacheInvalidators } from '../../common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';
import { DocumentVersion } from './entities/document-version.entity';

@Injectable()
export class DocumentService {
  constructor(
    @InjectRepository(DocumentEntity)
    private readonly documentRepository: Repository<DocumentEntity>,
    @InjectRepository(DocumentVersion)
    private readonly versionRepo: Repository<DocumentVersion>,
    private readonly storageService: StorageService,
    private cacheInvalidator: CacheInvalidators,
  ) {}

  //helper function to DRY up statusCode
  private async findDocumentForUser(
    id: string,
    organisationId: string,
    relations: string[] = [],
  ) {
    const document = await this.documentRepository.findOne({
      where: { id, organisationId },
      relations,
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }
    return document;
  }

  async getPreview(user: RequestWithUser, id: string) {
    const document = await this.findDocumentForUser(id, user.organisationId);
    const file = await this.storageService.downloadStream(
      document.activeBlobName,
    );

    return {
      ...file,
      fileName: document.fileName,
    };
  }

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
    //upload document to Azure Storage
    const { blobName, contentHash } = await this.storageService.uploadFile(
      file,
      user.organisationId,
    );

    //create the main document entity
    const document = this.documentRepository.create({
      ...dto,
      organisationId: user.organisationId,
      uploadedBy: user.userId,
      activeBlobName: blobName,
      fileName: file.originalname,
      fileType: file.mimetype,
      fileSize: file.size,
      version: 1,
    });

    //create the first version entry in its history
    const initialVersion = this.versionRepo.create({
      blobName,
      contentHash,
      fileName: file.originalname,
      fileType: file.mimetype,
      fileSize: file.size,
      version: 1,
      updatedBy: user.userId,
    });

    document.history = [initialVersion]; //link the history

    const savedDocument = await this.documentRepository.save(document);

    await this.cacheInvalidator.invalidate(CacheKeys.documentBaseKey);
    //TODO: AUDIT - Log document creation here

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Document created successfully',
      data: savedDocument,
    });
  }

  //get a secure download url
  async getDownLoadUrl(
    user: RequestWithUser,
    id: string,
  ): Promise<ResponseObject<{ url: string }>> {
    const document = await this.findDocumentForUser(id, user.organisationId);
    const url = await this.storageService.getDownloadUrl(
      document.activeBlobName,
    );

    //TODO: AUDIT- Log document access here

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Download URL generated successfully',
      data: {
        url,
      },
    });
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
    const document = await this.findDocumentForUser(id, user.organisationId, [
      'history',
    ]);

    //if a new file is provided, create a new version
    if (file) {
      const { blobName, contentHash } = await this.storageService.uploadFile(
        file,
        user.organisationId,
      );
      const newVersionNumber = document.version + 1;

      //create and save the new record
      const newVersion = this.versionRepo.create({
        documentId: document.id,
        blobName,
        contentHash,
        fileName: file.originalname,
        fileType: file.mimetype,
        fileSize: file.size,
        version: newVersionNumber,
        updatedBy: user.userId,
      });

      await this.versionRepo.save(newVersion);

      //update the main document to point to the new active version

      document.activeBlobName = blobName;
      ((document.fileName = file.originalname),
        (document.fileType = file.mimetype),
        (document.fileSize = file.size),
        (document.version = newVersionNumber));
    }

    //update metadata if provided
    Object.assign(document, updateDto);
    const savedDocument = await this.documentRepository.save(document);

    // TODO: AUDIT - Log document update (metadata and/or file) here

    await this.cacheInvalidator.invalidate(CacheKeys.documentBaseKey);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Document updated successfully',
      data: savedDocument,
    });
  }

  async remove(user: RequestWithUser, id: string) {
    const document = await this.findDocumentForUser(id, user.organisationId, [
      'history',
    ]);

    //Get all blob names from history to delete them from storage
    const blobsToDelete = document.history.map((v) => v.blobName);

    //First, delete the database record. if this fails, we don't delete the files.
    await this.documentRepository.remove(document);
    await this.cacheInvalidator.invalidate(CacheKeys.documentBaseKey);

    //then, delete all associated files from Azure
    await this.storageService.deleteMany(blobsToDelete);

    //TODO: AUDIT - Log document deletion here

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Document and all its versions deleted successfully',
    });
  }
}
