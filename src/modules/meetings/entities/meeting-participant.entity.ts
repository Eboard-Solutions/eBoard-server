import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MeetingSession } from './meeting-session.entity';
import { User } from 'src/modules/users/entities/user.entity';
import { Organisation } from 'src/modules/organisations/entities/organisation.entity';
import { ePARTICIPANT_STATUS } from 'src/common/enums/meeting.enum';

@Entity('meeting_participants')
@Index(['organisationId', 'sessionId'])
@Index(['sessionId', 'userId'])
@Index(['organisationId', 'participantStatus'])
export class MeetingParticipant {
  @PrimaryGeneratedColumn('uuid')
  participantId: string;

  @Column({ type: 'uuid' })
  sessionId: string;

  @ManyToOne(() => MeetingSession, (session) => session.participants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'sessionId' })
  session: MeetingSession;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'uuid' })
  @Index()
  organisationId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organisationId' })
  organisation: Organisation;

  @Column({
    type: 'enum',
    enum: ePARTICIPANT_STATUS,
    default: ePARTICIPANT_STATUS.JOINING,
  })
  participantStatus: ePARTICIPANT_STATUS;

  // WebRTC peer connection details
  @Column({ nullable: true })
  peerId?: string;

  @Column({ nullable: true })
  socketId?: string;

  @Column({ type: 'timestamp', nullable: true })
  joinedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  leftAt?: Date;

  // Media states
  @Column({ type: 'boolean', default: false })
  audioEnabled: boolean;

  @Column({ type: 'boolean', default: false })
  videoEnabled: boolean;

  @Column({ type: 'boolean', default: false })
  screenShareEnabled: boolean;

  @Column({ type: 'boolean', default: false })
  isHandRaised: boolean;

  @Column({ type: 'boolean', default: false })
  isSpeaking: boolean;

  // Participant role in session
  @Column({ type: 'varchar', nullable: true })
  sessionRole?: 'host' | 'co-host' | 'presenter' | 'participant';

  // Connection quality
  @Column({ type: 'jsonb', nullable: true })
  connectionQuality?: {
    latency: number;
    bandwidth: number;
    packetLoss: number;
    quality: 'excellent' | 'good' | 'fair' | 'poor';
  };

  // Device information
  @Column({ type: 'jsonb', nullable: true })
  deviceInfo?: {
    browser: string;
    os: string;
    deviceType: 'desktop' | 'mobile' | 'tablet';
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
