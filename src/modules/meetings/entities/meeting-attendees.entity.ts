import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Meeting } from './meeting.entity';
import { User } from 'src/modules/users/entities/user.entity';
import { eATTENDANCE_STATUS } from 'src/common/enums/meeting.enum';
import { Organisation } from 'src/modules/organisations/entities/organisation.entity';

@Entity('meeting_attendees')
@Unique(['organisationId', 'meeting', 'user'])
@Index(['organisationId', 'meeting'])
@Index(['organisationId', 'user'])
@Index(['organisationId', 'attendanceStatus'])
@Index(['meetingId', 'userId'], { unique: true })
export class MeetingAttendees {
  @PrimaryGeneratedColumn('uuid')
  attendeeId: string;

  @Column({ type: 'uuid' })
  meetingId: string;

  @ManyToOne(() => Meeting, (meeting) => meeting.attendees, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'meetingId',
    referencedColumnName: 'meetingId',
  })
  meeting: Meeting;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'userId',
    referencedColumnName: 'userId',
  })
  user: User;

  @Column({ type: 'uuid' })
  @Index()
  organisationId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organisationId' })
  organisation: Organisation;

  @Column({
    type: 'enum',
    enum: eATTENDANCE_STATUS,
    default: eATTENDANCE_STATUS.INVITED,
  })
  attendanceStatus: eATTENDANCE_STATUS;

  @Column({ type: 'timestamp', nullable: true })
  checkedInAt: Date;
}
