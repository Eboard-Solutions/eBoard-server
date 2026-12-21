import { DocumentAccessLevel } from '../../../common/enums/document-access-level.enum';
import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {DocumentVersion} from './document-version.entity'

@Entity('documents')
export class DocumentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ select: false })
  organisationId: string;

  @Column()
  title: string;


  //this will store the name of the current active blob in Azure
  @Column()
  activeBlobName: string;

  @Column()
  fileName: string;

  @Column()
  fileType: string;

  @Column({
    type: 'bigint',
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseInt(value, 10),
    },
  })
  fileSize: number;

  @Column({ nullable: true })
  folderId?: string;

  @Column({ nullable: true })
  meetingId?: string;

  @Column({ nullable: true, default: 'INTERNAL' })
  confidentiality: string;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @Column({ default: 1, select: false })
  version: number;

  @Column({ select: false })
  uploadedBy: string;

  @Column({ nullable: true })
  uploadedByName?: string;



  //A direct link to the full version history
  @OneToMany(() => DocumentVersion, (version) => version.document, { cascade: true })
  history: DocumentVersion[];


  @Column({
    type: 'bigint',
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseInt(value, 10),
    },
  })
  uploadedAt: number;

  @CreateDateColumn({ select: false })
  createdAt: Date;

  @UpdateDateColumn()
  updateAt: Date;

  @BeforeInsert()
  setUploadedAt() {
    if (!this.uploadedAt) {
      this.uploadedAt = Date.now();
    }
  }

  @Column({
    type: 'enum',
    enum: DocumentAccessLevel,
    default: DocumentAccessLevel.VIEWER,
  })
  accessLevel: DocumentAccessLevel;
}
