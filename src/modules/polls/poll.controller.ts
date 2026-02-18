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
import { Public } from '../auth/decorators/public.decorator';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { BulkDeleteDto } from '../bulk-delete.dto';
import { VoteDto } from './dto/vote.dto';

@Public()
@ApiTags('Polls')
@Controller('polls')
export class PollController {
  constructor(private readonly pollService: PollService) { }

  @Public()
  @Get('get-all')
  @ApiOperation({ summary: 'Get all polls with pagination' })
  @ApiQuery({ name: 'query', required: false, type: String, description: 'Filter by question or description' })
  @ApiQuery({ name: 'status', required: false, example: "All, DRAFT, ACTIVE, CLOSED", type: String })
  @ApiQuery({ name: 'page', required: false, example: 1, type: Number })
  findAll(
    @Query('query') query: string = "",
    @Query('status') status: string = "All",
    @Query('page') page: number = 1
  ) {
    return this.pollService.findAll(query, status, page);
  }

  @Post("create")
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new poll' })
  create(@Body() createPollDto: CreatePollDto) {
    console.log(createPollDto)
    return this.pollService.create(createPollDto);
  }

  @Get(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get a single poll' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.pollService.findOne(id);
  }

  @Patch('update/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a poll' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePollDto: UpdatePollDto,
  ) {
    return this.pollService.update(id, updatePollDto);
  }

  @Delete('delete/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a poll' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.pollService.remove(id);
  }

  @Post('bulk-delete')
  @HttpCode(200)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete multiple polls' })
  removeMany(@Body() bulkDeleteDto: BulkDeleteDto) {
    return this.pollService.removeMany(bulkDeleteDto.ids);
  }

  @Post('vote')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cast a vote on a poll option' })
  vote(
    @Body() voteDto: VoteDto,
  ) {
    return this.pollService.castVote(voteDto);
  }
}