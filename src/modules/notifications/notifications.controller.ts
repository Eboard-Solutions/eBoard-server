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
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { BulkDeleteDto } from '../users/dto/bulk-delete.dto';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { RolesGuard } from '../auth/guards';
import { Public } from '../auth/decorators/public.decorator';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Cached } from '../../common/helper/cache/cache.decorator';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';

@ApiBearerAuth('access-token')
@UseGuards(RolesGuard) // Apply RolesGuard to the entire controller
@ApiTags('Notifications')
@UseInterceptors(CacheInterceptor)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('get-all')
  @Cached(CacheKeys.notifications)
  @ApiOperation({ summary: 'Get all notifications with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  findAll(
    @GetUser() user: RequestWithUser,
    @Query('query') query: string = '',
    @Query('category') category: string = 'All',
    @Query('page') page: number = 1,
  ) {
    console.log('In controller');
    return this.notificationsService.findAll(user, query, category, page);
  }

  @Post('create')
  @ApiOperation({ summary: 'Create a new notification' })
  create(
    @GetUser() user: RequestWithUser,
    @Body() createNotificationDto: CreateNotificationDto,
  ) {
    return this.notificationsService.create(user, createNotificationDto);
  }

  @Get(':id')
  @Cached(CacheKeys.notification(':id'))
  @ApiOperation({ summary: 'Get a single notification' })
  findOne(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.notificationsService.findOne(user, id);
  }

  @Patch('update/:id')
  @ApiOperation({ summary: 'Update a notification' })
  update(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateNotificationDto: UpdateNotificationDto,
  ) {
    return this.notificationsService.update(user, id, updateNotificationDto);
  }

  @Patch('bulk-read')
  @HttpCode(200)
  @ApiOperation({ summary: 'Mark multiple notifications as read' })
  bulkRead(
    @GetUser() user: RequestWithUser,
    @Body() bulkDeleteDto: BulkDeleteDto,
  ) {
    return this.notificationsService.bulkUpdateRead(user, bulkDeleteDto.userIds);
  }

  @Patch('mark-all-read')
  @HttpCode(200)
  @ApiOperation({ summary: 'Mark all notifications as read' })
  markAllRead(@GetUser() user: RequestWithUser) {
    return this.notificationsService.markAllRead(user);
  }

  @Delete('delete/:id')
  @ApiOperation({ summary: 'Delete a notification' })
  remove(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.notificationsService.remove(user, id);
  }

  @Post('bulk-delete')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete multiple notifications' })
  removeMany(
    @GetUser() user: RequestWithUser,
    @Body() bulkDeleteDto: BulkDeleteDto,
  ) {
    return this.notificationsService.removeMany(user, bulkDeleteDto.userIds);
  }

  @Delete('clear-all')
  @HttpCode(200)
  @ApiOperation({ summary: 'Delete all notifications for the user' })
  clearAll(@GetUser() user: RequestWithUser) {
    return this.notificationsService.clearAll(user);
  }
}
