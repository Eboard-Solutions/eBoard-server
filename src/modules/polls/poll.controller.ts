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
import { PollService } from './poll.service';
import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { BulkDeleteDto } from '../bulk-delete.dto';
import { VoteDto } from './dto/vote.dto';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { eROLE } from '../../common/enums/role.enums';
import { Public } from '../auth/decorators/public.decorator';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Cached } from 'src/common/helper/cache/cache.decorator';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';

@ApiTags('Polls')
@Controller('polls')
export class PollController {
  constructor(private readonly pollService: PollService) {}

  //who should have access to this endpoint? maybe only org admins and secretaries?.
  @Get('get-all')
  @Cached(CacheKeys.polls)
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get all polls with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  findAll(
    @GetUser() user: RequestWithUser,
    @Query('query') query: string = '',
    @Query('status') status: string = 'All',
    @Query('page') page: number = 1,
  ) {
    return this.pollService.findAll(user, query, status, page);
  }

  @Post('create')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new poll' })
  create(
    @GetUser() user: RequestWithUser,
    @Body() createPollDto: CreatePollDto,
  ) {
    return this.pollService.create(user, createPollDto);
  }

  @Get(':id')
  @Cached(CacheKeys.poll(':id'))
  @ApiBearerAuth('access-token')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get a single poll' })
  findOne(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.pollService.findOne(user, id);
  }

  @Patch('update/:id')
  @ApiBearerAuth('access-token')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a poll' })
  update(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePollDto: UpdatePollDto,
  ) {
    return this.pollService.update(user, id, updatePollDto);
  }

  @Delete('delete/:id')
  @ApiBearerAuth('access-token')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a poll' })
  remove(
    @GetUser() user: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.pollService.remove(user, id);
  }

  @Post('bulk-delete')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete multiple polls' })
  removeMany(
    @GetUser() user: RequestWithUser,
    @Body() bulkDeleteDto: BulkDeleteDto,
  ) {
    return this.pollService.removeMany(user, bulkDeleteDto.ids);
  }

  @Post('vote')
  @ApiBearerAuth('access-token')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Cast a vote on a poll option' })
  vote(@GetUser() user: RequestWithUser, @Body() voteDto: VoteDto) {
    return this.pollService.castVote(user, voteDto);
  }
}
