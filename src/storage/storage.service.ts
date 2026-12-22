import {
  BlobSASPermissions,
  BlobServiceClient,
  ContainerClient,
  generateBlobSASQueryParameters,
  StorageSharedKeyCredential,
} from '@azure/storage-blob';
import {
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { Readable } from 'node:stream';
import { ConfigService } from '@nestjs/config';
import { ResponseObject } from '../common/api-response.model';
import * as crypto from 'crypto';
import type { Multer } from 'multer';
// import { blob } from 'stream/consumers';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private containerClient: ContainerClient;
  private isInitialized = false;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    //Defer initialization to ensure env variables are loaded

    const connectionString = this.configService.getOrThrow(
      'AZURE_STORAGE_CONNECTION_STRING',
    );
    const containerName = this.configService.getOrThrow(
      'AZURE_STORAGE_CONTAINER_NAME',
    );

    if (!connectionString || !containerName) {
      this.logger.error(
        'Azure Storage enviroment variables are not set. StorageService wil not be available.',
      );
      return;
    }

    try {
      const blobServiceClient =
        BlobServiceClient.fromConnectionString(connectionString);
      this.containerClient =
        blobServiceClient.getContainerClient(containerName);

      await this.containerClient.createIfNotExists();
      this.isInitialized = true;
      this.logger.log(
        `StorageService initialized successfully. container: "${containerName}"`,
      );
    } catch (error) {
      this.logger.error('Failed to initialize Azure StorageService:', error);
    }
  }

  private ensureInitialized() {
    if (!this.isInitialized) {
      throw new Error(
        'StorageService is not initialized. Please check Azure configuration.',
      );
    }
  }

  /**
   * Uploads a file to Azure Blob Storage, namespaced by organization.
   * @returns The unique blob name and a SHA-256 hash of the content for integrity.
   */

  async uploadFile(
    file: Express.Multer.File,
    organizationId: string,
  ): Promise<{ blobName: string; contentHash: string }> {
    this.ensureInitialized();

    const blobName = `${organizationId}/documents/${Date.now()}-${file.originalname}`;
    const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);
    const contentHash = crypto
      .createHash('sha256')
      .update(file.buffer)
      .digest('hex');

    await blockBlobClient.upload(file.buffer, file.buffer.length, {
      blobHTTPHeaders: { blobContentType: file.mimetype },
      tags: { organizationId }, //Tag blobs for easier management and potential cost tracking
    });

    return {
      blobName,
      contentHash,
    };
  }

  /**
   * Generates a short-lived, secure URL to download a file directly from Azure.
   * This is the "get" operation; we don't serve the file through our server.
   * @returns A secure SAS URL string.
   */

  async getDownloadUrl(blobName: string): Promise<string> {
    this.ensureInitialized();
    const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);

    if (!(await blockBlobClient.exists())) {
      //make sure we don't generate a URL for non-existent file
      throw new NotFoundException(
        'The requested file does not exist in storage.',
      );
    }

    const credential = this.containerClient
      .credential as StorageSharedKeyCredential;
    if (!credential?.accountName) {
      throw new Error(
        'Cannot generate SAS token. Invalid credentials configured.',
      );
    }

    const sasOptions = {
      containerName: this.containerClient.containerName,
      blobName: blobName,
      startsOn: new Date(),
      expiresOn: new Date(new Date().valueOf() + 15 * 60 * 1000),
      permissions: BlobSASPermissions.parse('r'), // 'r' for read-only access
    };

    const sasToken = generateBlobSASQueryParameters(
      sasOptions,
      credential,
    ).toString();

    return `${blockBlobClient.url}?${sasToken}`;
  }

  async downloadStream(blobName: string): Promise<{ stream: Readable; contentType: string}> {
    this.ensureInitialized();

    const blob = this.containerClient.getBlobClient(blobName);
    const response = await blob.download();
    const stream = response.readableStreamBody;



    if (!stream) {
      throw new InternalServerErrorException('Document stream unavailable');
    }

    return {
      stream: new Readable().wrap(stream),
      contentType: response.contentType ?? 'application/octet-stream',
    };
  }

  /**
   * Deletes a blob from storage.
   */

  async deleteFile(blobName: string): Promise<void> {
    this.ensureInitialized();
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);
      await blockBlobClient.deleteIfExists();
    } catch (error) {
      this.logger.error(`Failed to delete blob "${blobName}":`, error);
    }
  }

  /**
   * Deletes multiple blobs. More efficient than calling delete individually.
   */

  /**
   * Deletes multiple blobs. More efficient than calling delete individually.
   */

  async deleteMany(blobNames: string[]): Promise<void> {
    this.ensureInitialized();
    if (!blobNames || blobNames.length === 0) return;

    const deletePromises = blobNames.map((name) => this.deleteFile(name));
    await Promise.allSettled(deletePromises);
  }
}
