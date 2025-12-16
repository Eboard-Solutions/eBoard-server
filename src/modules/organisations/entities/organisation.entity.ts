import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OneToMany } from 'typeorm/decorator/relations/OneToMany';
import { User } from '../../users/entities/user.entity';
import { OrgStatus } from 'src/common/enums/status.enum';

@Entity('organisation')
export class Organisation {
  @PrimaryGeneratedColumn('uuid')
  organisationId: string;

  @PrimaryColumn({ unique: true })
  OrgName: string;

  @Column({ unique: true })
  orgCode: string;

  @Column({
    nullable: true,
  })
  description: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  phoneNumber: string;

  @Column({ nullable: true })
  website_url: string;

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

  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;
}
