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
import { Meeting } from './meeting.entity';
import { MeetingSession } from './meeting-session.entity';
import { Organisation } from '../../organisations/entities/organisation.entity';
import { User } from '../../users/entities/user.entity';
import { eRECORDING_STATUS } from '../../../common/enums/meeting.enum';

@Entity('meeting_recordings')
@Index(['organisationId', 'meetingId'])
@Index(['organisationId', 'status'])
export class MeetingRecording {
  @PrimaryGeneratedColumn('uuid')
  recordingId: string;

  @Column({ type: 'uuid' })
  @Index()
  meetingId: string;

  @ManyToOne(() => Meeting, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'meetingId' })
  meeting: Meeting;

  @Column({ type: 'uuid' })
  sessionId: string;

  @ManyToOne(() => MeetingSession, (session) => session.recordings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'sessionId' })
  session: MeetingSession;

  @Column({ type: 'uuid' })
  @Index()
  organisationId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organisationId' })
  organisation: Organisation;

  @Column({ nullable: false })
  title: string;

  @Column({
    type: 'enum',
    enum: eRECORDING_STATUS,
    default: eRECORDING_STATUS.PENDING,
  })
  status: eRECORDING_STATUS;

  // Recording file details
  @Column({ nullable: true })
  blobName: string;

  @Column({ nullable: true })
  contentHash: string;

  @Column({ type: 'bigint', nullable: true })
  fileSize?: number;

  @Column({ nullable: true })
  duration?: number; // in seconds

  @Column({ nullable: true })
  format?: string; // mp4, webm, etc

  // Recording timestamps
  @Column({ type: 'timestamp', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  stoppedAt?: Date;

  @Column({ type: 'uuid', nullable: true })
  startedBy?: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'startedBy' })
  initiator: User;

  // Processing details
  @Column({ type: 'jsonb', nullable: true })
  processingDetails?: {
    progress: number;
    stage: string;
    error?: string;
  };

  // Thumbnail
  @Column({ nullable: true })
  thumbnailUrl?: string;

  // Access control
  @Column({ type: 'boolean', default: true })
  isPublic: boolean;

  @Column({ type: 'simple-array', nullable: true })
  sharedWith?: string[]; // User IDs

  // Download tracking
  @Column({ type: 'int', default: 0 })
  downloadCount: number;

  @Column({ type: 'int', default: 0 })
  viewCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
