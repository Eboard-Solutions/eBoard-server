import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { MeetingState } from '../../common/enums/meeting-state.enum';
import { AgendaItemStatus } from '../../common/enums/agenda-item-status.enum';
import { DecisionType } from '../../common/enums/decision-type.enum';
import { ApprovalMethod } from '../../common/enums/approval-method.enum';
import { ActionItemStatus } from '../../common/enums/action-item-status.enum';

// State transition map - defines valid transitions between states
const STATE_TRANSITIONS: Record<MeetingState, MeetingState[]> = {
  [MeetingState.DRAFT]: [MeetingState.SCHEDULED, MeetingState.ARCHIVED],
  [MeetingState.SCHEDULED]: [MeetingState.IN_PROGRESS, MeetingState.DRAFT, MeetingState.ARCHIVED],
  [MeetingState.IN_PROGRESS]: [MeetingState.PAUSED, MeetingState.COMPLETED],
  [MeetingState.PAUSED]: [MeetingState.IN_PROGRESS, MeetingState.COMPLETED],
  [MeetingState.COMPLETED]: [MeetingState.MINUTES_GENERATED, MeetingState.ARCHIVED],
  [MeetingState.MINUTES_GENERATED]: [MeetingState.MINUTES_APPROVED, MeetingState.COMPLETED],
  [MeetingState.MINUTES_APPROVED]: [MeetingState.ARCHIVED],
  [MeetingState.ARCHIVED]: [],
};

export interface MeetingSessionData {
  id: string;
  meetingId: string;
  title: string;
  description?: string;
  state: MeetingState;
  scheduledStart: Date;
  scheduledEnd: Date;
  actualStart?: Date;
  actualEnd?: Date;
  location?: string;
  virtualLink?: string;
  quorumRequired: number;
  quorumPresent: number;
  chairpersonId: string;
  secretaryId: string;
  participants: ParticipantData[];
  agendaItems: AgendaItemData[];
  activeAgendaItemId?: string;
  decisions: DecisionData[];
  actionItems: ActionItemData[];
  liveNotes: LiveNoteData[];
  minutesId?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ParticipantData {
  id: string;
  odlId: string;
  name: string;
  email: string;
  role: 'CHAIR' | 'SECRETARY' | 'MEMBER' | 'OBSERVER' | 'GUEST';
  attendanceStatus: string;
  joinedAt?: Date;
  leftAt?: Date;
  isPresent: boolean;
  canVote: boolean;
  hasVoted: boolean;
}

export interface AgendaItemData {
  id: string;
  meetingId: string;
  title: string;
  description?: string;
  ownerId: string;
  ownerName: string;
  duration: number;
  order: number;
  status: AgendaItemStatus;
  startedAt?: Date;
  endedAt?: Date;
  actualDuration?: number;
  notes: string[];
  decisionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DecisionData {
  id: string;
  meetingId: string;
  agendaItemId?: string;
  decisionText: string;
  decisionType: DecisionType;
  description?: string;
  approvalMethod: ApprovalMethod;
  majorityRule: number;
  quorumRequired: number;
  quorumPresent: number;
  votes: VoteData[];
  yesVotes: number;
  noVotes: number;
  abstentions: number;
  result?: 'APPROVED' | 'REJECTED' | 'PENDING';
  isLocked: boolean;
  lockedAt?: Date;
  lockedBy?: string;
  createdBy: string;
  createdAt: Date;
  finalizedAt?: Date;
  actionItemIds: string[];
}

export interface VoteData {
  id: string;
  decisionId: string;
  odlId: string;
  voterName: string;
  vote: 'YES' | 'NO' | 'ABSTAIN';
  votedAt: Date;
  isLocked: boolean;
}

export interface ActionItemData {
  id: string;
  meetingId: string;
  decisionId?: string;
  agendaItemId?: string;
  title: string;
  description?: string;
  ownerId: string;
  ownerName: string;
  dueDate: Date;
  status: ActionItemStatus;
  priority: string;
  notes?: string;
  createdBy: string;
  createdAt: Date;
  completedAt?: Date;
  closedAt?: Date;
}

export interface LiveNoteData {
  id: string;
  meetingId: string;
  agendaItemId?: string;
  content: string;
  summary?: string;
  version: number;
  previousVersionId?: string;
  createdBy: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
  isAutoSaved: boolean;
  timestamp?: string;
}

@Injectable()
export class MeetingStateMachineService {
  /**
   * Validate if a state transition is allowed
   */
  canTransition(currentState: MeetingState, newState: MeetingState): boolean {
    const allowedTransitions = STATE_TRANSITIONS[currentState];
    return allowedTransitions.includes(newState);
  }

