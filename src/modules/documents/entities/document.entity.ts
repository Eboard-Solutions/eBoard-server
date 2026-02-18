import { DocumentAccessLevel } from "src/common/enums/document-access-level.enum"
import { BeforeInsert, Column, Entity, PrimaryGeneratedColumn } from "typeorm"

@Entity()
export class DocumentEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string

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

    @Column({ type: 'simple-array' })
    tags: string[]

    @Column({ default: 1 })
    version: number

    @Column()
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