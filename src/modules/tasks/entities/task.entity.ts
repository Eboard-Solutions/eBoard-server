import { TaskStatus } from "src/common/enums/task-status.enum"
import { TaskPriority } from "src/common/enums/task-priority.enum"
import { BeforeInsert, Column, Entity, PrimaryGeneratedColumn } from "typeorm"

@Entity()
export class TaskEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column({ select: false })
    organisationId: string

    @Column()
    title: string

    @Column({ type: 'text', nullable: true })
    description: string

    @Column({
        type: 'enum',
        enum: TaskStatus,
        default: TaskStatus.TODO
    })
    status: TaskStatus

    @Column({
        type: 'enum',
        enum: TaskPriority,
        default: TaskPriority.MEDIUM
    })
    priority: TaskPriority

    @Column()
    assigneeId: string

    @Column({
        type: 'bigint',
        transformer: {
            to: (value: number) => value,
            from: (value: string) => parseInt(value, 10),
        },
    })
    dueDate: number

    @Column({ nullable: true })
    meetingId: string

    @Column({ select: false })
    createdBy: string

    @Column({
        type: 'bigint',
        transformer: {
            to: (value: number) => value,
            from: (value: string) => parseInt(value, 10),
        },
    })
    createdAt: number

    @BeforeInsert()
    setCreatedAt() {
        if (!this.createdAt) {
            this.createdAt = Date.now();
        }
    }

    @Column({
        type: 'bigint',
        nullable: true,
        transformer: {
            to: (value: number | null) => value,
            from: (value: string | null) => value ? parseInt(value, 10) : null,
        },
    })
    completedAt: number

    @Column({ default: 1, select: false })
    version: number
}