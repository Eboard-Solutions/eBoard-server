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
import { Agenda } from './agenda.entity';
import { User } from '../../users/entities/user.entity';
import { eAGENDA_ITEM_TYPE } from 'src/common/enums/meeting.enum';

@Entity('agenda_items')
@Index(['agendaId', 'orderIndex'])
export class AgendaItem {
  @PrimaryGeneratedColumn('uuid')
  itemId: string;

  @Column({ type: 'uuid' })
  agendaId: string;

  @ManyToOne(() => Agenda, (agenda) => agenda.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'agendaId' })
  agenda: Agenda;

  @Column({ type: 'int' })
  orderIndex: number;

  @Column({
    type: 'enum',
    enum: eAGENDA_ITEM_TYPE,
    default: eAGENDA_ITEM_TYPE.DISCUSSION,
  })
  type: eAGENDA_ITEM_TYPE;

  @Column({ nullable: false })
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'int', nullable: true })
  duration?: number; // in minutes

  @Column({ type: 'uuid', nullable: true })
  presenterId?: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'presenterId' })
  presenter: User;

  @Column({ nullable: true })
  presenterName?: string; // For external presenters

  @Column({ type: 'jsonb', nullable: true })
  attachments?: {
    id: string;
    name: string;
    url: string;
    type: string;
    size: number;
  }[];

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'timestamp', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
