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
  UseInterceptors,
} from '@nestjs/common';
import { AnnouncementService } from './announcement.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { BulkDeleteDto } from '../bulk-delete.dto';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Cached } from 'src/common/helper/cache/cache.decorator';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';

@ApiTags('Announcements')
@Controller('announcements')
export class AnnouncementController {
  constructor(private readonly announcementService: AnnouncementService) {}

  @Get('get-all')
  @Cached(CacheKeys.announcements)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get all announcements with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  findAll(
    @GetUser() user: RequestWithUser,
    @Query('query') query: string = '',
    @Query('category') category: string = 'All',
    @Query('page') page: number = 1,
  ) {
    return this.announcementService.findAll(user, query, category, page);
  }

  @Post('create')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new announcement' })
  create(
    @GetUser() user: RequestWithUser,
    @Body() createAnnouncementDto: CreateAnnouncementDto,
  ) {
    return this.announcementService.create(user, createAnnouncementDto);
  }

  @Get(':id')
  @Cached(CacheKeys.announcement(':id'))
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get a single announcement' })
  findOne(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.announcementService.findOne(user, id);
  }

  @Post(':id/read')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Mark an announcement as read' })
  markAsRead(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.announcementService.markAsRead(user, id);
  }

  @Patch('update/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update an announcement' })
  update(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateAnnouncementDto: UpdateAnnouncementDto,
  ) {
    return this.announcementService.update(user, id, updateAnnouncementDto);
  }

  
  @Delete('delete/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete an announcement' })
  remove(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.announcementService.remove(user, id);
  }

  @Post('bulk-delete')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete multiple announcements' })
  removeMany(
    @GetUser() user: RequestWithUser,
    @Body() bulkDeleteDto: BulkDeleteDto,
  ) {
    return this.announcementService.removeMany(user, bulkDeleteDto.ids);
  }
}