  /**
   * Transition meeting to a new state
   */
  transitionState(currentState: MeetingState, newState: MeetingState): MeetingState {
    if (!this.canTransition(currentState, newState)) {
      throw new BadRequestException(
        `Invalid state transition from ${currentState} to ${newState}. ` +
        `Allowed transitions: ${STATE_TRANSITIONS[currentState].join(', ')}`
      );
    }
    return newState;
  }

  /**
   * Start a meeting (transition from SCHEDULED to IN_PROGRESS)
   */
  startMeeting(meeting: MeetingSessionData, actorId: string): MeetingSessionData {
    if (meeting.state !== MeetingState.SCHEDULED) {
      throw new BadRequestException('Meeting must be in SCHEDULED state to start');
    }

    const presentCount = meeting.participants.filter(p => p.isPresent).length;
    if (presentCount < meeting.quorumRequired) {
      throw new BadRequestException(
        `Cannot start meeting: Quorum not met. Required: ${meeting.quorumRequired}, Present: ${presentCount}`
      );
    }

    return {
      ...meeting,
      state: MeetingState.IN_PROGRESS,
      actualStart: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Pause a meeting (transition from IN_PROGRESS to PAUSED)
   */
  pauseMeeting(meeting: MeetingSessionData): MeetingSessionData {
    if (meeting.state !== MeetingState.IN_PROGRESS) {
      throw new BadRequestException('Only active meetings can be paused');
    }

    return {
      ...meeting,
      state: MeetingState.PAUSED,
      updatedAt: new Date(),
    };
  }

  /**
   * Resume a meeting (transition from PAUSED to IN_PROGRESS)
   */
  resumeMeeting(meeting: MeetingSessionData): MeetingSessionData {
    if (meeting.state !== MeetingState.PAUSED) {
      throw new BadRequestException('Only paused meetings can be resumed');
    }

    return {
      ...meeting,
      state: MeetingState.IN_PROGRESS,
      updatedAt: new Date(),
    };
  }

  /**
   * Complete a meeting (transition from IN_PROGRESS/PAUSED to COMPLETED)
   */
  completeMeeting(meeting: MeetingSessionData): MeetingSessionData {
    if (meeting.state !== MeetingState.IN_PROGRESS && meeting.state !== MeetingState.PAUSED) {
      throw new BadRequestException('Only active or paused meetings can be completed');
    }

    return {
      ...meeting,
      state: MeetingState.COMPLETED,
      actualEnd: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Activate an agenda item (only one ACTIVE at a time)
   */
  activateAgendaItem(meeting: MeetingSessionData, itemId: string, actorId: string): MeetingSessionData {
    if (meeting.state !== MeetingState.IN_PROGRESS) {
      throw new BadRequestException('Meeting must be active to change agenda items');
    }

    const itemToActivate = meeting.agendaItems.find(item => item.id === itemId);
    if (!itemToActivate) {
      throw new BadRequestException('Agenda item not found');
    }

    if (itemToActivate.status !== AgendaItemStatus.PENDING) {
      throw new BadRequestException('Only pending agenda items can be activated');
    }

    const updatedAgendaItems = meeting.agendaItems.map(item => {
      // Deactivate currently active item
      if (item.status === AgendaItemStatus.ACTIVE) {
        return {
          ...item,
          status: AgendaItemStatus.COMPLETED as AgendaItemStatus,
          endedAt: new Date(),
          actualDuration: item.startedAt 
            ? Math.floor((new Date().getTime() - new Date(item.startedAt).getTime()) / 60000)
            : item.duration,
          updatedAt: new Date(),
        };
      }
      // Activate the requested item
      if (item.id === itemId) {
        return {
          ...item,
          status: AgendaItemStatus.ACTIVE as AgendaItemStatus,
          startedAt: new Date(),
          updatedAt: new Date(),
        };
      }
      return item;
    });

    return {
      ...meeting,
      agendaItems: updatedAgendaItems,
      activeAgendaItemId: itemId,
      updatedAt: new Date(),
    };
  }

  /**
   * Complete an agenda item
   */
  completeAgendaItem(meeting: MeetingSessionData, itemId: string): MeetingSessionData {
    const updatedAgendaItems = meeting.agendaItems.map(item => {
      if (item.id === itemId && item.status === AgendaItemStatus.ACTIVE) {
        return {
          ...item,
          status: AgendaItemStatus.COMPLETED as AgendaItemStatus,
          endedAt: new Date(),
          actualDuration: item.startedAt 
            ? Math.floor((new Date().getTime() - new Date(item.startedAt).getTime()) / 60000)
            : item.duration,
          updatedAt: new Date(),
        };
      }
      return item;
    });

    // Find next pending item to auto-activate
    const nextPendingItem = updatedAgendaItems.find(
      item => item.status === AgendaItemStatus.PENDING
    );

    return {
      ...meeting,
      agendaItems: updatedAgendaItems,
      activeAgendaItemId: nextPendingItem?.id || undefined,
      updatedAt: new Date(),
    };
  }

  /**
   * Skip an agenda item
   */
  skipAgendaItem(meeting: MeetingSessionData, itemId: string): MeetingSessionData {
    const updatedAgendaItems = meeting.agendaItems.map(item => {
      if (item.id === itemId && item.status === AgendaItemStatus.ACTIVE) {
        return {
          ...item,
          status: AgendaItemStatus.SKIPPED as AgendaItemStatus,
          endedAt: new Date(),
          updatedAt: new Date(),
        };
      }
      return item;
    });

    const nextPendingItem = updatedAgendaItems.find(
      item => item.status === AgendaItemStatus.PENDING
    );

    return {
      ...meeting,
      agendaItems: updatedAgendaItems,
      activeAgendaItemId: nextPendingItem?.id || undefined,
      updatedAt: new Date(),
    };
  }

  /**
   * Validate quorum for voting
   */
  validateQuorum(meeting: MeetingSessionData, requiredQuorum: number): boolean {
    const presentVoters = meeting.participants.filter(
      p => p.isPresent && p.canVote
    ).length;
    return presentVoters >= requiredQuorum;
  }

  /**
   * Cast a vote on a decision
   */
  castVote(
    meeting: MeetingSessionData,
    decisionId: string,
    voterId: string,
    vote: 'YES' | 'NO' | 'ABSTAIN'
  ): MeetingSessionData {
    const decision = meeting.decisions.find(d => d.id === decisionId);
    if (!decision) {
      throw new BadRequestException('Decision not found');
    }

    if (decision.isLocked) {
      throw new ForbiddenException('Decision is locked and cannot be modified');
    }

    const voter = meeting.participants.find(p => p.odlId === voterId);
    if (!voter || !voter.canVote || !voter.isPresent) {
      throw new ForbiddenException('Only present voting members can cast votes');
    }

    // Check if voter already voted
    const existingVote = decision.votes.find(v => v.odlId === voterId);
    if (existingVote) {
      throw new BadRequestException('You have already cast your vote');
    }

    // Add vote
    const newVote: VoteData = {
      id: `vote-${Date.now()}`,
      decisionId,
      odlId: voterId,
      voterName: voter.name,
      vote,
      votedAt: new Date(),
      isLocked: false,
    };

    const updatedDecisions = meeting.decisions.map(d => {
      if (d.id !== decisionId) return d;

      const votes = [...d.votes, newVote];
      const yesVotes = votes.filter(v => v.vote === 'YES').length;
      const noVotes = votes.filter(v => v.vote === 'NO').length;
      const abstentions = votes.filter(v => v.vote === 'ABSTAIN').length;
      const totalVotes = yesVotes + noVotes + abstentions;

      // Check if all votes are in
      const requiredVotes = meeting.participants.filter(p => p.canVote && p.isPresent).length;
      
      let result = d.result;
      if (totalVotes >= requiredVotes) {
        const requiredMajority = (d.majorityRule / 100) * d.quorumPresent;
        result = yesVotes >= requiredMajority ? 'APPROVED' : 'REJECTED';
      }

      return {
        ...d,
        votes,
        yesVotes,
        noVotes,
        abstentions,
        result,
        updatedAt: new Date(),
      };
    });

    // Update voter's hasVoted status
    const updatedParticipants = meeting.participants.map(p => {
      if (p.odlId === voterId) {
        return { ...p, hasVoted: true };
      }
      return p;
    });

    return {
      ...meeting,
      decisions: updatedDecisions,
      participants: updatedParticipants,
      updatedAt: new Date(),
    };
  }

  /**
   * Lock a decision (finalize)
   */
  lockDecision(meeting: MeetingSessionData, decisionId: string, actorId: string): MeetingSessionData {
    const decision = meeting.decisions.find(d => d.id === decisionId);
    if (!decision) {
      throw new BadRequestException('Decision not found');
    }

    if (decision.isLocked) {
      throw new BadRequestException('Decision is already locked');
    }

    const updatedDecisions = meeting.decisions.map(d => {
      if (d.id !== decisionId) return d;
      return {
        ...d,
        isLocked: true,
        lockedAt: new Date(),
        lockedBy: actorId,
        finalizedAt: new Date(),
        updatedAt: new Date(),
      };
    });

    return {
      ...meeting,
      decisions: updatedDecisions,
      updatedAt: new Date(),
    };
  }

  /**
   * Create an action item
   */
  createActionItem(
    meeting: MeetingSessionData,
    actionItem: Partial<ActionItemData>,
    actorId: string
  ): MeetingSessionData {
    const newActionItem: ActionItemData = {
      id: `action-${Date.now()}`,
      meetingId: meeting.meetingId,
      decisionId: actionItem.decisionId,
      agendaItemId: actionItem.agendaItemId || meeting.activeAgendaItemId,
      title: actionItem.title || '',
      description: actionItem.description,
      ownerId: actionItem.ownerId || '',
      ownerName: actionItem.ownerName || '',
      dueDate: actionItem.dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: ActionItemStatus.OPEN,
      priority: actionItem.priority || 'medium',
      createdBy: actorId,
      createdAt: new Date(),
    };

    return {
      ...meeting,
      actionItems: [...meeting.actionItems, newActionItem],
      updatedAt: new Date(),
    };
  }

  /**
   * Add a live note
   */
  addLiveNote(
    meeting: MeetingSessionData,
    content: string,
    actorId: string,
    actorName: string
  ): MeetingSessionData {
    const note: LiveNoteData = {
      id: `note-${Date.now()}`,
      meetingId: meeting.meetingId,
      agendaItemId: meeting.activeAgendaItemId,
      content,
      version: 1,
      createdBy: actorId,
      createdByName: actorName,
      createdAt: new Date(),
      updatedAt: new Date(),
      isAutoSaved: false,
      timestamp: this.formatElapsedTime(
        meeting.actualStart ? Date.now() - new Date(meeting.actualStart).getTime() : 0
      ),
    };

    return {
      ...meeting,
      liveNotes: [...meeting.liveNotes, note],
      updatedAt: new Date(),
    };
  }

  /**
   * Update participant attendance
   */
  updateAttendance(
    meeting: MeetingSessionData,
    participantId: string,
    isPresent: boolean
  ): MeetingSessionData {
    const updatedParticipants = meeting.participants.map(p => {
      if (p.id !== participantId) return p;
      return {
        ...p,
        isPresent,
        attendanceStatus: isPresent ? 'PRESENT' : 'ABSENT',
        joinedAt: isPresent && !p.joinedAt ? new Date() : p.joinedAt,
        leftAt: !isPresent && p.isPresent ? new Date() : p.leftAt,
      };
    });

    const quorumPresent = updatedParticipants.filter(p => p.isPresent).length;

    return {
      ...meeting,
      participants: updatedParticipants,
      quorumPresent,
      updatedAt: new Date(),
    };
  }

  /**
   * Generate minutes from meeting data
   */
  generateMinutes(meeting: MeetingSessionData, preparedBy: string): any {
    const attendance = meeting.participants.map(p => ({
      odlId: p.odlId,
      name: p.name,
      email: p.email,
      role: p.role,
      status: p.attendanceStatus,
      joinedAt: p.joinedAt,
      leftAt: p.leftAt,
    }));

    const agendaSummaries = meeting.agendaItems.map(item => ({
      id: `summary-${item.id}`,
      agendaItemId: item.id,
      topic: item.title,
      discussion: item.notes.join('\n'),
      presenterId: item.ownerId,
      presenterName: item.ownerName,
      duration: item.duration,
      actualDuration: item.actualDuration,
    }));

    const minutes = {
      meetingId: meeting.meetingId,
      title: meeting.title,
      date: meeting.actualStart || meeting.scheduledStart,
      startTime: meeting.actualStart || meeting.scheduledStart,
      endTime: meeting.actualEnd || new Date(),
      location: meeting.location || '',
      attendance,
      agendaSummaries,
      decisions: meeting.decisions.map(d => ({
        id: d.id,
        title: d.decisionText,
        description: d.description,
        result: d.result,
        approvedBy: d.lockedBy,
        date: d.finalizedAt,
      })),
      actionItems: meeting.actionItems,
      status: 'DRAFT' as const,
      version: 1,
      preparedBy,
      preparedByName: '',
      preparedAt: new Date(),
      isLocked: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return minutes;
  }

  /**
   * Approve minutes
   */
  approveMinutes(meeting: MeetingSessionData, minutesId: string, approvedBy: string): MeetingSessionData {
    if (meeting.state !== MeetingState.MINUTES_GENERATED) {
      throw new BadRequestException('Minutes must be generated before approval');
    }

    return {
      ...meeting,
      state: MeetingState.MINUTES_APPROVED,
      minutesId,
      updatedAt: new Date(),
    };
  }

  /**
   * Archive meeting
   */
  archiveMeeting(meeting: MeetingSessionData): MeetingSessionData {
    const allowedFrom = [
      MeetingState.DRAFT,
      MeetingState.SCHEDULED,
      MeetingState.COMPLETED,
      MeetingState.MINUTES_APPROVED,
    ];

    if (!allowedFrom.includes(meeting.state)) {
      throw new BadRequestException('Meeting cannot be archived from current state');
    }

    return {
      ...meeting,
      state: MeetingState.ARCHIVED,
      updatedAt: new Date(),
    };
  }

  private formatElapsedTime(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
}
