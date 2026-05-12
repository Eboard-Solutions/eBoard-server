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
import { Meeting } from '../../meetings/entities/meeting.entity';
import { Organisation } from '../../organisations/entities/organisation.entity';
import { User } from '../../users/entities/user.entity';
import { AgendaItem } from './index';
import { eAGENDA_STATUS } from '../../../common/enums/meeting.enum';

@Entity('agendas')
@Index(['organisationId', 'meetingId'])
@Index(['organisationId', 'agendaStatus'])
export class Agenda {
  @PrimaryGeneratedColumn('uuid')
  agendaId: string;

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
  description?: string;

  @Column({
    type: 'enum',
    enum: eAGENDA_STATUS,
    default: eAGENDA_STATUS.DRAFT,
  })
  agendaStatus: eAGENDA_STATUS;

  @Column({ type: 'uuid' })
  createdBy: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'createdBy' })
  creator: User;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt?: Date;

  @Column({ type: 'uuid', nullable: true })
  publishedBy?: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'publishedBy' })
  publisher: User;

  @OneToMany(() => AgendaItem, (item) => item.agenda, { cascade: true })
  items: AgendaItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
