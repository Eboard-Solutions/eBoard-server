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
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { Public } from '../auth/decorators/public.decorator';
import { ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { BulkDeleteDto } from '../bulk-delete.dto';
@Public()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) { }

  @Get('get-all')
  @ApiOperation({ summary: 'Get all notifications with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String, description: 'Filter by title or message' })
  @ApiQuery({ name: 'category', required: false, example: "All,Urgent, and the normal notification category ie MEETING", type: String })
  @ApiQuery({ name: 'page', required: false, example: 1, type: Number })
  findAll(
    @Query('query') query: string = "",
    @Query('category') category: string = "All",
    @Query('page') page: number = 1
  ) {
    return this.notificationsService.findAll(query, category, page);
  }

  @Post("create")
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new notification' })
  create(@Body() createNotificationDto: CreateNotificationDto) {
    return this.notificationsService.create(createNotificationDto);
  }

  @Get(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get a single notification' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.notificationsService.findOne(id);
  }

  @Patch('update/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a notification' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateNotificationDto: UpdateNotificationDto,
  ) {
    return this.notificationsService.update(id, updateNotificationDto);
  }

  @Delete('delete/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a notification' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.notificationsService.remove(id);
  }

  @Post('bulk-delete')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete multiple notifications' })
  removeMany(@Body() bulkDeleteDto: BulkDeleteDto) {
    return this.notificationsService.removeMany(bulkDeleteDto.ids);
  }
}
