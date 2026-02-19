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
} from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { MinutesService } from './minutes.service';
import {
  CreateMinutesDto,
  UpdateMinutesDto,
  UpdateMinuteItemDto,
  CreateMinuteItemDto,
  // SubmitForReviewDto,
  ApproveMinutesDto,
} from './dto/index';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { eMINUTES_STATUS } from 'src/common/enums/meeting.enum';

@Controller('minutes')
export class MinutesController {
  constructor(private readonly minutesService: MinutesService) {}

  @Post()
  async create(
    @GetUser('organisationId') OrganisationId: string,
    @GetUser('userId') userId: string,
    @Body() createDto: CreateMinutesDto,
  ) {
    return await this.minutesService.createMinutes(
      OrganisationId,
      userId,
      createDto,
    );
  }

  @Get()
  async findAll(
    @GetUser('organisationId') organisationId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: eMINUTES_STATUS,
  ) {
    return await this.minutesService.findAll(
      organisationId,
      page,
      limit,
      status,
    );
  }

  @Get('meeting/:meetingId')
  async findByMeeting(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.minutesService.findByMeeting(organisationId, meetingId);
  }

  @Get(':minutesId')
  @ApiOperation({ summary: 'Get minutes by ID' })
  async findOne(
    @GetUser('organisationId') organisationId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
  ) {
    return await this.minutesService.findOne(organisationId, minutesId);
  }

  @Patch(':minutesId')
  @ApiOperation({ summary: 'Update minutes' })
  async update(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
    @Body() updateDto: UpdateMinutesDto,
  ) {
    return await this.minutesService.updateMinutes(
      organisationId,
      minutesId,
      userId,
      updateDto,
    );
  }

  @Delete(':minutesId')
  @ApiOperation({ summary: 'Delete minutes' })
  async remove(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
  ) {
    return await this.minutesService.deleteMinutes(
      organisationId,
      minutesId,
      userId,
    );
  }

  // Minute Items Endpoints

  @Post(':minutesId/items')
  @ApiOperation({ summary: 'Add a minute item' })
  async addItem(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
    @Body() createItemDto: CreateMinuteItemDto,
  ) {
    return await this.minutesService.addMinuteItem(
      organisationId,
      minutesId,
      userId,
      createItemDto,
    );
  }

  @Patch(':minutesId/items/:itemId')
  @ApiOperation({ summary: 'Update a minute item' })
  async updateItem(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() updateItemDto: UpdateMinuteItemDto,
  ) {
    return await this.minutesService.updateMinuteItem(
      organisationId,
      minutesId,
      itemId,
      userId,
      updateItemDto,
    );
  }

  @Delete(':minutesId/items/:itemId')
  @ApiOperation({ summary: 'Delete a minute item' })
  async removeItem(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ) {
    return await this.minutesService.deleteMinuteItem(
      organisationId,
      minutesId,
      itemId,
      userId,
    );
  }

  @Post(':minutesId/items/reorder')
  @ApiOperation({ summary: 'Reorder minute items' })
  async reorderItems(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
    @Body() itemOrders: { itemId: string; orderIndex: number }[],
  ) {
    return await this.minutesService.reorderItems(
      organisationId,
      minutesId,
      userId,
      itemOrders,
    );
  }

  // Workflow Endpoints

  @Post(':minutesId/submit-review')
  @ApiOperation({ summary: 'Submit minutes for review' })
  async submitForReview(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
    // @Body() submitDto: SubmitForReviewDto,
  ) {
    return await this.minutesService.submitForReview(
      organisationId,
      minutesId,
      userId,
      // submitDto,
    );
  }

  @Post(':minutesId/approve')
  @ApiOperation({ summary: 'Approve or reject minutes' })
  async approve(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
    @Body() approveDto: ApproveMinutesDto,
  ) {
    return await this.minutesService.approveMinutes(
      organisationId,
      minutesId,
      userId,
      approveDto,
    );
  }

  @Post(':minutesId/publish')
  @ApiOperation({ summary: 'Publish approved minutes' })
  async publish(
    @GetUser('organisationId') organisationId: string,
    // @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
  ) {
    return await this.minutesService.publishMinutes(
      organisationId,
      minutesId,
      // userId,
    );
  }
}
