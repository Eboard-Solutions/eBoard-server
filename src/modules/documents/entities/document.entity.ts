import { DocumentAccessLevel } from "src/common/enums/document-access-level.enum"
import { BeforeInsert, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm"

@Entity()
export class DocumentEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column({ select: false })
    organisationId: string

    @Column()
    title: string

    @Column()
    fileName: string

    @Column()
    fileUrl: string

    @Column()
    fileType: string

    @Column({
        type: 'bigint',
        transformer: {
            to: (value: number) => value,
            from: (value: string) => parseInt(value, 10),
        },
    })
    fileSize: number

    @Column({ nullable: true })
    folderId?: string

    @Column({ type: 'simple-array', nullable: true })
    tags: string[]

    @Column({ default: 1, select: false })
    version: number

    @Column({ select: false })
    uploadedBy: string

    @Column({ nullable: true })
    uploadedByName?: string

    @Column({
        type: 'bigint',
        transformer: {
            to: (value: number) => value,
            from: (value: string) => parseInt(value, 10),
        },
    })
    uploadedAt: number

    @CreateDateColumn({ select: false })
    createdAt: Date

    @BeforeInsert()
    setUploadedAt() {
        if (!this.uploadedAt) {
            this.uploadedAt = Date.now();
        }
    }

    @Column({
        type: 'enum',
        enum: DocumentAccessLevel,
        default: DocumentAccessLevel.VIEWER
    })
    accessLevel: DocumentAccessLevel
}