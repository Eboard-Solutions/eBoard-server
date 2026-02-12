import { eFREQUENCY, eMEETING_FORMAT } from 'src/common/enums/meeting.enum';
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
@Index(['organisationId', 'date'])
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
  format: eMEETING_FORMAT;

  @Column({
    type: 'enum',
    enum: eFREQUENCY,
    default: eFREQUENCY.ONCE,
  })
  meetingFrequency: eFREQUENCY;

  @Column({ nullable: true })
  location?: string;

  @Column({ nullable: true })
  onlineMeetingLink?: string;

  @Column('timestampz')
  date: Date;

  @Column('timestampz')
  startTime: Date;

  @Column('timestampz')
  endTime: Date;

  //=== CREATED BY (User relation) ===
  @ManyToOne(() => User, (user) => user.meetings, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({
    name: 'createdBy',
    referencedColumnName: 'userId',
  })
  createdByUser: User;

  @OneToMany(() => MeetingAttendees, (attendee) => attendee.meeting)
  attendees: MeetingAttendees[];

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
