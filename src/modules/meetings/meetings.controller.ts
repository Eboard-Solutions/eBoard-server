import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { MeetingsService } from './meetings.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';

@ApiBearerAuth('access-token')
@Controller('meetings')
export class MeetingsController {
  constructor(private readonly meetingsService: MeetingsService) {}

  @Public() //for testing purposes, should be protected in production
  @Post()
  async create(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Body() createDto: CreateMeetingDto,
  ) {
    return await this.meetingsService.createMeeting(
      organisationId,
      createDto,
      userId,
    );
  }

  @Public() //for testing purposes, should be protected in production
  @Get()
  async findAll(
    @GetUser('organisationId') organisationId: string,
    @Query('limit') limit?: number,
    @Query('page') page?: number,
  ) {
    return await this.meetingsService.findAllMeetings(
      organisationId,
      page,
      limit,
    );
  }

  @Public() //for testing purposes, should be protected in production
  @Get(':meetingId')
  async findOne(
    @Param('meetingId') meetingId: string,
    @GetUser('organisationId') organisationId: string,
  ) {
    return await this.meetingsService.findOneMeeting(organisationId, meetingId);
  }

  //cancel meeting
  @Public() //for testing purposes, should be protected in production
  @Post(':meetingId/cancel')
  async cancelMeeting(
    @Param('meetingId') meetingId: string,
    @GetUser('organisationId') organisationId: string,
  ) {
    return await this.meetingsService.cancelMeeting(organisationId, meetingId);
  }

  //start meeting
  @Post(':meetingId/start')
  async startMeeting(
    @Param('meetingId') meetingId: string,
    @GetUser('organisationId') organisationId: string,
  ) {
    return await this.meetingsService.startMeeting(organisationId, meetingId);
  }

  //complete meeting
  @Post(':meetingId/complete')
  async completeMeeting(
    @Param('meetingId') meetingId: string,
    @GetUser('organisationId') organisationId: string,
  ) {
    return await this.meetingsService.completeMeeting(
      organisationId,
      meetingId,
    );
  }

  @Public() //for testing purposes, should be protected in production
  @Patch(':meetingId')
  update(
    @Param('meetingId') meetingId: string,
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Body() updateDto: UpdateMeetingDto,
  ) {
    return this.meetingsService.updateMeeting(
      organisationId,
      meetingId,
      updateDto,
      userId,
    );
  }

  @Public() //for testing purposes, should be protected in production
  @Delete(':meetingId')
  async remove(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId') meetingId: string,
  ) {
    return await this.meetingsService.deleteMeeting(organisationId, meetingId);
  }
}
