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
import { Organisation } from 'src/modules/organisations/entities/organisation.entity';

@Entity('meeting_attendees')
@Unique(['organisationId', 'meeting', 'user'])
@Index(['organisationId', 'meeting'])
@Index(['organisationId', 'user'])
@Index(['organisationId', 'attended'])
export class MeetingAttendees {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  meetingId: string;

  @Column()
  @Index()
  organisationId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organisationId' })
  organisation: Organisation;

  @ManyToOne(() => Meeting, (meeting) => meeting.attendees, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'meetingId',
    referencedColumnName: 'meetingId',
  })
  meeting: Meeting;

  @ManyToOne(() => User, (user) => user.meetingAttendees, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'userId',
    referencedColumnName: 'userId',
  })
  user: User;

  @Column({ default: false })
  attended: boolean;

  @Column({ type: 'timestamp', nullable: true })
  checkedInAt: Date;
}
