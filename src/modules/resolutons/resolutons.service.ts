import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CastResolutionVoteDto,
  CreateResolutonDto,
} from './dto/create-resoluton.dto';
import { UpdateResolutonDto } from './dto/update-resoluton.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { ResolutionVote } from './entities/resolutonVote.entity';
import { Resolution } from './entities/resolution.entity';
import { Repository } from 'typeorm';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from 'src/common/api-response.model';
import { ResolutionStatus } from 'src/common/enums/resolutions.enum';
import { HttpStatusCode } from 'node_modules/axios/index.cjs';

@Injectable()
export class ResolutonsService {
  constructor(
    @InjectRepository(Resolution)
    private readonly resolutions: Repository<Resolution>,
    @InjectRepository(ResolutionVote)
    private readonly votes: Repository<ResolutionVote>,
  ) {}

  async create(user: RequestWithUser, dto: CreateResolutonDto) {
    if (!user.organisationId) {
      throw new BadRequestException('Organisation is required');
    }

    const resolution = this.resolutions.create({
      ...dto,
      organisationId: user.organisationId,
      proposedBy: user.userId,
      status: ResolutionStatus.OPEN,
    });

    const saved = await this.resolutions.save(resolution);
    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Resolution created',
      data: saved,
    });
  }

  async findAll(user: RequestWithUser, page = 1, limit = 25) {
    if (!user.organisationId) {
      throw new BadRequestException('Oganisation is required');
    }

    const [row, total] = await this.resolutions.findAndCount({
      where: { organisationId: user.organisationId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return new ResponseObject({
      statusCode: HttpStatusCode.Ok,
      message: 'Resolutions retrieved',
      data: row,
      pageInfo: {
        totalRecords: total,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        isLast: page * limit >= total,
      },
    });
  }

  async castVote(user: RequestWithUser, dto: CastResolutionVoteDto) {
    const resolution = await this.resolutions.findOne({
      where: {
        resolutionId: dto.resolutionId,
        organisationId: user.organisationId,
      },
    });

    if (!resolution) throw new NotFoundException('Resolution not found');
    if (resolution.status !== ResolutionStatus.OPEN) {
      throw new BadRequestException('Voting is closed');
    }

    if (new Date(resolution.votingDeadline) <= new Date()) {
      throw new BadRequestException('voting deadline has passed');
    }

    const existing = await this.votes.findOneBy({
      resolutionId: resolution.resolutionId,
      userId: user.userId,
    });

    if (existing) throw new ConflictException('You have already voted');

    await this.votes.save(
      this.votes.create({
        resolutionId: resolution.resolutionId,
        userId: user.userId,
        vote: dto.vote,
      }),
    );

    const counts = await this.votes
      .createQueryBuilder('vote')
      .select('vote.vote', 'vote')
      .addSelect('COUNT(*)', 'count')
      .where('vote.resolutionId =:id', { id: resolution.resolutionId })
      .groupBy('vote.vote')
      .getRawMany<{ vote: string; count: string }>();

    const totals = Object.fromEntries(
      counts.map((x) => [x.vote, Number(x.count)]),
    );

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Vote recorded',
      data: {
        ...resolution,
        votesFor: totals.FOR ?? 0,
        votesAgainst: totals.AGAINST ?? 0,
        abstentions: totals.ABSTAIN ?? 0,
        totalVotes: counts.reduce((n, x) => n + Number(x.count), 0),
      },
    });
  }
}
