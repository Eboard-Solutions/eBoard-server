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
import { PollService } from './poll.service';
import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { BulkDeleteDto } from '../users/dto/bulk-delete.dto';
import { VoteDto } from './dto/vote.dto';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { eROLE } from '../../common/enums/role.enums';

@ApiTags('Polls')
@Controller('polls')
export class PollController {
  constructor(private readonly pollService: PollService) {}

  // Every member of the org needs to read polls — this is the list the
  // dashboard and the Voting page use. Restricting to admins meant board
  // members got 403 and the page sat in its loading state forever.
  //
  // NOTE: @Cached is intentionally OFF here. The cache key is built from
  // params + query only — it doesn't include `organisationId`, which means a
  // cached payload from one tenant could be served to another. It also makes
  // freshly-cast votes invisible until the TTL expires. The frontend already
  // polls every 60s, so the perf cost is negligible.
  @Get('get-all')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.BOARD_MEMBER)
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

  // @Cached deliberately disabled — see comment on `findAll`.
  @Get(':id')
  @ApiBearerAuth('access-token')
  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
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
    return this.pollService.removeMany(user, bulkDeleteDto.userIds);
  }

  // Board members are the primary voters — without this role on the guard
  // every cast-vote request 403'd, which is the bug the user was seeing.
  @Post('vote')
  @ApiBearerAuth('access-token')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.BOARD_MEMBER)
  @ApiOperation({ summary: 'Cast a vote on a poll option' })
  vote(@GetUser() user: RequestWithUser, @Body() voteDto: VoteDto) {
    return this.pollService.castVote(user, voteDto);
  }
}
