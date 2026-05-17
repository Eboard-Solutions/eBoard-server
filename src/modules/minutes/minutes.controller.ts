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
  HttpStatus,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { MinutesService } from './minutes.service';
import {
  CreateMinutesDto,
  UpdateMinutesDto,
  UpdateMinuteItemDto,
  CreateMinuteItemDto,
  // SubmitForReviewDto,
  ApproveMinutesDto,
} from './dto/index';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { UseGuards } from '@nestjs/common';
import { RolesGuard } from '../auth/guards';
import { eMINUTES_STATUS } from '../../common/enums/meeting.enum';
import { Roles } from '../auth/decorators/roles.decorator';
import { eROLE } from '../../common/enums/role.enums';
import { Public } from '../auth/decorators/public.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Cached } from '../../common/helper/cache/cache.decorator';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';

@ApiBearerAuth('access-token')
@UseGuards(RolesGuard)
@UseInterceptors(CacheInterceptor)
@Controller('minutes')
export class MinutesController {
  constructor(private readonly minutesService: MinutesService) {}

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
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
  @Cached(CacheKeys.minutes)
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  async findAll(
    @GetUser() user: RequestWithUser,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('query') query?: string,
    @Query('status') status?: eMINUTES_STATUS,
  ) {
    return await this.minutesService.findAll(user, limit, query, status, page);
  }

  @Get('meeting/:meetingId')
  @Cached(CacheKeys.minuteByMeeting(':meetingId'))
  @Public() // Allow public access to minutes by meeting ID (for now, can be changed later based on requirements)
  @ApiOperation({ summary: 'Get minutes by meeting ID' })
  async findByMeeting(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.minutesService.findByMeeting(organisationId, meetingId);
  }

  @Get(':minutesId')
  @Cached(CacheKeys.minute(':minutesId'))
  @Public() // Allow public access to minutes by ID (for now, can be changed later based on requirements)
  @ApiOperation({ summary: 'Get minutes by ID' })
  async findOne(
    @GetUser('organisationId') organisationId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
  ) {
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
      data: await this.minutesService.findOne(organisationId, minutesId),
    });
  }

  @Patch(':minutesId')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN) // Only allow secretaries and org admins to update minutes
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
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN) // Only allow secretaries and org admins to delete minutes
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
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN) // Only allow secretaries and org admins to add minute items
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

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN) // Only allow secretaries and org admins to update minute items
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
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN) // Only allow secretaries and org admins to delete minute items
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
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN) // Only allow secretaries and org admins to reorder minute items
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
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN) // Only allow secretaries and org admins to submit minutes for review
  @ApiOperation({ summary: 'Submit minutes for review' })
  async submitForReview(
    @GetUser() user: RequestWithUser,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
    // @Body() submitDto: SubmitForReviewDto,
  ) {
    return await this.minutesService.submitForReview(
      minutesId,
      user,
      // submitDto,
    );
  }

  @Post(':minutesId/approve')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.BOARD_MEMBER) // Only allow secretaries, org admins, and members to approve or reject minutes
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
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN) // Only allow secretaries and org admins to publish minutes
  @ApiOperation({ summary: 'Publish approved minutes' })
  async publish(
    @GetUser() user: RequestWithUser,
    // @GetUser('userId') userId: string,
    @Param('minutesId', ParseUUIDPipe) minutesId: string,
  ) {
    return await this.minutesService.publishMinutes(
      user,
      minutesId,
      // userId,
    );
  }
}
