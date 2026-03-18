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
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import { MeetingsService } from './meetings.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
// FIX: removed unused @Public() import — it was only used on the three routes
// below which are now correctly protected by JWT authentication
import { AddAttendeeDto, RsvpDto } from './dto';
import { MeetingAttendeeService } from './meetingAttendee.service';
import { eROLE } from 'src/common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards';
import { ResponseObject } from '../../common/api-response.model';

@ApiBearerAuth('access-token')
@Controller('meetings')
export class MeetingsController {
  constructor(
    private readonly meetingsService: MeetingsService,
    private readonly meetingAttendeeService: MeetingAttendeeService,
  ) {}

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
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

  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  @Get()
  async findAll(
    @GetUser('organisationId') organisationId: string,
    @Query('limit') limit?: number,
    @Query('page') page?: number,
    @Query('query') query?: string,
  ) {
    return await this.meetingsService.findAllMeetings(
      organisationId,
      page,
      limit,
      query,
    );
  }

  @UseGuards(RolesGuard)
  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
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

  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  @Get(':meetingId')
  async findOne(
    @Param('meetingId') meetingId: string,
    @GetUser('organisationId') organisationId: string,
  ) {
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
      data: await this.meetingsService.findOneMeeting(
        organisationId,
        meetingId,
      ),
    });
  }

  // FIX: removed @Public() — when @Public() is present, AtGuard skips JWT
  // verification entirely, so request.user is never set. RolesGuard then
  // tries to read user.role and finds undefined → 403 Forbidden.
  // These routes must be authenticated so @GetUser() works correctly.
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @Post(':meetingId/cancel')
  async cancelMeeting(
    @Param('meetingId') meetingId: string,
    @GetUser('organisationId') organisationId: string,
  ) {
    return await this.meetingsService.cancelMeeting(organisationId, meetingId);
  }

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @Post(':meetingId/start')
  async startMeeting(
    @Param('meetingId') meetingId: string,
    @GetUser('organisationId') organisationId: string,
  ) {
    return await this.meetingsService.startMeeting(organisationId, meetingId);
  }

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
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

  // FIX: removed @Public() — update now requires a valid JWT
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @Patch(':meetingId')
  async update(
    @Param('meetingId') meetingId: string,
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Body() updateDto: UpdateMeetingDto,
  ) {
    return await this.meetingsService.updateMeeting(
      organisationId,
      meetingId,
      updateDto,
      userId,
    );
  }

  // FIX: removed @Public() — delete now requires a valid JWT
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @Delete(':meetingId')
  async remove(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId') meetingId: string,
  ) {
    return await this.meetingsService.deleteMeeting(organisationId, meetingId);
  }

  // ── Attendee endpoints ──────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @ApiOperation({ summary: 'Add attendees' })
  @Post(':meetingId/attendee')
  async addAttendee(
    @GetUser() user: RequestWithUser,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
    @Body() addDto: AddAttendeeDto,
  ) {
    return await this.meetingAttendeeService.addAttendees(
      user,
      meetingId,
      addDto,
    );
  }

  @Get(':meetingId/attendees')
  @UseGuards(RolesGuard)
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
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
  @UseGuards(RolesGuard)
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  async getStats(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.meetingAttendeeService.getAttendeeStats(
      organisationId,
      meetingId,
    );
  }

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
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

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Delete(':meetingId/attendees/:userId')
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