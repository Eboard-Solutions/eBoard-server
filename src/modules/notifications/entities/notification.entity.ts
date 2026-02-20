import { NotificationCategory } from 'src/common/enums/notification-category.enum';
import { NotificationPriority } from 'src/common/enums/notification-priority.enum';
import {
  BeforeInsert,
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from 'src/modules/users/entities/user.entity';

@Entity()
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ select: false })
  organisationId: string;

  @Column()
  title: string;

  @Column({ type: 'text' })
  message: string;

  @ManyToOne(() => User, (user) => user.notifications, { onDelete: 'CASCADE' })
  user: User;

  @Column({
    type: 'bigint',
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseInt(value, 10),
    },
  })
  timestamp: number;

  @BeforeInsert()
  setTimestamp() {
    if (!this.timestamp) {
      this.timestamp = Date.now();
    }
  }

  @Column({ default: false })
  isRead: boolean;

  @Column({ default: false })
  isFlagged: boolean;

  @Column({
    type: 'enum',
    enum: NotificationCategory,
  })
  category: NotificationCategory;

  @Column({
    type: 'enum',
    enum: NotificationPriority,
    default: NotificationPriority.NORMAL,
  })
  priority: NotificationPriority;

  @Column({ nullable: true })
  targetRoute?: string;

  @Column({ nullable: true })
  actionLabel?: string;

  @Column()
  senderName: string;

  @Column()
  senderId: string;

  @Column()
  recipientId: string;

  @Column({ nullable: true })
  attachmentId?: string;

  @Column({ nullable: true })
  attachmentType?: string;

  @Column({
    type: 'bigint',
    nullable: true,
  })
  expiresAt: number;

  @Column({ default: 1, select: false })
  version: number;
}
