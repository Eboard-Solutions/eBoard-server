import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Like, Repository } from 'typeorm';
import { TaskEntity } from './entities/task.entity';

@Injectable()
export class TaskService {

  @InjectRepository(TaskEntity)
  private taskRepository: Repository<TaskEntity>

async findAll(query: string = "", status: string = "All", page: number = 1) {
  const limit = 10;
  const skip = (page - 1) * limit;

  const queryBuilder = this.taskRepository.createQueryBuilder('task');

  if (query) {
    queryBuilder.andWhere(
      new Brackets((qb) => {
        qb.where('task.title LIKE :query', { query: `%${query}%` })
          .orWhere('task.message LIKE :query', { query: `%${query}%` });
      }),
    );
  }

  if (status && status !== 'All') {
    queryBuilder.andWhere(
      new Brackets((qb) => {
          queryBuilder.andWhere('task.status = :status', { 
        status: status.toUpperCase() 
      });
      }),
    );
  }

  queryBuilder
    .orderBy('task.createdAt', 'DESC')
    .take(limit)
    .skip(skip);

  const [tasks, total] = await queryBuilder.getManyAndCount();

  return {
    message: "Tasks retrieved successfully",
    statusCode: 200,
    data: tasks,
    pageSize:limit,
    totalRecords:total,
  };
}

  async create(dto: CreateTaskDto) {
    const task = this.taskRepository.create(dto);

  const saved = await this.taskRepository.save(task)

    return {
      message: "Task saved successfully",
      data: saved,
    }
  }

 async findOne(id: string) {
    const task = await this.taskRepository.findOneBy({ id });
    
  if (!task) {  
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    
    return {
      data: task
    };
  }

  async update(id: string, updateTaskDto: UpdateTaskDto) {
    const task = await this.taskRepository.preload({
      id: id,
      ...updateTaskDto,
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    const saved = await this.taskRepository.save(task);
    return {
      message: "Task saved successfully",
      data: saved
    }
  }

     async remove(id: string) {
    const task = await this.findOne(id);
    
    const deleted = await this.taskRepository.remove(task.data);

    return {
      message: "Task deleted successfully",
      data: deleted 
    };
  }

  async removeMany(ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No IDs provided for deletion');
    }

    const tasksToRemove = await this.taskRepository.findByIds(ids);

    if (tasksToRemove.length === 0) {
      throw new NotFoundException('No tasks found with the provided IDs');
    }

    const deletedItems = await this.taskRepository.remove(tasksToRemove);

    return {
      message: `${deletedItems.length} tasks deleted successfully`,
      data: deletedItems 
    };
  }
}
