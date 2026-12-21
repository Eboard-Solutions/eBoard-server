import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPhase1And2Columns1797880296117 implements MigrationInterface {
    name = 'AddPhase1And2Columns1797880296117'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task_entity" ADD "category" character varying`);
        await queryRunner.query(`ALTER TABLE "task_entity" ADD "notes" text`);
        await queryRunner.query(`ALTER TABLE "task_entity" ADD "reminderAt" bigint`);
        await queryRunner.query(`ALTER TABLE "task_entity" ADD "completedBy" uuid`);
        await queryRunner.query(`ALTER TABLE "poll_entity" ADD "closedAt" bigint`);
        await queryRunner.query(`ALTER TABLE "poll_entity" ADD "closedBy" uuid`);
        await queryRunner.query(`ALTER TABLE "users" ADD "boardPosition" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD "hasVotingRights" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "users" ADD "committees" text`);
        await queryRunner.query(`ALTER TABLE "users" ADD "termStart" date`);
        await queryRunner.query(`ALTER TABLE "users" ADD "termEnd" date`);
        await queryRunner.query(`ALTER TABLE "documents" ADD "meetingId" character varying`);
        await queryRunner.query(`ALTER TABLE "documents" ADD "confidentiality" character varying DEFAULT 'INTERNAL'`);
        await queryRunner.query(`ALTER TABLE "announcement_entity" ADD "readBy" jsonb DEFAULT '[]'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "announcement_entity" DROP COLUMN "readBy"`);
        await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN "confidentiality"`);
        await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN "meetingId"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "termEnd"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "termStart"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "committees"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "hasVotingRights"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "boardPosition"`);
        await queryRunner.query(`ALTER TABLE "poll_entity" DROP COLUMN "closedBy"`);
        await queryRunner.query(`ALTER TABLE "poll_entity" DROP COLUMN "closedAt"`);
        await queryRunner.query(`ALTER TABLE "task_entity" DROP COLUMN "completedBy"`);
        await queryRunner.query(`ALTER TABLE "task_entity" DROP COLUMN "reminderAt"`);
        await queryRunner.query(`ALTER TABLE "task_entity" DROP COLUMN "notes"`);
        await queryRunner.query(`ALTER TABLE "task_entity" DROP COLUMN "category"`);
    }

}
