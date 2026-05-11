import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Meeting,
  MeetingParticipant,
  MeetingRecording,
  MeetingSession,
  MeetingTranscript,
} from './entities';
import { Repository } from 'typeorm';
import { CreateSessionDto, UpdateParticipantDto } from './dto/index';
import {
  eMEETING_FORMAT,
  eMEETING_SESSION_STATUS,
  eMEETING_STATUS,
  ePARTICIPANT_STATUS,
} from '../../common/enums/meeting.enum';
import { randomBytes } from 'crypto';
@Injectable()
export class MeetingSessionService {
  constructor(
    @InjectRepository(MeetingSession)
    private sessionRepo: Repository<MeetingSession>,
    @InjectRepository(MeetingParticipant)
    private participantRepo: Repository<MeetingParticipant>,
    @InjectRepository(Meeting) private meetingRepo: Repository<Meeting>,
    @InjectRepository(MeetingRecording)
    private recordingRepo: Repository<MeetingRecording>,
    @InjectRepository(MeetingTranscript)
    private transcriptRepo: Repository<MeetingTranscript>,
  ) {}

  //create a new meeting session (start video call)

  createSession = async (
    organisationId: string,
    userId: string,
    createDto: CreateSessionDto,
  ): Promise<MeetingSession> => {
    const meeting = await this.meetingRepo.findOne({
      where: {
        meetingId: createDto.meetingId,
        organisationId,
      },
    });

    if (!meeting) throw new NotFoundException('Meeting not found');

    //only allow sessions for online or hybrid meetings
    if (meeting.meetingFormat === eMEETING_FORMAT.PHYSICAL)
      throw new BadRequestException(
        'Cannot create video session for physical-only meeting',
      );

    //check if session already exists
    const existing = await this.sessionRepo.findOne({
      where: {
        sessionStatus: eMEETING_SESSION_STATUS.ACTIVE,
        meetingId: meeting.meetingId,
      },
    });

    if (existing) {
      throw new BadRequestException(
        'An active session already exists for this meeting',
      );
    }

    //generate a unique room id and session token
    const roomId = `room_${meeting.meetingId}_${Date.now()}`;
    const sessionToken = randomBytes(32).toString('hex');

    const defaultConfig = {
      allowRecording: true,
      allowScreenShare: true,
      allowChat: true,
      maxParticipant: 100,
      waitingRoomEnabled: false,
      muteParticipantsOnEntry: true,
      requireApprovalToJoin: false,
    };

    const session = this.sessionRepo.create({
      meetingId: meeting.meetingId,
      organisationId,
      roomId,
      sessionToken,
      sessionStatus: eMEETING_SESSION_STATUS.WAITING,
      startedBy: userId,
      configuration: createDto.configuration || defaultConfig,
      metadata: {
        peakParticipants: 0,
        totalJoins: 0,
        totalMessages: 0,
      },
    });

    const saved = await this.sessionRepo.save(session);

    //update meeting status to in progress
    await this.meetingRepo.update(meeting.meetingId, {
      meetingStatus: eMEETING_STATUS.INPROGRESS,
      actualStartTime: new Date(),
    });

    return saved;
  };

  async startSession(
    organisationId: string,
    sessionId: string,
    userId: string,
  ): Promise<MeetingSession> {
    const session = await this.findOne(organisationId, sessionId);

    if (session.sessionStatus !== eMEETING_SESSION_STATUS.WAITING)
      throw new BadRequestException(
        'Session has already been started or ended',
      );

    session.sessionStatus = eMEETING_SESSION_STATUS.ACTIVE;
    session.startedAt = new Date();
    session.startedBy = userId;

    return await this.sessionRepo.save(session);
  }

  // End the session
  async endSession(
    organisationId: string,
    sessionId: string,
    userId: string,
  ): Promise<MeetingSession> {
    const session = await this.findOne(organisationId, sessionId);

    if (session.sessionStatus === eMEETING_SESSION_STATUS.ENDED) {
      throw new BadRequestException('Session has already ended');
    }

    session.sessionStatus = eMEETING_SESSION_STATUS.ENDED;
    session.endedAt = new Date();
    session.endedBy = userId;

    const saved = await this.sessionRepo.save(session);

    // Update meeting status to completed
    await this.meetingRepo.update(session.meetingId, {
      meetingStatus: eMEETING_STATUS.COMPLETED,
      actualEndTime: new Date(),
    });

    // Mark all participants as left
    await this.participantRepo.update(
      { sessionId, participantStatus: ePARTICIPANT_STATUS.CONNECTED },
      { participantStatus: ePARTICIPANT_STATUS.LEFT, leftAt: new Date() },
    );

    return saved;
  }

