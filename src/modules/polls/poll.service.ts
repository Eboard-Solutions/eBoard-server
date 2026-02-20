import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, In } from 'typeorm';
import { PollEntity } from './entities/poll.entity';
import { PollStatus } from 'src/common/enums/poll-status.enum';
import { v4 as uuidv4 } from 'uuid';
import { VoteDto } from './dto/vote.dto';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';

@Injectable()
export class PollService {
  @InjectRepository(PollEntity)
  private pollRepository: Repository<PollEntity>;

  async findAll(
    user: RequestWithUser,
    query: string = '',
    status: string = 'All',
    page: number = 1,
  ) {
    const limit = 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.pollRepository.createQueryBuilder('poll');

    if (user.organisationId) {
      queryBuilder.where('poll.organisationId = :organisationId', {
        organisationId: user.organisationId,
      });
    }

    if (query) {
      const searchFilter = new Brackets((qb) => {
        qb.where('poll.question LIKE :query', { query: `%${query}%` }).orWhere(
          'poll.description LIKE :query',
          { query: `%${query}%` },
        );
      });
      user.organisationId
        ? queryBuilder.andWhere(searchFilter)
        : queryBuilder.where(searchFilter);
    }

    if (status && status !== 'All') {
      queryBuilder.andWhere('poll.status = :status', {
        status: status.toUpperCase(),
      });
    }

    queryBuilder.orderBy('poll.createdAt', 'DESC').take(limit).skip(skip);

    const [polls, total] = await queryBuilder.getManyAndCount();

    return {
      message: 'Polls retrieved successfully',
      statusCode: 200,
      data: polls,
      pageSize: limit,
      totalRecords: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    };
  }

  async create(user: RequestWithUser, dto: CreatePollDto) {
    const poll = this.pollRepository.create({
      ...dto,
      organisationId: user.organisationId,
      createdBy: user.userId,
      options: dto.options.map((opt) => ({
        id: opt.id || uuidv4(),
        text: opt.text,
        votes: opt.votes || 0,
        voterIds: opt.voterIds || [],
      })),
    });

    const saved = await this.pollRepository.save(poll);

    return {
      message: 'Poll created successfully',
      data: saved,
    };
  }

  async findOne(user: RequestWithUser, id: string) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const poll = await this.pollRepository.findOne(findOptions);

    if (!poll) {
      throw new NotFoundException(`Poll with ID ${id} not found`);
    }

    return {
      data: poll,
    };
  }

  async update(
    user: RequestWithUser,
    id: string,
    updatePollDto: UpdatePollDto,
  ) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const existing = await this.pollRepository.findOne(findOptions);
    if (!existing) {
      throw new NotFoundException(`Poll with ID ${id} not found`);
    }

    const preloadOptions: any = {
      id: id,
      ...updatePollDto,
    };
    if (user.organisationId) {
      preloadOptions.organisationId = user.organisationId;
    }

    const poll = await this.pollRepository.preload(preloadOptions);

    if (!poll) {
      throw Error('Failed to updated!');
    }

    const saved = await this.pollRepository.save(poll);
    return {
      message: 'Poll updated successfully',
      data: saved,
    };
  }

  async remove(user: RequestWithUser, id: string) {
    const pollResponse = await this.findOne(user, id);
    const deleted = await this.pollRepository.remove(pollResponse.data);

    return {
      message: 'Poll deleted successfully',
      data: deleted,
    };
  }

  async removeMany(user: RequestWithUser, ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No IDs provided for deletion');
    }

    const findOptions: any = { where: { id: In(ids) } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const pollsToRemove = await this.pollRepository.find(findOptions);

    if (pollsToRemove.length === 0) {
      throw new NotFoundException('No polls found with the provided IDs');
    }

    const deletedItems = await this.pollRepository.remove(pollsToRemove);

    return {
      message: `${deletedItems.length} polls deleted successfully`,
      data: deletedItems,
    };
  }

  async castVote(user: RequestWithUser, voteDto: VoteDto) {
    const pollResponse = await this.findOne(user, voteDto.pollId);
    const poll = pollResponse.data;

    if (poll.status !== PollStatus.ACTIVE) {
      throw new BadRequestException('Voting is only allowed on active polls');
    }

    if (poll.expiresAt && Number(poll.expiresAt) < Date.now()) {
      throw new BadRequestException('This poll has expired');
    }

    const targetOption = poll.options.find(
      (opt) => opt.id === voteDto.optionId,
    );
    if (!targetOption) {
      throw new NotFoundException('Target option not found');
    }

    if (poll.multipleChoice) {
      const alreadyVotedForOption = (targetOption.voterIds || []).includes(
        user.userId,
      );
      if (alreadyVotedForOption) {
        throw new BadRequestException('User has already voted for this option');
      }

      if (!targetOption.voterIds) targetOption.voterIds = [];
      targetOption.voterIds.push(user.userId);
      targetOption.votes = targetOption.voterIds.length;
    } else {
      poll.options.forEach((opt) => {
        if (!opt.voterIds) opt.voterIds = [];
        if (opt.voterIds.includes(user.userId)) {
          opt.voterIds = opt.voterIds.filter((id) => id !== user.userId);
          opt.votes = opt.voterIds.length;
        }
      });

      if (!targetOption.voterIds) targetOption.voterIds = [];
      targetOption.voterIds.push(user.userId);
      targetOption.votes = targetOption.voterIds.length;
    }

    const saved = await this.pollRepository.save(poll);

    return {
      message: 'Vote cast successfully',
      data: saved,
    };
  }
}
