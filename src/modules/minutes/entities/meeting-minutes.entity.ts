// File: server/src/modules/minutes/entities/meeting-minutes.entity.ts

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
import { Meeting } from 'src/modules/meetings/entities/meeting.entity';
import { Organisation } from 'src/modules/organisations/entities/organisation.entity';
import { User } from 'src/modules/users/entities/user.entity';
import { eMINUTES_STATUS } from 'src/common/enums/meeting.enum';
import { MinuteItem } from './index';

@Entity('meeting_minutes')
@Index(['organisationId', 'meetingId'])
@Index(['organisationId', 'status'])
export class MeetingMinutes {
  @PrimaryGeneratedColumn('uuid')
  minutesId: string;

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

  @Column({ nullable: false })
  title: string;

  @Column({ type: 'text', nullable: true })
  summary?: string;

  @Column({
    type: 'enum',
    enum: eMINUTES_STATUS,
    default: eMINUTES_STATUS.DRAFT,
  })
  status: eMINUTES_STATUS;

  // Attendees present (snapshot from meeting)
  @Column({ type: 'jsonb', nullable: true })
  attendeesPresent?: {
    userId: string;
    name: string;
    role: string;
    present: boolean;
    checkInMethod?: string;
    checkInTime?: Date;
  }[];

  // Meeting details snapshot
  @Column({ type: 'timestamp', nullable: true })
  meetingStartTime?: Date;

  @Column({ type: 'timestamp', nullable: true })
  meetingEndTime?: Date;

  @Column({ nullable: true })
  location?: string;

  // Secretary/Recorder information
  @Column({ type: 'uuid' })
  recordedBy: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'recordedBy' })
  recorder: User;

  // For collaborative editing
  @Column({ type: 'simple-array', nullable: true })
  collaborators?: string[]; // User IDs who can edit

  // Approval workflow
  @Column({ type: 'uuid', nullable: true })
  reviewedBy?: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewedBy' })
  reviewer: User;

  @Column({ type: 'timestamp', nullable: true })
  reviewedAt?: Date;

  @Column({ type: 'uuid', nullable: true })
  approvedBy?: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'approvedBy' })
  approver: User;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt?: Date;

  // Version control
  @Column({ type: 'int', default: 1 })
  version: number;

  @Column({ type: 'uuid', nullable: true })
  parentMinutesId?: string;

  // Document export
  @Column({ nullable: true })
  pdfUrl?: string;

  @Column({ nullable: true })
  docxUrl?: string;

  // Auto-save support for real-time editing
  @Column({ type: 'timestamp', nullable: true })
  lastAutoSaveAt?: Date;

  @Column({ type: 'uuid', nullable: true })
  lastEditedBy?: string;

  // Link to transcript if meeting was recorded
  @Column({ type: 'uuid', nullable: true })
  transcriptId?: string;

  @OneToMany(() => MinuteItem, (item) => item.minutes, { cascade: true })
  items: MinuteItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
