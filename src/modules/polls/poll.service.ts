import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, In } from 'typeorm';
import { PollEntity } from './entities/poll.entity';
import { PollStatus } from 'src/common/enums/poll-status.enum';
import { v4 as uuidv4 } from 'uuid';
import { VoteDto } from './dto/vote.dto';

@Injectable()
export class PollService {
  @InjectRepository(PollEntity)
  private pollRepository: Repository<PollEntity>;

  async findAll(query: string = "", status: string = "All", page: number = 1) {
    const limit = 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.pollRepository.createQueryBuilder('poll');

    if (query) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('poll.question LIKE :query', { query: `%${query}%` })
            .orWhere('poll.description LIKE :query', { query: `%${query}%` });
        }),
      );
    }

    if (status && status !== 'All') {
      queryBuilder.andWhere('poll.status = :status', {
        status: status.toUpperCase(),
      });
    }

    queryBuilder
      .orderBy('poll.createdAt', 'DESC')
      .take(limit)
      .skip(skip);

    const [polls, total] = await queryBuilder.getManyAndCount();

    return {
      message: "Polls retrieved successfully",
      statusCode: 200,
      data: polls,
      pageSize: limit,
      totalRecords: total,
    };
  }

  async create(dto: CreatePollDto) {
    // Get user from auth service
    const userId = "d3daa30c-c912-43f5-a6f0-88425978372c"
    const poll = this.pollRepository.create({
      ...dto,
      options: dto.options.map(opt => ({
        id: opt.id || uuidv4(),
        text: opt.text,
        votes: opt.votes || 0,
        voterIds: opt.voterIds || []
      })),
      createdBy: userId
    });

    const saved = await this.pollRepository.save(poll);

    return {
      message: "Poll created successfully",
      data: saved,
    };
  }

  async findOne(id: string) {
    const poll = await this.pollRepository.findOneBy({ id });

    if (!poll) {
      throw new NotFoundException(`Poll with ID ${id} not found`);
    }

    return {
      data: poll,
    };
  }

  async update(id: string, updatePollDto: UpdatePollDto) {
    const poll = await this.pollRepository.preload({
      id: id,
      ...updatePollDto,
    });

    if (!poll) {
      throw new NotFoundException(`Poll with ID ${id} not found`);
    }

    const saved = await this.pollRepository.save(poll);
    return {
      message: "Poll updated successfully",
      data: saved,
    };
  }

  async remove(id: string) {
    const pollResponse = await this.findOne(id);
    const deleted = await this.pollRepository.remove(pollResponse.data);

    return {
      message: "Poll deleted successfully",
      data: deleted,
    };
  }

  async removeMany(ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No IDs provided for deletion');
    }

    const pollsToRemove = await this.pollRepository.findBy({ id: In(ids) });

    if (pollsToRemove.length === 0) {
      throw new NotFoundException('No polls found with the provided IDs');
    }

    const deletedItems = await this.pollRepository.remove(pollsToRemove);

    return {
      message: `${deletedItems.length} polls deleted successfully`,
      data: deletedItems,
    };
  }

async castVote(voteDto: VoteDto) {
  // Get from authservice
   const userId: string = "d3daa30c-c912-43f5-a6f0-88425978372c"

    const pollResponse = await this.findOne(voteDto.pollId);
    const poll = pollResponse.data;

    if (!poll) {
      throw new NotFoundException('Poll not found');
    }

    if (poll.status !== PollStatus.ACTIVE) {
      throw new BadRequestException('Voting is only allowed on active polls');
    }

    if (Number(poll.expiresAt) < Date.now()) {
      throw new BadRequestException('This poll has expired');
    }

    const targetOption = poll.options.find(opt => opt.id === voteDto.optionId);
    if (!targetOption) {
      throw new NotFoundException('Target option not found');
    }

    if (poll.multipleChoice) {
      const alreadyVotedForOption = (targetOption.voterIds || []).includes(userId);
      if (alreadyVotedForOption) {
        throw new BadRequestException('User has already voted for this option');
      }
      
      if (!targetOption.voterIds) targetOption.voterIds = [];
      targetOption.voterIds.push(userId);
      targetOption.votes = targetOption.voterIds.length;
    } else {
      poll.options.forEach(opt => {
        if (!opt.voterIds) opt.voterIds = [];
        
        if (opt.voterIds.includes(userId)) {
          opt.voterIds = opt.voterIds.filter(id => id !== userId);
          opt.votes = opt.voterIds.length;
        }
      });

      if (!targetOption.voterIds) targetOption.voterIds = [];
      targetOption.voterIds.push(userId);
      targetOption.votes = targetOption.voterIds.length;
    }

    const saved = await this.pollRepository.save(poll);

    return {
      message: "Vote cast successfully",
      data: saved
    };
  }
}