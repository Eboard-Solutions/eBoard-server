import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OneToMany } from 'typeorm/decorator/relations/OneToMany';
import { User } from '../../users/entities/user.entity';
import { OrgStatus } from '../../../common/enums/status.enum';
import { Meeting } from '../../../modules/meetings/entities/meeting.entity';

@Entity('organisation')
export class Organisation {
  @PrimaryGeneratedColumn('uuid')
  organisationId: string;

  @Column({ unique: true })
  organisationName: string;

  @Column({ unique: true, nullable: true, type: 'varchar', length: 20 })
  @Index()
  orgCode: string | null;

  @Column({ unique: true, nullable: true })
  OrgEmail: string;

  @Column({
    type: 'text',
    nullable: true,
  })
  description: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  phoneNumber: string;

  @Column({ nullable: true })
  websiteUrl: string;

  @Column({ nullable: true })
  logoUrl: string;

  /**
   * Used during login for tenant isolation
   * Example: KIR001, ABC123
   */

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => User, (user) => user.organisation)
  users: User[];

  @Column({
    type: 'enum',
    enum: OrgStatus,
    default: OrgStatus.PENDING,
  })
  status: OrgStatus;

  @OneToMany(() => Meeting, (meeting) => meeting.organisation)
  meetings: Meeting[];

  //Approval metadata
  @Column({ nullable: true, type: 'uuid' })
  approvedBy: string | null;

  @Column({ nullable: true, type: 'timestamp' })
  approvedAt: Date | null;

  @Column({ nullable: true, type: 'uuid' })
  rejectionReason: string | null;

  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;
}
