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
import { MeetingMinutes } from './index';
import { User } from '../../users/entities/user.entity';
import { eNOTE_TYPE } from 'src/common/enums/meeting.enum';

@Entity('minute_items')
@Index(['minutesId', 'orderIndex'])
@Index(['minutesId', 'type'])
export class MinuteItem {
  @PrimaryGeneratedColumn('uuid')
  itemId: string;

  @Column({ type: 'uuid' })
  minutesId: string;

  @ManyToOne(() => MeetingMinutes, (minutes) => minutes.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'minutesId' })
  minutes: MeetingMinutes;

  @Column({ type: 'int' })
  orderIndex: number;

  @Column({
    type: 'enum',
    enum: eNOTE_TYPE,
    default: eNOTE_TYPE.GENERAL,
  })
  type: eNOTE_TYPE;

  @Column({ nullable: false })
  title: string;

  @Column({ type: 'text' })
  content: string;

  // For linking to agenda items (future implementation)
  @Column({ type: 'uuid', nullable: true })
  agendaItemId?: string;

  // Timestamp when this note was taken during meeting
  @Column({ type: 'timestamp', nullable: true })
  timestamp?: Date;

  // Who added this note
  @Column({ type: 'uuid', nullable: true })
  addedBy?: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'addedBy' })
  author: User;

  // For decisions with voting
  @Column({ type: 'jsonb', nullable: true })
  votingDetails?: {
    question: string;
    inFavor: number;
    against: number;
    abstain: number;
    isPassed: boolean;
    votes: {
      userId: string;
      name: string;
      vote: 'favor' | 'against' | 'abstain';
      timestamp: Date;
    }[];
  };

  // For action items
  @Column({ type: 'jsonb', nullable: true })
  actionItemDetails?: {
    description: string;
    assignedTo: {
      userId: string;
      name: string;
    }[];
    dueDate?: Date;
    priority: 'low' | 'medium' | 'high';
    status: 'open' | 'in-progress' | 'completed';
  };

  // Transcript reference (for online meetings)
  @Column({ type: 'uuid', nullable: true })
  transcriptSegmentId?: string;

  @Column({ type: 'boolean', default: false })
  isFromTranscript: boolean;

  // If manually edited after auto-transcription
  @Column({ type: 'boolean', default: false })
  wasEdited: boolean;

  // Attachments
  @Column({ type: 'jsonb', nullable: true })
  attachments?: {
    id: string;
    name: string;
    url: string;
    type: string;
    size: number;
  }[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
