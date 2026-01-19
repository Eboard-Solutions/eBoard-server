import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { eROLE } from '../../../common/enums/role.enums';
import { UserStatus } from '../../../common/enums/status.enum';
import { Organisation } from 'src/modules/organisations/entities/organisation.entity';
import { CustomRole } from 'src/modules/custom-roles/entities/custom-role.entity';

@Entity('users')
@Index(['email', 'organisationId'], { unique: true })
export class User {
  @PrimaryGeneratedColumn('uuid')
  userId: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ unique: true })
  email: string;

  /** Nullable until user activates account via invite */

  @Column({ nullable: true })
  password: string;

  @Column({ default: false })
  mustChangePassword: boolean;

  @Column({
    nullable: true,
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  passwordChangeAt: Date;

  @Column({
    type: 'enum',
    enum: eROLE,
  })
  role: eROLE;

  @Column({ type: 'uuid', nullable: true })
  customRoleId: string | null;

  @ManyToOne(() => CustomRole, { nullable: true })
  @JoinColumn({ name: 'customRoleId' })
  customRole: CustomRole | null;

  @Column({ default: false })
  isOrganisationAdmin: boolean;

  @Column({ nullable: true })
  title: string;

  @Column({ nullable: true })
  phoneNumber: string;

  @Column({ nullable: true })
  profilePictureUrl: string;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.PENDING,
  })
  status: UserStatus;

  @Column({ nullable: true })
  lastLogin: Date;

  @Column({ nullable: true })
  refreshToken: string;

  /**Tenant binding (NON-NEGOTIABLE) */
  @Column({ type: 'uuid', nullable: true })
  organisationId: string | null;

  @ManyToOne(() => Organisation, (org) => org.users, {
    eager: true,
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({
    name: 'organisationId',
    referencedColumnName: 'organisationId',
    foreignKeyConstraintName: 'fk_users_organisation',
  })
  organisation: Organisation;

  @Column({ nullable: true })
  passwordResetToken?: string;

  @Column({ type: 'timestamp', nullable: true })
  passwordResetTokenExpiry?: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;
}
