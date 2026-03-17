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
import { User } from 'src/modules/users/entities/user.entity';
import { Organisation } from 'src/modules/organisations/entities/organisation.entity';
import {
  eREMINDER_TYPE,
  eREMINDER_STATUS,
} from 'src/common/enums/meeting.enum';

@Entity('meeting_reminders')
@Index(['organisationId', 'meetingId'])
@Index(['organisationId', 'status'])
@Index(['scheduledFor', 'status'])
export class MeetingReminder {
  @PrimaryGeneratedColumn('uuid')
  reminderId: string;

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

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({
    type: 'enum',
    enum: eREMINDER_TYPE,
  })
  type: eREMINDER_TYPE;

  @Column({
    type: 'enum',
    enum: eREMINDER_STATUS,
    default: eREMINDER_STATUS.SCHEDULED,
  })
  status: eREMINDER_STATUS;

  // When to send the reminder
  @Column({ type: 'timestamp' })
  scheduledFor: Date;

  // Minutes before meeting (e.g., 15, 30, 60, 1440 for 1 day)
  @Column({ type: 'int' })
  minutesBefore: number;

  // Custom message
  @Column({ type: 'text', nullable: true })
  message?: string;

  // Delivery details
  @Column({ type: 'timestamp', nullable: true })
  sentAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  deliveryDetails?: {
    messageId?: string;
    error?: string;
    retryCount?: number;
  };

  // For WhatsApp and SMS
  @Column({ nullable: true })
  phoneNumber?: string;

  // For email
  @Column({ nullable: true })
  email?: string;

  // @Column({ nullable: true })
  reminderTime?: string; // Time until meeting in minutes, used for email templates

  // Metadata
  @Column({ type: 'boolean', default: false })
  isRead: boolean;

  @Column({ type: 'timestamp', nullable: true })
  readAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
