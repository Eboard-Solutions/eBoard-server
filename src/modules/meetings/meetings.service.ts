import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { MeetingState } from '../../common/enums/meeting-state.enum';
import { AgendaItemStatus } from '../../common/enums/agenda-item-status.enum';
import { MeetingStateMachineService, MeetingSessionData } from './meeting-state-machine.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';

// In-memory storage for demo (replace with database in production)
const meetingsMap = new Map<string, MeetingSessionData>();

@Injectable()
export class MeetingsService {
  constructor(private readonly stateMachine: MeetingStateMachineService) {}

  create(createMeetingDto: CreateMeetingDto): MeetingSessionData {
    const meeting: MeetingSessionData = {
      id: `meeting-${Date.now()}`,
      meetingId: `meeting-${Date.now()}`,
      title: createMeetingDto.title,
      description: createMeetingDto.description,
      state: MeetingState.DRAFT,
      scheduledStart: new Date(createMeetingDto.scheduledStart),
      scheduledEnd: new Date(createMeetingDto.scheduledEnd),
      location: createMeetingDto.location,
      virtualLink: createMeetingDto.virtualLink,
      quorumRequired: createMeetingDto.quorumRequired || 4,
      quorumPresent: 0,
      chairpersonId: createMeetingDto.chairpersonId || '',
      secretaryId: createMeetingDto.secretaryId || '',
      participants: [],
      agendaItems: [],
      decisions: [],
      actionItems: [],
      liveNotes: [],
      createdBy: createMeetingDto.createdBy || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    meetingsMap.set(meeting.id, meeting);
    return meeting;
  }

  findAll(): MeetingSessionData[] {
    return Array.from(meetingsMap.values());
  }

  findOne(id: string): MeetingSessionData {
    const meeting = meetingsMap.get(id);
    if (!meeting) {
      throw new NotFoundException(`Meeting with ID ${id} not found`);
    }
    return meeting;
  }

  update(id: string, updateMeetingDto: UpdateMeetingDto): MeetingSessionData {
    const meeting = this.findOne(id);
    
    // Only allow updates in certain states
    if (![MeetingState.DRAFT, MeetingState.SCHEDULED].includes(meeting.state)) {
      throw new BadRequestException('Meeting can only be updated in DRAFT or SCHEDULED state');
    }

    const updatedMeeting = {
      ...meeting,
      ...updateMeetingDto,
      updatedAt: new Date(),
    };

    meetingsMap.set(id, updatedMeeting);
    return updatedMeeting;
  }

  remove(id: string): void {
    const meeting = this.findOne(id);
    
    if (meeting.state !== MeetingState.DRAFT && meeting.state !== MeetingState.ARCHIVED) {
      throw new BadRequestException('Only DRAFT or ARCHIVED meetings can be deleted');
    }

    meetingsMap.delete(id);
  }

  // State transitions
  scheduleMeeting(id: string): MeetingSessionData {
    const meeting = this.findOne(id);
    const newState = this.stateMachine.transitionState(meeting.state, MeetingState.SCHEDULED);
    
    const updatedMeeting = { ...meeting, state: newState, updatedAt: new Date() };
    meetingsMap.set(id, updatedMeeting);
    return updatedMeeting;
  }

  startMeeting(id: string, actorId: string): MeetingSessionData {
    const meeting = this.findOne(id);
    const updatedMeeting = this.stateMachine.startMeeting(meeting, actorId);
    meetingsMap.set(id, updatedMeeting);
    return updatedMeeting;
  }

  pauseMeeting(id: string): MeetingSessionData {
    const meeting = this.findOne(id);
    const updatedMeeting = this.stateMachine.pauseMeeting(meeting);
    meetingsMap.set(id, updatedMeeting);
    return updatedMeeting;
  }

  resumeMeeting(id: string): MeetingSessionData {
    const meeting = this.findOne(id);
    const updatedMeeting = this.stateMachine.resumeMeeting(meeting);
    meetingsMap.set(id, updatedMeeting);
    return updatedMeeting;
  }

  completeMeeting(id: string): MeetingSessionData {
    const meeting = this.findOne(id);
    const updatedMeeting = this.stateMachine.completeMeeting(meeting);
    meetingsMap.set(id, updatedMeeting);
    return updatedMeeting;
  }

  archiveMeeting(id: string): MeetingSessionData {
    const meeting = this.findOne(id);
    const updatedMeeting = this.stateMachine.archiveMeeting(meeting);
    meetingsMap.set(id, updatedMeeting);
    return updatedMeeting;
  }

  // Agenda management
  activateAgendaItem(meetingId: string, itemId: string, actorId: string): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    const updatedMeeting = this.stateMachine.activateAgendaItem(meeting, itemId, actorId);
    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  completeAgendaItem(meetingId: string, itemId: string): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    const updatedMeeting = this.stateMachine.completeAgendaItem(meeting, itemId);
    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  skipAgendaItem(meetingId: string, itemId: string): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    const updatedMeeting = this.stateMachine.skipAgendaItem(meeting, itemId);
    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  addAgendaItem(meetingId: string, item: any): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    
    if (![MeetingState.DRAFT, MeetingState.SCHEDULED].includes(meeting.state)) {
      throw new BadRequestException('Can only modify agenda in DRAFT or SCHEDULED state');
    }

    const newItem = {
      ...item,
      id: `agenda-${Date.now()}`,
      meetingId,
      status: AgendaItemStatus.PENDING,
      notes: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const updatedMeeting = {
      ...meeting,
      agendaItems: [...meeting.agendaItems, newItem],
      updatedAt: new Date(),
    };

    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  // Decision & Voting
  createDecision(meetingId: string, decision: any, actorId: string): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    
    if (meeting.state !== MeetingState.IN_PROGRESS) {
      throw new BadRequestException('Can only create decisions in active meeting');
    }

    const newDecision = {
      ...decision,
      id: `decision-${Date.now()}`,
      meetingId,
      votes: [],
      yesVotes: 0,
      noVotes: 0,
      abstentions: 0,
      result: 'PENDING',
      isLocked: false,
      createdBy: actorId,
      createdAt: new Date(),
    };

    const updatedMeeting = {
      ...meeting,
      decisions: [...meeting.decisions, newDecision],
      updatedAt: new Date(),
    };

    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  castVote(meetingId: string, decisionId: string, voterId: string, vote: 'YES' | 'NO' | 'ABSTAIN'): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    const updatedMeeting = this.stateMachine.castVote(meeting, decisionId, voterId, vote);
    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  lockDecision(meetingId: string, decisionId: string, actorId: string): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    const updatedMeeting = this.stateMachine.lockDecision(meeting, decisionId, actorId);
    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  // Action Items
  createActionItem(meetingId: string, actionItem: any, actorId: string): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    const updatedMeeting = this.stateMachine.createActionItem(meeting, actionItem, actorId);
    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  // Live Notes
  addLiveNote(meetingId: string, content: string, actorId: string, actorName: string): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    const updatedMeeting = this.stateMachine.addLiveNote(meeting, content, actorId, actorName);
    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  // Participants
  updateAttendance(meetingId: string, participantId: string, isPresent: boolean): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    const updatedMeeting = this.stateMachine.updateAttendance(meeting, participantId, isPresent);
    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  addParticipant(meetingId: string, participant: any): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    
    const newParticipant = {
      ...participant,
      id: `participant-${Date.now()}`,
      attendanceStatus: 'PENDING',
      isPresent: false,
      canVote: participant.role === 'MEMBER' || participant.role === 'CHAIR',
      hasVoted: false,
    };

    const updatedMeeting = {
      ...meeting,
      participants: [...meeting.participants, newParticipant],
      updatedAt: new Date(),
    };

    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  // Minutes
  generateMinutes(meetingId: string, preparedBy: string): any {
    const meeting = this.findOne(meetingId);
    
    if (meeting.state !== MeetingState.COMPLETED) {
      throw new BadRequestException('Meeting must be completed before generating minutes');
    }

    const minutes = this.stateMachine.generateMinutes(meeting, preparedBy);
    
    // Update meeting state
    const updatedMeeting = {
      ...meeting,
      state: MeetingState.MINUTES_GENERATED as MeetingState,
      minutesId: minutes.id,
      updatedAt: new Date(),
    };
    
    meetingsMap.set(meetingId, updatedMeeting);
    return minutes;
  }

  approveMinutes(meetingId: string, minutesId: string, approvedBy: string): MeetingSessionData {
    const meeting = this.findOne(meetingId);
    const updatedMeeting = this.stateMachine.approveMinutes(meeting, minutesId, approvedBy);
    meetingsMap.set(meetingId, updatedMeeting);
    return updatedMeeting;
  }

  // Validate quorum
  validateQuorum(meetingId: string): boolean {
    const meeting = this.findOne(meetingId);
    return this.stateMachine.validateQuorum(meeting, meeting.quorumRequired);
  }
}
