import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialBaseline1778141392658 implements MigrationInterface {
    name = 'InitialBaseline1778141392658'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "document-versions" ("dversionId" uuid NOT NULL DEFAULT uuid_generate_v4(), "documentId" uuid NOT NULL, "blobName" character varying NOT NULL, "fileName" character varying NOT NULL, "fileSize" bigint NOT NULL, "fileType" character varying NOT NULL, "contentHash" character varying NOT NULL, "version" integer NOT NULL, "updatedBy" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_bc51c1058c8e9c3794aa9fe5b8c" PRIMARY KEY ("dversionId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_9c118d13061da7bd725410a170" ON "document-versions" ("documentId") `);
        await queryRunner.query(`CREATE TYPE "public"."documents_accesslevel_enum" AS ENUM('VIEWER', 'EDITOR', 'ADMIN', 'OWNER')`);
        await queryRunner.query(`CREATE TABLE "documents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "organisationId" character varying NOT NULL, "title" character varying NOT NULL, "activeBlobName" character varying NOT NULL, "fileName" character varying NOT NULL, "fileUrl" character varying NOT NULL, "fileType" character varying NOT NULL, "fileSize" bigint NOT NULL, "folderId" character varying, "tags" text, "version" integer NOT NULL DEFAULT '1', "uploadedBy" character varying NOT NULL, "uploadedByName" character varying, "uploadedAt" bigint NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updateAt" TIMESTAMP NOT NULL DEFAULT now(), "accessLevel" "public"."documents_accesslevel_enum" NOT NULL DEFAULT 'VIEWER', CONSTRAINT "PK_ac51aa5181ee2036f5ca482857c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "audit_logs" ("logId" uuid NOT NULL DEFAULT uuid_generate_v4(), "eventType" character varying NOT NULL, "performedby" uuid, "performerEmail" character varying, "performerRole" character varying, "affectedUser" uuid, "affectedEmail" character varying, "relatedOrg" uuid, "details" text, "extraData" jsonb, "sourceIp" character varying, "clientInfo" character varying, "wasSuccessful" boolean NOT NULL DEFAULT true, "failureReason" text, "occuredAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5fcea42fc87104960b80f524901" PRIMARY KEY ("logId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_dded90d01882da143ef72396cd" ON "audit_logs" ("eventType") `);
        await queryRunner.query(`CREATE INDEX "IDX_5be03d8b16ac04ca75f3d7c9af" ON "audit_logs" ("performedby") `);
        await queryRunner.query(`CREATE INDEX "IDX_7ef650c2ae98c725a2d831ae60" ON "audit_logs" ("affectedUser") `);
        await queryRunner.query(`CREATE INDEX "IDX_6ba069888568a552185917bbd5" ON "audit_logs" ("relatedOrg") `);
        await queryRunner.query(`CREATE INDEX "IDX_b61014cd2c668ca7335157e7d2" ON "audit_logs" ("occuredAt") `);
        await queryRunner.query(`ALTER TABLE "meeting_recordings" DROP COLUMN "fileUrl"`);
        await queryRunner.query(`ALTER TABLE "organization_setting_entity" ADD "logoBlobName" character varying`);
        await queryRunner.query(`ALTER TABLE "meeting_recordings" ADD "blobName" character varying`);
        await queryRunner.query(`ALTER TABLE "meeting_recordings" ADD "contentHash" character varying`);
        await queryRunner.query(`ALTER TABLE "document-versions" ADD CONSTRAINT "FK_9c118d13061da7bd725410a1706" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "document-versions" DROP CONSTRAINT "FK_9c118d13061da7bd725410a1706"`);
        await queryRunner.query(`ALTER TABLE "meeting_recordings" DROP COLUMN "contentHash"`);
        await queryRunner.query(`ALTER TABLE "meeting_recordings" DROP COLUMN "blobName"`);
        await queryRunner.query(`ALTER TABLE "organization_setting_entity" DROP COLUMN "logoBlobName"`);
        await queryRunner.query(`ALTER TABLE "meeting_recordings" ADD "fileUrl" character varying`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b61014cd2c668ca7335157e7d2"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6ba069888568a552185917bbd5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7ef650c2ae98c725a2d831ae60"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5be03d8b16ac04ca75f3d7c9af"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dded90d01882da143ef72396cd"`);
        await queryRunner.query(`DROP TABLE "audit_logs"`);
        await queryRunner.query(`DROP TABLE "documents"`);
        await queryRunner.query(`DROP TYPE "public"."documents_accesslevel_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9c118d13061da7bd725410a170"`);
        await queryRunner.query(`DROP TABLE "document-versions"`);
    }

}
