import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OneToMany } from 'typeorm/decorator/relations/OneToMany';
import { User } from '../../users/entities/user.entity';

@Entity('organisation')
export class Organisation {
  @PrimaryGeneratedColumn('uuid')
  organisationId: string;

  @PrimaryColumn({ unique: true })
  name: string;

  /**
   * Used during login for tenant isolation
   * Example: KIR001, ABC123
   */

  @Column({ unique: true })
  orgCode: string;

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => User, (user) => user.organisation)
  users: User[];

  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;
}
