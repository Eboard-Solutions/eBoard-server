import { ResolutionStatus } from 'src/common/enums/resolutions.enum';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('resolutions')
@Index(['organisationId', 'createdAt'])
export class Resolution {
  @PrimaryGeneratedColumn('uuid')
  resolutionId: string;

  @Column('uuid')
  organisationId: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({
    type: 'enum',
    enum: ResolutionStatus,
    default: ResolutionStatus.DRAFT,
  })
  status: ResolutionStatus;

  @Column('uuid', { nullable: true })
  meetingId: string | null;

  @Column('uuid')
  proposedBy: string;

  @Column('uuid', { nullable: true })
  secondedBy: string | null;

  @Column({ type: 'timestamp' })
  votingDeadline: Date;

  @Column({ type: 'int', default: 0 })
  quorumRequired: number;

  @Column({ type: 'text', nullable: true })
  outcome: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @CreateDateColumn({ type: 'timestamp' })
  updatedAt: Date;
}
