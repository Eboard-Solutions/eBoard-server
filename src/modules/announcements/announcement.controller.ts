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
  HttpCode,
} from '@nestjs/common';
import { AnnouncementService } from './announcement.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { Public } from '../auth/decorators/public.decorator';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { BulkDeleteDto } from '../bulk-delete.dto';

@Public()
@ApiTags('Announcements')
@Controller('announcements')
export class AnnouncementController {
  constructor(private readonly announcementService: AnnouncementService) {}

  @Public()
  @Get('get-all')
  @ApiOperation({ summary: 'Get all announcements with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String, description: 'Filter by title or content' })
  @ApiQuery({ 
    name: 'category', 
    required: false, 
    example: "All", 
    description: "Filter by category: All, Pinned, or Recent",
    type: String 
  })
  @ApiQuery({ name: 'page', required: false, example: 1, type: Number })
  findAll(
    @Query('query') query: string = "",
    @Query('category') category: string = "All",
    @Query('page') page: number = 1
  ) {
    return this.announcementService.findAll(query, category, page);
  }

  @Post("create")
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new announcement' })
  create(@Body() createAnnouncementDto: CreateAnnouncementDto) {
    return this.announcementService.create(createAnnouncementDto);
  }

  @Get(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get a single announcement' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.announcementService.findOne(id);
  }

  @Patch('update/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update an announcement' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateAnnouncementDto: UpdateAnnouncementDto,
  ) {
    return this.announcementService.update(id, updateAnnouncementDto);
  }

  @Delete('delete/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete an announcement' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.announcementService.remove(id);
  }

  @Post('bulk-delete')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete multiple announcements' })
  removeMany(@Body() bulkDeleteDto: BulkDeleteDto) {
    return this.announcementService.removeMany(bulkDeleteDto.ids);
  }
}