// File: server/src/modules/meetings/controllers/meeting-session.controller.ts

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
} from '@nestjs/common';
import {
  ReminderService,
  MeetingSessionService,
  CheckInService,
  RecordingService,
} from './index';
import {
  CreateSessionDto,
  UpdateParticipantDto,
  CheckInDto,
  CreateReminderDto,
  StartRecordingDto,
  UpdateRecordingDto,
} from './dto/index';
import { GetUser } from '../../modules/auth/decorators/get-user.decorator';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiConsumes,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadedFile, UseInterceptors } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { eROLE } from '../../common/enums/role.enums';
import { RolesGuard } from '../auth/guards';

@ApiTags('Meeting Sessions')
@ApiBearerAuth('access-token')
@UseGuards(RolesGuard)
@Controller('meetings')
export class MeetingSessionController {
  constructor(
    private readonly sessionService: MeetingSessionService,
    private readonly checkInService: CheckInService,
    private readonly reminderService: ReminderService,
    private readonly recordingService: RecordingService,
  ) {}

  // ===== SESSION ENDPOINTS =====
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Post('sessions')
  @ApiOperation({ summary: 'Create a new meeting session (start video call)' })
  async createSession(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Body() createDto: CreateSessionDto,
  ) {
    return await this.sessionService.createSession(
      organisationId,
      userId,
      createDto,
    );
  }

