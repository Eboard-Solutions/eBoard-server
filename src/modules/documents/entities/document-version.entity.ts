import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { DocumentEntity } from "./document.entity";

@Entity('document-versions')
export class DocumentVersion {
    @PrimaryGeneratedColumn('uuid')
    dversionId: string;

    @Index()
    @Column()
    documentId: string;

    @ManyToOne(() => DocumentEntity, (doc) => doc.history, { onDelete: 'CASCADE' })
    document: DocumentEntity;

    //The specific blob this version points to
    @Column()
    blobName: string;

    @Column()
    fileName: string;

    @Column({
        type: 'bigint'
    })
    fileSize: number;

    @Column()
    fileType: string;

    //The SHA-256 hash for integrity verification
    @Column()
    contentHash: string;

    @Column()
    version: number;

    @Column()
    updatedBy: string;

    @CreateDateColumn()
    createdAt: Date;
}