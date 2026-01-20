import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Organisation } from '../../../modules/organisations/entities/organisation.entity';
import { RoleType } from '../../../common/enums/role.enums';

@Entity('custom_roles')
@Index(['roleName', 'organisationId'], { unique: true })
export class CustomRole {
  @PrimaryGeneratedColumn('uuid')
  roleId: string;

  @Column({ type: 'varchar', unique: true })
  @Index()
  roleName: string;

  @Column()
  description: string;

  @Column({ type: 'enum', enum: RoleType, default: RoleType.CUSTOM })
  roleType: RoleType;

  //sysem roles will have null organisationId(global)
  @Column({ type: 'uuid', nullable: true })
  @Index()
  organisationId: string | null;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn()
  organisation: Organisation;

  //JSON field to store permissions
  @Column({ type: 'jsonb', default: {} })
  permissions: {
    meetings?: {
      create?: boolean;
      read?: boolean;
      update?: boolean;
      delete?: boolean;
      approve?: boolean;
    };
    documents?: {
      create?: boolean;
      read?: boolean;
      update?: boolean;
      delete?: boolean;
      approve?: boolean;
    };
    users?: {
      create?: boolean;
      read?: boolean;
      update?: boolean;
      delete?: boolean;
      manageRoles?: boolean;
    };
    resolutions?: {
      create?: boolean;
      read?: boolean;
      update?: boolean;
      delete?: boolean;
      vote?: boolean;
    };
    reports?: {
      view?: boolean;
      export?: boolean;
    };
  };
  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;

  @Column()
  createdBy: string;
}
