import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  HttpCode,
  Header,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { DocumentService } from './document.service';
import { Response } from '@nestjs/common';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { ParseJsonPipe } from '../../common/pipe/parse-json.pipe';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { eROLE } from '../../common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';

// REMOVED: controller-level @UseInterceptors(CacheInterceptor).
// The built-in NestJS CacheInterceptor caches by URL only; for /documents/get-all
// (a per-org endpoint with the same URL for everyone) that meant
//   1. cross-org data leak — OrgAdmin B saw OrgAdmin A's doc list
//   2. an empty response from one org poisoned the cache for everyone else
//      until the TTL expired, which is the "documents in DB but none on the
//      frontend" symptom we were debugging.
// The page-level cache (TanStack Query, 60s stale + 90s refetch) is enough.

@ApiTags('Documents')
@Controller('documents')
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  @Post('create')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Upload/Create a new document' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        document: { type: 'object', properties: { title: { type: 'string' } } },
      },
    },
  })
  async create(
    @GetUser() user: RequestWithUser,
    @Body('document', ParseJsonPipe) documentRaw: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    const createDocumentDto = plainToInstance(CreateDocumentDto, documentRaw);
    const errors = await validate(createDocumentDto);

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }

    return this.documentService.create(user, createDocumentDto, file);
  }

  @Get(':id/download-url')
  @ApiOperation({
    summary: 'Get a secure, temporary URL to download a document',
  })
  async getDownloadUrl(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.documentService.getDownLoadUrl(user, id);
  }

  @Get(':id/preview')
  @Header('X-Content-Type-Options', 'nosniff')
  async preview(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const preview = await this.documentService.getPreview(user, id);

    return new StreamableFile(preview.stream, {
      type: preview.contentType,
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(preview.fileName)}`,
    });
  }

  @Get('get-all')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get all documents with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String })
  @ApiQuery({ name: 'level', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  // Every authenticated member of an org should be able to see that org's
  // documents (subject to per-document accessLevel filtering further down).
  // Restricting this to OrgAdmin + Secretary blocked SuperAdmin and
  // BoardMember from ever loading the list, which is why the documents
  // were "in the DB but invisible on the frontend" for those roles.
  @Roles(
    eROLE.SUPER_ADMIN,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SECRETARY,
  )
  async findAll(
    @GetUser() user: RequestWithUser,
    @Query('query') query: string = '',
    @Query('level') level: string = 'All',
    @Query('page') page: number = 1,
  ) {
    return this.documentService.findAll(user, query, level, page);
  }

  @Get(':id')
  // REMOVED: @Cached(CacheKeys.document(':id')) — the cache key was a per-id
  // string, but the user's organisationId was never part of it. Combined with
  // a Redis hit on every request that's both a perf cost and a leak surface.
  // Single-document fetches don't need server caching; the frontend caches.
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get a single document by ID' })
  @Roles(
    eROLE.SUPER_ADMIN,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SECRETARY,
  )
  async findOne(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.documentService.findOne(user, id);
  }

  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  @Patch('update/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update document metadata or file' })
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/format-data')
  async update(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('document', ParseJsonPipe) upddateDto: UpdateDocumentDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file && Object.keys(upddateDto).length === 0) {
      throw new BadRequestException(
        'No Update data provided. Send ,metadata or a new file',
      );
    }
    return this.documentService.update(user, id, upddateDto, file);
  }

  @Delete('delete/:id')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a document' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  async remove(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.documentService.remove(user, id);
  }
}
