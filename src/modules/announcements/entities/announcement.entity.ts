import { Audience, AudienceType } from "src/common/enums/announcement-audience.enum"
import { BeforeInsert, Column, Entity, PrimaryGeneratedColumn } from "typeorm"

@Entity()
export class AnnouncementEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column()
    title: string

    @Column({ type: 'text' })
    content: string

    @Column({ default: false })
    isPinned: boolean

    @Column({
        type: 'json',
        nullable: false
    })
    audience: Audience

    @Column()
    publishedBy: string

    @Column({ nullable: true })
    publishedByName: string

    @Column({
        type: 'bigint',
        transformer: {
            to: (value: number) => value,
            from: (value: string) => parseInt(value, 10),
        },
    })
    publishedAt: number

    @Column({
        type: 'bigint',
        nullable: true,
        transformer: {
            to: (value: number | null) => value,
            from: (value: string | null) => value ? parseInt(value, 10) : null,
        },
    })
    expiresAt: number

    @BeforeInsert()
    setPublishedAt() {
        if (!this.publishedAt) {
            this.publishedAt = Date.now();
        }
        
        if (!this.audience) {
            this.audience = { type: AudienceType.ALL };
        }
    }

    @Column({ default: 1 })
    version: number
}