import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Meeting } from './meeting.entity';
import { Organisation } from 'src/modules/organisations/entities/organisation.entity';
import { User } from 'src/modules/users/entities/user.entity';
import { eMEETING_SESSION_STATUS } from '../../../common/enums/meeting.enum';
import { MeetingParticipant, MeetingRecording } from './index';

@Entity('meeting_sessions')
@Index(['organisationId', 'meetingId'])
@Index(['organisationId', 'sessionStatus'])
export class MeetingSession {
  @PrimaryGeneratedColumn('uuid')
  sessionId: string;

  @Column({ type: 'uuid' })
  @Index()
  meetingId: string;

  @ManyToOne(() => Meeting, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'meetingId' })
  meeting: Meeting;

  @Column({ type: 'uuid' })
  @Index()
  organisationId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organisationId' })
  organisation: Organisation;

  @Column({
    type: 'enum',
    enum: eMEETING_SESSION_STATUS,
    default: eMEETING_SESSION_STATUS.WAITING,
  })
  sessionStatus: eMEETING_SESSION_STATUS;

  // WebRTC Room/Channel ID for video conferencing
  @Column({ unique: true })
  roomId: string;

  // Session token for secure access
  @Column({ nullable: true })
  sessionToken?: string;

  @Column({ type: 'timestamp', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  endedAt?: Date;

  @Column({ type: 'uuid', nullable: true })
  startedBy?: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'startedBy' })
  starter: User;

  @Column({ type: 'uuid', nullable: true })
  endedBy?: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'endedBy' })
  ender: User;

  // Configuration
  @Column({ type: 'jsonb', nullable: true })
  configuration?: {
    allowRecording: boolean;
    allowScreenShare: boolean;
    allowChat: boolean;
    maxParticipants: number;
    waitingRoomEnabled: boolean;
    muteParticipantsOnEntry: boolean;
    requireApprovalToJoin: boolean;
  };

  // Session metadata
  @Column({ type: 'jsonb', nullable: true })
  metadata?: {
    peakParticipants: number;
    totalJoins: number;
    totalMessages: number;
    networkQuality?: 'excellent' | 'good' | 'fair' | 'poor';
  };

  @OneToMany(() => MeetingParticipant, (participant) => participant.session)
  participants: MeetingParticipant[];

  @OneToMany(() => MeetingRecording, (recording) => recording.session)
  recordings: MeetingRecording[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
