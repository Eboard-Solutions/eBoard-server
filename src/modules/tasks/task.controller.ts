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
import { TaskService } from './task.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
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
import { eROLE } from '../../common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';

// NOTE: CacheInterceptor + @Cached intentionally removed.
// They were caching by URL with no org/user discriminator, so the first
// response (often empty or from another org) was being served to every
// subsequent caller and the list never refreshed after create/update.
// Symptom: "Tasks page never loads any tasks". Same fix we already applied
// to documents/users/organisations controllers.

@ApiTags('Tasks')
@ApiBearerAuth('access-token')
@Controller('tasks')
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Roles(
    eROLE.SUPER_ADMIN,
    eROLE.ORG_ADMIN,
    eROLE.SECRETARY,
    eROLE.BOARD_MEMBER,
  )
  @Get('get-all')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get all task with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  findAll(
    @GetUser() user: RequestWithUser,
    @Query('query') query: string = '',
    @Query('status') status: string = 'All',
    @Query('page') page: number = 1,
  ) {
    return this.taskService.findAll(user, query, status, page);
  }

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Post('create')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new task' })
  create(
    @GetUser() user: RequestWithUser,
    @Body() createTaskDto: CreateTaskDto,
  ) {
    return this.taskService.create(user, createTaskDto);
  }

  @Roles(
    eROLE.SUPER_ADMIN,
    eROLE.ORG_ADMIN,
    eROLE.SECRETARY,
    eROLE.BOARD_MEMBER,
  )
  @Get(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get a single task' })
  findOne(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.taskService.findOne(user, id);
  }

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.BOARD_MEMBER)
  @Patch('update/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a task' })
  update(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    return this.taskService.update(user, id, updateTaskDto);
  }

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Delete('delete/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a task' })
  remove(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.taskService.remove(user, id);
  }

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Post('bulk-delete')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete multiple tasks' })
  removeMany(
    @GetUser() user: RequestWithUser,
    @Body() bulkDeleteDto: BulkDeleteDto,
  ) {
    return this.taskService.removeMany(user, bulkDeleteDto.userIds);
  }
}
