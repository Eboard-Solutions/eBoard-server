import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('audit_logs')
export class Audit {
  @PrimaryGeneratedColumn('uuid')
  logId: string;

  @Column()
  @Index()
  eventType: string;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  performedby: string | null;

  @Column({ nullable: true })
  performerEmail: string | null;
  @Column({ nullable: true })
  performerRole: string | null;
  @Column({ type: 'uuid', nullable: true })
  @Index()
  affectedUser: string | null;

  @Column({ nullable: true })
  affectedEmail: string | null;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  relatedOrg: string | null;

  @Column({ type: 'text', nullable: true })
  details: string;

  @Column({ type: 'jsonb', nullable: true })
  extraData: Record<string, any>;

  @Column({ nullable: true })
  sourceIp: string;

  @Column({ nullable: true })
  clientInfo: string;
  @Column({ default: true })
  wasSuccessful: boolean;

  @Column({ type: 'text', nullable: true })
  failureReason: string;

  @CreateDateColumn()
  @Index()
  occuredAt: Date;
}