  @Get('sessions/:sessionId')
  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'Get session details' })
  async getSession(
    @GetUser('organisationId') organisationId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ) {
    return await this.sessionService.findOne(organisationId, sessionId);
  }

  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  @Get(':meetingId/session')
  @ApiOperation({ summary: 'Get active session for a meeting' })
  async getActiveSession(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.sessionService.getActiveSession(
      organisationId,
      meetingId,
    );
  }

  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  @Post('sessions/:sessionId/start')
  @ApiOperation({ summary: 'Start the session (activate)' })
  async startSession(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ) {
    return await this.sessionService.startSession(
      organisationId,
      sessionId,
      userId,
    );
  }

  @Post('sessions/:sessionId/end')
  @ApiOperation({ summary: 'End the session' })
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  async endSession(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ) {
    return await this.sessionService.endSession(
      organisationId,
      sessionId,
      userId,
    );
  }

  @Post('sessions/:sessionId/join')
  @ApiOperation({ summary: 'Join a session as participant' })
  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  async joinSession(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body() body: { peerId: string; socketId: string },
  ) {
    return await this.sessionService.joinSession(
      organisationId,
      sessionId,
      userId,
      body.peerId,
      body.socketId,
    );
  }

  @Post('sessions/:sessionId/leave')
  @ApiOperation({ summary: 'Leave a session' })
  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  async leaveSession(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ) {
    return await this.sessionService.leaveSession(
      organisationId,
      sessionId,
      userId,
    );
  }

  @Get('sessions/:sessionId/participants')
  @ApiOperation({ summary: 'Get all participants in session' })
  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  async getParticipants(
    @GetUser('organisationId') organisationId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ) {
    return await this.sessionService.getParticipants(organisationId, sessionId);
  }

  @Patch('sessions/:sessionId/participant')
  @ApiOperation({ summary: 'Update participant media state' })
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  async updateParticipant(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body() updateDto: UpdateParticipantDto,
  ) {
    return await this.sessionService.updateParticipant(
      organisationId,
      sessionId,
      userId,
      updateDto,
    );
  }

  // ===== CHECK-IN ENDPOINTS =====

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Post(':meetingId/generate-checkin-code')
  @ApiOperation({ summary: 'Generate check-in code for physical meeting' })
  async generateCheckInCode(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.checkInService.generateCheckInCode(
      organisationId,
      meetingId,
    );
  }

  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  @Post('check-in')
  @ApiOperation({ summary: 'Check-in to a meeting' })
  async checkIn(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Body() checkInDto: CheckInDto,
  ) {
    return await this.checkInService.checkIn(
      organisationId,
      userId,
      checkInDto,
    );
  }

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Post(':meetingId/manual-checkin/:userId')
  @ApiOperation({ summary: 'Manually check-in an attendee (admin/secretary)' })
  async manualCheckIn(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') checkedInBy: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return await this.checkInService.manualCheckIn(
      organisationId,
      meetingId,
      userId,
      //checkedInBy,
    );
  }

  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  @Get(':meetingId/checkin-stats')
  @ApiOperation({ summary: 'Get check-in statistics' })
  async getCheckInStats(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.checkInService.getCheckInStats(organisationId, meetingId);
  }

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Get(':meetingId/checked-in-attendees')
  @ApiOperation({ summary: 'Get all checked-in attendees' })
  async getCheckedInAttendees(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.checkInService.getCheckedInAttendees(
      organisationId,
      meetingId,
    );
  }

  @Post(':meetingId/finalize-attendance')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @ApiOperation({ summary: 'Finalize attendance after meeting ends' })
  async finalizeAttendance(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.checkInService.finalizeAttendance(
      organisationId,
      meetingId,
    );
  }

  // ===== REMINDER ENDPOINTS =====

  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  @Post('reminders')
  @ApiOperation({ summary: 'Create reminders for a meeting' })
  async createReminders(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Body() createDto: CreateReminderDto,
  ) {
    return await this.reminderService.createReminders(
      organisationId,
      userId,
      createDto,
    );
  }

  @Get(':meetingId/reminders')
  @ApiOperation({ summary: 'Get all reminders for a meeting' })
  async getRemindersByMeeting(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.reminderService.getRemindersByMeeting(
      organisationId,
      meetingId,
    );
  }

  @UseGuards(RolesGuard)
  @Get('reminders/my-reminders')
  @ApiOperation({ summary: "Get user's reminders" })
  async getMyReminders(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Query('unreadOnly') unreadOnly?: boolean,
  ) {
    return await this.reminderService.getRemindersByUser(
      organisationId,
      userId,
      unreadOnly === true,
    );
  }

  @Patch('reminders/:reminderId/mark-read')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Mark reminder as read' })
  async markReminderAsRead(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('reminderId', ParseUUIDPipe) reminderId: string,
  ) {
    return await this.reminderService.markAsRead(
      organisationId,
      reminderId,
      userId,
    );
  }

  @Delete('reminders/:reminderId')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Cancel a reminder' })
  async cancelReminder(
    @GetUser('organisationId') organisationId: string,
    @Param('reminderId', ParseUUIDPipe) reminderId: string,
  ) {
    return await this.reminderService.cancelReminder(
      organisationId,
      reminderId,
    );
  }

  @Get('reminders/stats')
  @Roles(
    eROLE.SECRETARY,
    eROLE.ORG_ADMIN,
    eROLE.BOARD_MEMBER,
    eROLE.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'Get reminder statistics' })
  async getReminderStats(
    @GetUser('organisationId') organisationId: string,
    @Query('meetingId') meetingId?: string,
  ) {
    return await this.reminderService.getReminderStats(
      organisationId,
      meetingId,
    );
  }

  // ===== RECORDING ENDPOINTS =====

  @Post('sessions/:sessionId/recordings/start')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Start recording meeting' })
  async startRecording(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body() dto: StartRecordingDto,
  ) {
    return this.recordingService.startRecording(
      organisationId,
      sessionId,
      userId,
      dto.title,
    );
  }

  @Post('recordings/:recordingId/stop')
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.SUPER_ADMIN)
  @ApiOperation({ summary: 'Stop recording' })
  async stopRecording(
    @GetUser('organisationId') organisationId: string,
    @Param('recordingId', ParseUUIDPipe) recordingId: string,
  ) {
    return this.recordingService.stopRecording(organisationId, recordingId);
  }

  @Post('recordings/:recordingId/upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload recorded video file' })
  async uploadRecording(
    @GetUser('organisationId') organisationId: string,
    @Param('recordingId', ParseUUIDPipe) recordingId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.recordingService.uploadRecording(
      organisationId,
      recordingId,
      file,
    );
  }

  @Get('meetings/:meetingId/recordings')
  @ApiOperation({ summary: 'Get all recordings for meeting' })
  async getRecordings(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return this.recordingService.getRecordings(organisationId, meetingId);
  }

  @Get('recordings/:recordingId')
  @ApiOperation({ summary: 'Get recording details' })
  async getRecording(
    @GetUser('organisationId') organisationId: string,
    @Param('recordingId', ParseUUIDPipe) recordingId: string,
  ) {
    return this.recordingService.getRecording(organisationId, recordingId);
  }

  @Patch('recordings/:recordingId')
  @ApiOperation({ summary: 'Update recording metadata' })
  async updateRecording(
    @GetUser('organisationId') organisationId: string,
    @Param('recordingId', ParseUUIDPipe) recordingId: string,
    @Body() dto: UpdateRecordingDto,
  ) {
    return this.recordingService.updateRecording(
      organisationId,
      recordingId,
      dto,
    );
  }

  @Delete('recordings/:recordingId')
  @ApiOperation({ summary: 'Delete recording' })
  async deleteRecording(
    @GetUser('organisationId') organisationId: string,
    @Param('recordingId', ParseUUIDPipe) recordingId: string,
  ) {
    await this.recordingService.deleteRecording(organisationId, recordingId);
    return { message: 'Recording deleted successfully' };
  }
}
