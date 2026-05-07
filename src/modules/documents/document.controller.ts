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
} from '@nestjs/common';
import { DocumentService } from './document.service';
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
import { BulkDeleteDto } from '../bulk-delete.dto';
import { ParseJsonPipe } from '../../common/pipe/parse-json.pipe';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Cached } from 'src/common/helper/cache/cache.decorator';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';
import { eROLE } from '../../common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Documents')
@Controller('documents')
export class DocumentController {
  constructor(private readonly documentService: DocumentService) { }

  @Get('get-all')
  @Cached(CacheKeys.documents)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get all documents with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String })
  @ApiQuery({ name: 'level', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  findAll(
    @GetUser() user: RequestWithUser,
    @Query('query') query: string = '',
    @Query('level') level: string = 'All',
    @Query('page') page: number = 1,
  ) {
    return this.documentService.findAll(user, query, level, page);
  }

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
        document: { type: 'object', properties: { title: { type: 'string' } } }
      }
    }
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
    summary: 'Get a secure, temporary URL to download a document'
  })
  async getDownloadUrl(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.documentService.getDownLoadUrl(user, id);
  }


  @Get('get-all')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get all documents with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String })
  @ApiQuery({ name: 'level', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  async findAll(
    @GetUser() user: RequestWithUser,
    @Query('query') query: string = '',
    @Query('level') level: string = 'All',
    @Query('page') page: number = 1,
  ) {
    return this.documentService.findAll(user, query, level, page);
  }


  @Get(':id')
  @Cached(CacheKeys.document(':id'))
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get a single document by ID' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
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
      throw new BadRequestException('No Update data provided. Send ,metadata or a new file');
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
