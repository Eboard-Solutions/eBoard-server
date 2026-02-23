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
import { MeetingsService } from './meetings.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { AddAttendeeDto, RsvpDto } from './dto';
import { MeetingAttendeeService } from './meetingAttendee.service';
import { User } from '../users/entities/user.entity';
import { userInfo } from 'os';

@ApiBearerAuth('access-token')
@Controller('meetings')
export class MeetingsController {
  constructor(
    private readonly meetingsService: MeetingsService,
    private readonly meetingAttendeeService: MeetingAttendeeService,
  ) { }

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

  //====== ATTENDEE ENDPOINTS =====

  @ApiOperation({ summary: 'Add attendees' })
  @Post(':meeting/attendee')
  async addAttendee(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
    @Body() addDto: AddAttendeeDto,
  ) {
    return await this.meetingAttendeeService.addAttendees(
      organisationId,
      meetingId,
      addDto,
    );
  }

  @Get(':meetingId/attendees')
  async getAttendees(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.meetingAttendeeService.getAttendees(
      organisationId,
      meetingId,
    );
  }

  @Get(':meetingId/attendee-stats')
  async getStats(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.meetingAttendeeService.getAttendeeStats(
      organisationId,
      meetingId,
    );
  }

  @Get('my-meetings')
  async getMeetings(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Query('includeDeclined') includeDeclined: boolean,
  ) {
    return await this.meetingAttendeeService.getUserMeetings(
      organisationId,
      userId,
      includeDeclined,
    );
  }

  @Patch(':meetingId/rsvp')
  async UpdateRSVP(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
    @Body() rsvpDto: RsvpDto,
  ) {
    return await this.meetingAttendeeService.updateRSVP(
      organisationId,
      meetingId,
      userId,
      rsvpDto,
    );
  }

  @Delete('meetingId/attendees/:userId')
  @ApiOperation({ summary: 'Remove attendee from meeting' })
  async removeAttendee(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return await this.meetingAttendeeService.removeAttendee(
      organisationId,
      userId,
      meetingId,
    );
  }
}