  // Get session by ID
  async findOne(
    organisationId: string,
    sessionId: string,
  ): Promise<MeetingSession> {
    const session = await this.sessionRepo.findOne({
      where: { sessionId, organisationId },
      relations: ['meeting', 'starter', 'ender'],
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    return session;
  }

  // Get active session for a meeting
  async getActiveSession(
    organisationId: string,
    meetingId: string,
  ): Promise<MeetingSession | null> {
    return await this.sessionRepo.findOne({
      where: {
        meetingId,
        organisationId,
        sessionStatus: eMEETING_SESSION_STATUS.ACTIVE,
      },
      relations: ['meeting'],
    });
  }

  // Join session as participant
  async joinSession(
    organisationId: string,
    sessionId: string,
    userId: string,
    peerId: string,
    socketId: string,
  ): Promise<MeetingParticipant> {
    const session = await this.findOne(organisationId, sessionId);

    if (session.sessionStatus !== eMEETING_SESSION_STATUS.ACTIVE) {
      throw new BadRequestException('Session is not active');
    }

    // Check if already joined
    const existing = await this.participantRepo.findOne({
      where: { sessionId, userId, organisationId },
    });

    if (
      existing &&
      existing.participantStatus === ePARTICIPANT_STATUS.CONNECTED
    ) {
      throw new BadRequestException('User already in session');
    }

    const participant =
      existing ||
      this.participantRepo.create({
        sessionId,
        userId,
        organisationId,
        peerId,
        socketId,
      });

    participant.participantStatus = ePARTICIPANT_STATUS.CONNECTED;
    participant.joinedAt = new Date();
    participant.peerId = peerId;
    participant.socketId = socketId;

    const saved = await this.participantRepo.save(participant);

    // Update session metadata
    const participantCount = await this.participantRepo.count({
      where: { sessionId, participantStatus: ePARTICIPANT_STATUS.CONNECTED },
    });

    if (session.metadata) {
      session.metadata.totalJoins++;
      session.metadata.peakParticipants = Math.max(
        session.metadata.peakParticipants || 0,
        participantCount,
      );
    }

    await this.sessionRepo.save(session);

    return saved;
  }

  // Leave session
  async leaveSession(
    organisationId: string,
    sessionId: string,
    userId: string,
  ): Promise<void> {
    const participant = await this.participantRepo.findOne({
      where: { sessionId, userId, organisationId },
    });

    if (!participant) {
      throw new NotFoundException('Participant not found in session');
    }

    participant.participantStatus = ePARTICIPANT_STATUS.LEFT;
    participant.leftAt = new Date();

    await this.participantRepo.save(participant);
  }

  // Update participant media state
  async updateParticipant(
    organisationId: string,
    sessionId: string,
    userId: string,
    updateDto: UpdateParticipantDto,
  ): Promise<MeetingParticipant> {
    const participant = await this.participantRepo.findOne({
      where: { sessionId, userId, organisationId },
    });

    if (!participant) {
      throw new NotFoundException('Participant not found');
    }

    Object.assign(participant, updateDto);
    return await this.participantRepo.save(participant);
  }

  // Get all participants in session
  async getParticipants(
    organisationId: string,
    sessionId: string,
  ): Promise<MeetingParticipant[]> {
    return await this.participantRepo.find({
      where: { sessionId, organisationId },
      relations: ['user'],
      order: { joinedAt: 'ASC' },
    });
  }

  // Get active participants count
  async getActiveParticipantsCount(
    organisationId: string,
    sessionId: string,
  ): Promise<number> {
    return await this.participantRepo.count({
      where: {
        sessionId,
        organisationId,
        participantStatus: ePARTICIPANT_STATUS.CONNECTED,
      },
    });
  }
}
