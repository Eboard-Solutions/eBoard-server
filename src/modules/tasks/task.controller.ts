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
import { Public } from '../auth/decorators/public.decorator';
import { ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { BulkDeleteDto } from '../bulk-delete.dto';
@Public()
@Controller('tasks')
export class TaskController {
  constructor(private readonly taskService: TaskService) { }

  @Get('get-all')
  @ApiOperation({ summary: 'Get all task with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String, description: 'Filter by title or description' })
  @ApiQuery({ name: 'status', required: false, example: "All and the normal task status ie TODO", type: String })
  @ApiQuery({ name: 'page', required: false, example: 1, type: Number })
  findAll(
    @Query('query') query: string = "",
    @Query('status') status: string = "All",
    @Query('page') page: number = 1
  ) {
    return this.taskService.findAll(query, status, page);
  }

  @Post("create")
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new task' })
  create(@Body() createTaskDto: CreateTaskDto) {
    return this.taskService.create(createTaskDto);
  }

  @Get(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get a single task' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.taskService.findOne(id);
  }

  @Patch('update/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a task' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    return this.taskService.update(id, updateTaskDto);
  }

  @Delete('delete/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a task' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.taskService.remove(id);
  }

  @Post('bulk-delete')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete multiple tasks' })
  removeMany(@Body() bulkDeleteDto: BulkDeleteDto) {
    return this.taskService.removeMany(bulkDeleteDto.ids);
  }
}
