import { Column, Entity, PrimaryGeneratedColumn, BeforeInsert } from 'typeorm';
import { PollStatus } from 'src/common/enums/poll-status.enum';
import { PollOption } from '../models/poll-option.model';

@Entity()
export class PollEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ select: false })
  organisationId: string;

  @Column({ nullable: true })
  meetingId: string;

  @Column()
  question: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'jsonb', default: [] })
  options: PollOption[];

  @Column({ default: false })
  anonymous: boolean;

  @Column({ default: false })
  multipleChoice: boolean;

  @Column({ default: false })
  requireQuorum: boolean;

  @Column({ nullable: true })
  quorumPercentage: number;

  @Column({
    type: 'enum',
    enum: PollStatus,
    default: PollStatus.DRAFT,
  })
  status: PollStatus;

  @Column({
    type: 'bigint',
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseInt(value, 10),
    },
  })
  expiresAt: number;

  @Column({ select: false })
  createdBy: string;

  @Column({ type: 'bigint', nullable: true, transformer: { to: (v: number) => v, from: (v: string) => v ? parseInt(v, 10) : null } })
  closedAt: number;

  @Column({ type: 'uuid', nullable: true })
  closedBy: string;

  @Column({
    type: 'bigint',
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseInt(value, 10),
    },
  })
  createdAt: number;

  @BeforeInsert()
  setCreatedAt() {
    if (!this.createdAt) {
      this.createdAt = Date.now();
    }
  }

  @Column({ default: 1, select: false })
  version: number;
}
