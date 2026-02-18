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
  HttpCode,
  BadRequestException,
} from '@nestjs/common';
import { DocumentService } from './document.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { Public } from '../auth/decorators/public.decorator';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { BulkDeleteDto } from '../bulk-delete.dto';
import { ParseJsonPipe } from 'src/common/pipe/parse-json.pipe';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

@Public()
@ApiTags('Documents')
@Controller('documents')
export class DocumentController {
  constructor(
    private readonly documentService: DocumentService
  ) { }

  @Get('get-all')
  @ApiOperation({ summary: 'Get all documents with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String, description: 'Filter by title or file name' })
  @ApiQuery({ name: 'level', required: false, example: "All and the normal access level ie ADMIN", type: String })
  @ApiQuery({ name: 'page', required: false, example: 1, type: Number })
  findAll(
    @Query('query') query: string = "",
    @Query('level') level: string = "All",
    @Query('page') page: number = 1
  ) {
    return this.documentService.findAll(query, level, page);
  }


  @Post("create")
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Upload/Create a new document' })
  @UseInterceptors(FileInterceptor('file'))
  async create(
    @Body('document', ParseJsonPipe) documentRaw: any,
    @UploadedFile() file: Express.Multer.File
  ) {
    const createDocumentDto = plainToInstance(CreateDocumentDto, documentRaw);

    const errors = await validate(createDocumentDto);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }

    return this.documentService.create(createDocumentDto, file);
  }

  @Get(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get a single document by ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.documentService.findOne(id);
  }


  @Patch('update/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update document metadata or file' })
  @UseInterceptors(FileInterceptor('file'))
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ParseJsonPipe) documentRaw: any,
    @UploadedFile() file?: Express.Multer.File
  ) {
    const updateDocumentDto = plainToInstance(UpdateDocumentDto, documentRaw);

    const errors = await validate(updateDocumentDto);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }

    return this.documentService.update(id, updateDocumentDto, file);
  }

  @Delete('delete/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a document' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.documentService.remove(id);
  }

  @Post('bulk-delete')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete multiple documents' })
  removeMany(@Body() bulkDeleteDto: BulkDeleteDto) {
    return this.documentService.removeMany(bulkDeleteDto.ids);
  }
}