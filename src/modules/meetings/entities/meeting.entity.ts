import {
  eFREQUENCY,
  eMEETING_FORMAT,
  eMEETING_PRIORITY,
  // eMEETING_SESSION_STATUS,
  eMEETING_STATUS,
  eMEETING_TYPE,
} from 'src/common/enums/meeting.enum';
import { Organisation } from 'src/modules/organisations/entities/organisation.entity';
import { User } from 'src/modules/users/entities/user.entity';
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
  DeleteDateColumn,
} from 'typeorm';
import { MeetingAttendees } from './meeting-attendees.entity';

@Entity('meetings')
@Index(['organisationId', 'scheduledDate'])
@Index(['organisationId', 'createdAt'])
export class Meeting {
  @PrimaryGeneratedColumn('uuid')
  meetingId: string;

  //=== TENANT ISOLATION ===
  @Column()
  @Index()
  organisationId: string;

  @ManyToOne(() => Organisation, (org) => org.meetings, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({
    name: 'organisationId',
  })
  organisation: Organisation;

  @Column({ nullable: false })
  title: string;

  @Column({ nullable: true })
  description?: string;

  @Column({
    type: 'enum',
    enum: eMEETING_FORMAT,
    default: eMEETING_FORMAT.ONLINE,
  })
  meetingFormat: eMEETING_FORMAT;

  @Column({
    type: 'enum',
    enum: eFREQUENCY,
    default: eFREQUENCY.ONCE,
  })
  meetingFrequency: eFREQUENCY;

  @Column({
    type: 'enum',
    enum: eMEETING_TYPE,
    default: eMEETING_TYPE.REGULAR,
  })
  meetingType: eMEETING_TYPE;

  @Column({
    type: 'enum',
    enum: eMEETING_STATUS,
    default: eMEETING_STATUS.SCHEDULED,
  })
  meetingStatus: eMEETING_STATUS;

  // @Column({
  //   type: 'enum',
  //   enum: eMEETING_SESSION_STATUS,
  //   default: eMEETING_SESSION_STATUS.WAITING,
  // })
  // meetingSession: eMEETING_SESSION_STATUS;

  @Column({
    type: 'enum',
    enum: eMEETING_PRIORITY,
    default: eMEETING_PRIORITY.MEDIUM,
  })
  meetingPriority: eMEETING_PRIORITY;

  @Column({ nullable: true })
  location?: string;

  @Column({ nullable: true })
  onlineMeetingLink?: string;

  @Column({ nullable: true })
  rsvpLink?: string;

  //for digital check-in at physical venue
  @Column({ nullable: true })
  checkInCode?: string;

  @Column('timestamp')
  scheduledDate: Date;

  @Column({ type: 'time' })
  startTime: Date;

  @Column({ type: 'time' })
  endTime: Date;

  @Column('timestamp', {
    default: () => 'CURRENT_TIMESTAMP',
  })
  actualStartTime: Date;

  @Column('timestamp', {
    default: () => 'CURRENT_TIMESTAMP',
  })
  actualEndTime: Date;

  //=== CREATED BY (User relation) ===
  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({
    name: 'createdBy',
    referencedColumnName: 'userId',
  })
  creator: User;

  @OneToMany(() => MeetingAttendees, (attendee) => attendee.meeting)
  attendees: MeetingAttendees[];

  //Quorum settings
  @Column({ type: 'int', nullable: true })
  quorumRequired?: number;

  @Column({ type: 'boolean', default: false })
  quorumMet?: boolean;

  // @Column({ type: 'jsonb', nullable: true })
  // minutes?: {
  //   content: string;
  //   summary: string;
  //   recordedBy: string;
  //   recordedAt: Date;
  //   updatedBy?: string;
  //   updatedAt?: Date;
  // };

  @Column({ nullable: true })
  updatedBy?: string;

  @Column('timestamp', {
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt: Date;

  @Column('timestamp', {
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deletedAt?: Date;
}
