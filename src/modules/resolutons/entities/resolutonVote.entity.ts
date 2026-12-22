import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('resolution_votes')
@Index(['resolutionId', 'userId'], { unique: true })
export class ResolutionVote {
  @PrimaryGeneratedColumn('uuid')
  voteId: string;

  @Column('uuid')
  resolutionId: string;

  @Column('uuid')
  userId: string;

  @Column({ type: 'enum', enum: ['FOR', 'AGAINST', 'ABSTAIN'] })
  vote: 'FOR' | 'AGAINST' | 'ABSTAIN';

  @CreateDateColumn()
  createdAt: Date;
}
