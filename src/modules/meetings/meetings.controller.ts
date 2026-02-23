import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { MeetingsService } from './meetings.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';

@Controller('meetings')
export class MeetingsController {
  constructor(private readonly meetingsService: MeetingsService) {}

  @Post()
  create(@Body() createMeetingDto: CreateMeetingDto) {
    return this.meetingsService.create(createMeetingDto);
  }

  @Get()
  findAll() {
    return this.meetingsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.meetingsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateMeetingDto: UpdateMeetingDto) {
    return this.meetingsService.update(id, updateMeetingDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.meetingsService.remove(id);
  }

  // State transitions
  @Post(':id/schedule')
  scheduleMeeting(@Param('id') id: string) {
    return this.meetingsService.scheduleMeeting(id);
  }

  @Post(':id/start')
  startMeeting(@Param('id') id: string, @Body('actorId') actorId: string) {
    return this.meetingsService.startMeeting(id, actorId);
  }

  @Post(':id/pause')
  pauseMeeting(@Param('id') id: string) {
    return this.meetingsService.pauseMeeting(id);
  }

  @Post(':id/resume')
  resumeMeeting(@Param('id') id: string) {
    return this.meetingsService.resumeMeeting(id);
  }

  @Post(':id/complete')
  completeMeeting(@Param('id') id: string) {
    return this.meetingsService.completeMeeting(id);
  }

  @Post(':id/archive')
  archiveMeeting(@Param('id') id: string) {
    return this.meetingsService.archiveMeeting(id);
  }

  // Agenda management
  @Post(':id/agenda/:itemId/activate')
  activateAgendaItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body('actorId') actorId: string,
  ) {
    return this.meetingsService.activateAgendaItem(id, itemId, actorId);
  }

  @Post(':id/agenda/:itemId/complete')
  completeAgendaItem(@Param('id') id: string, @Param('itemId') itemId: string) {
    return this.meetingsService.completeAgendaItem(id, itemId);
  }

  @Post(':id/agenda/:itemId/skip')
  skipAgendaItem(@Param('id') id: string, @Param('itemId') itemId: string) {
    return this.meetingsService.skipAgendaItem(id, itemId);
  }

  @Post(':id/agenda')
  addAgendaItem(@Param('id') id: string, @Body() item: any) {
    return this.meetingsService.addAgendaItem(id, item);
  }

  // Decisions & Voting
  @Post(':id/decisions')
  createDecision(@Param('id') id: string, @Body() decision: any, @Body('actorId') actorId: string) {
    return this.meetingsService.createDecision(id, decision, actorId);
  }

  @Post(':id/decisions/:decisionId/vote')
  castVote(
    @Param('id') id: string,
    @Param('decisionId') decisionId: string,
    @Body('voterId') voterId: string,
    @Body('vote') vote: 'YES' | 'NO' | 'ABSTAIN',
  ) {
    return this.meetingsService.castVote(id, decisionId, voterId, vote);
  }

  @Post(':id/decisions/:decisionId/lock')
  lockDecision(
    @Param('id') id: string,
    @Param('decisionId') decisionId: string,
    @Body('actorId') actorId: string,
  ) {
    return this.meetingsService.lockDecision(id, decisionId, actorId);
  }

  // Action Items
  @Post(':id/actions')
  createActionItem(@Param('id') id: string, @Body() actionItem: any, @Body('actorId') actorId: string) {
    return this.meetingsService.createActionItem(id, actionItem, actorId);
  }

  // Live Notes
  @Post(':id/notes')
  addLiveNote(
    @Param('id') id: string,
    @Body('content') content: string,
    @Body('actorId') actorId: string,
    @Body('actorName') actorName: string,
  ) {
    return this.meetingsService.addLiveNote(id, content, actorId, actorName);
  }

  // Participants
  @Post(':id/participants/:participantId/attendance')
  updateAttendance(
    @Param('id') id: string,
    @Param('participantId') participantId: string,
    @Body('isPresent') isPresent: boolean,
  ) {
    return this.meetingsService.updateAttendance(id, participantId, isPresent);
  }

  @Post(':id/participants')
  addParticipant(@Param('id') id: string, @Body() participant: any) {
    return this.meetingsService.addParticipant(id, participant);
  }

  // Minutes
  @Post(':id/minutes/generate')
  generateMinutes(@Param('id') id: string, @Body('preparedBy') preparedBy: string) {
    return this.meetingsService.generateMinutes(id, preparedBy);
  }

  @Post(':id/minutes/:minutesId/approve')
  approveMinutes(
    @Param('id') id: string,
    @Param('minutesId') minutesId: string,
    @Body('approvedBy') approvedBy: string,
  ) {
    return this.meetingsService.approveMinutes(id, minutesId, approvedBy);
  }

  // Quorum validation
  @Get(':id/quorum')
  validateQuorum(@Param('id') id: string) {
    return { valid: this.meetingsService.validateQuorum(id) };
  }
}
