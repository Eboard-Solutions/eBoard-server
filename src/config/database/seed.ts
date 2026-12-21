/**
 * Standalone seed script for development.
 *
 * Usage:
 *   npx ts-node -r dotenv/config src/config/database/seed.ts
 *
 * Requires a running PostgreSQL instance and a valid .env file.
 * Safe to re-run: truncates seeded tables before inserting.
 */

import { DataSource } from 'typeorm';
import { dataSourceOptions } from '../../ormconfig';
import * as bcrypt from 'bcrypt';
import { v4 as uuid } from 'uuid';

// ── Enums (inlined to avoid NestJS bootstrap) ──────────────────────

enum eROLE {
  SUPER_ADMIN = 'superAdmin',
  ORG_ADMIN = 'OrgAdmin',
  BOARD_MEMBER = 'BoardMember',
  SECRETARY = 'secretary',
}

enum UserStatus {
  ACTIVE = 'active',
  PENDING = 'pending',
  INVITED = 'invited',
}

enum OrgStatus {
  APPROVED = 'approved',
}

enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

enum PollStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  CLOSED = 'CLOSED',
}

enum AudienceType {
  ALL = 'ALL',
  BOARD_ONLY = 'BOARD_ONLY',
}

// ── Helpers ─────────────────────────────────────────────────────────

function daysFromNow(n: number): number {
  return Date.now() + n * 86_400_000;
}

function dateStr(daysOffset: number): string {
  const d = new Date(Date.now() + daysOffset * 86_400_000);
  return d.toISOString().slice(0, 10);
}

// ── Seed data ───────────────────────────────────────────────────────

async function seed() {
  const ds = new DataSource({
    ...dataSourceOptions,
    synchronize: true,
    logging: false,
  });

  await ds.initialize();
  console.log('Connected to database:', ds.options.database);

  const qr = ds.createQueryRunner();
  await qr.connect();

  try {
    // Truncate in dependency order
    const tables = [
      'announcement_entity',
      'poll_entity',
      'task_entity',
      'meeting_attendees',
      'meetings',
      'documents',
      'users',
      'organisation',
    ];

    for (const table of tables) {
      try {
        await qr.query(`TRUNCATE TABLE "${table}" CASCADE`);
      } catch {
        // Table may not exist yet if schema hasn't synced
      }
    }

    // ── Organisation ──────────────────────────────────────────────

    const orgId = uuid();
    await qr.query(
      `INSERT INTO "organisation" ("organisationId", "organisationName", "orgCode", "OrgEmail", "description", "status", "isActive")
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        orgId,
        'Acme University Board',
        'ACME01',
        'board@acme-university.example',
        'Sample university executive board for development and testing.',
        OrgStatus.APPROVED,
        true,
      ],
    );
    console.log('  Organisation created');

    // ── Users ─────────────────────────────────────────────────────

    const passwordHash = await bcrypt.hash('Password1!', 10);

    const adminId = uuid();
    const secretaryId = uuid();
    const member1Id = uuid();
    const member2Id = uuid();
    const member3Id = uuid();

    const users = [
      {
        userId: adminId,
        firstName: 'Alice',
        lastName: 'Chairperson',
        email: 'alice@acme-university.example',
        role: eROLE.ORG_ADMIN,
        status: UserStatus.ACTIVE,
        isOrganisationAdmin: true,
        title: 'Chairperson',
        boardPosition: 'Chair',
        hasVotingRights: true,
        committees: JSON.stringify(['Finance', 'Governance']),
        termStart: dateStr(-180),
        termEnd: dateStr(185),
      },
      {
        userId: secretaryId,
        firstName: 'Bob',
        lastName: 'Secretary',
        email: 'bob@acme-university.example',
        role: eROLE.SECRETARY,
        status: UserStatus.ACTIVE,
        isOrganisationAdmin: false,
        title: 'Board Secretary',
        boardPosition: 'Secretary',
        hasVotingRights: true,
        committees: JSON.stringify(['Governance']),
        termStart: dateStr(-180),
        termEnd: dateStr(185),
      },
      {
        userId: member1Id,
        firstName: 'Carol',
        lastName: 'Treasurer',
        email: 'carol@acme-university.example',
        role: eROLE.BOARD_MEMBER,
        status: UserStatus.ACTIVE,
        isOrganisationAdmin: false,
        title: 'Treasurer',
        boardPosition: 'Treasurer',
        hasVotingRights: true,
        committees: JSON.stringify(['Finance']),
        termStart: dateStr(-90),
        termEnd: dateStr(275),
      },
      {
        userId: member2Id,
        firstName: 'David',
        lastName: 'Member',
        email: 'david@acme-university.example',
        role: eROLE.BOARD_MEMBER,
        status: UserStatus.ACTIVE,
        isOrganisationAdmin: false,
        title: 'Board Member',
        boardPosition: 'Member',
        hasVotingRights: true,
        committees: JSON.stringify([]),
        termStart: dateStr(-90),
        termEnd: dateStr(275),
      },
      {
        userId: member3Id,
        firstName: 'Eve',
        lastName: 'Observer',
        email: 'eve@acme-university.example',
        role: eROLE.BOARD_MEMBER,
        status: UserStatus.INVITED,
        isOrganisationAdmin: false,
        title: 'Observer',
        boardPosition: 'Observer',
        hasVotingRights: false,
        committees: JSON.stringify([]),
        termStart: dateStr(0),
        termEnd: dateStr(365),
      },
    ];

    for (const u of users) {
      await qr.query(
        `INSERT INTO "users"
           ("userId", "firstName", "lastName", "email", "password",
            "role", "status", "isOrganisationAdmin", "organisationId",
            "title", "boardPosition", "hasVotingRights", "committees",
            "termStart", "termEnd")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          u.userId, u.firstName, u.lastName, u.email, passwordHash,
          u.role, u.status, u.isOrganisationAdmin, orgId,
          u.title, u.boardPosition, u.hasVotingRights, u.committees,
          u.termStart, u.termEnd,
        ],
      );
    }
    console.log(`  ${users.length} users created (password: Password1!)`);

    // ── Meetings ──────────────────────────────────────────────────

    const meeting1Id = uuid();
    const meeting2Id = uuid();

    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 86_400_000);
    const lastWeek = new Date(now.getTime() - 7 * 86_400_000);

    await qr.query(
      `INSERT INTO "meetings"
         ("meetingId", "organisationId", "title", "description",
          "meetingFormat", "meetingFrequency", "meetingType",
          "meetingStatus", "meetingPriority",
          "location", "scheduledDate", "startTime", "endTime",
          "quorumRequired")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        meeting1Id, orgId,
        'Q1 Board Meeting',
        'Regular quarterly board meeting to review financials and strategic goals.',
        'hybrid', 'once', 'regular', 'scheduled', 'high',
        'Main Hall, Building A',
        nextWeek.toISOString(), '09:00', '11:00',
        3,
      ],
    );

    await qr.query(
      `INSERT INTO "meetings"
         ("meetingId", "organisationId", "title", "description",
          "meetingFormat", "meetingFrequency", "meetingType",
          "meetingStatus", "meetingPriority",
          "scheduledDate", "startTime", "endTime",
          "quorumRequired")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        meeting2Id, orgId,
        'Emergency Budget Review',
        'Urgent session to discuss mid-year budget adjustments.',
        'online', 'once', 'emergency', 'completed', 'high',
        lastWeek.toISOString(), '14:00', '15:30',
        3,
      ],
    );
    console.log('  2 meetings created');

    // ── Meeting Attendees ─────────────────────────────────────────

    for (const userId of [adminId, secretaryId, member1Id, member2Id]) {
      await qr.query(
        `INSERT INTO "meeting_attendees" ("id", "meetingId", "userId", "status")
         VALUES ($1, $2, $3, $4)`,
        [uuid(), meeting1Id, userId, 'invited'],
      );
    }

    for (const userId of [adminId, secretaryId, member1Id]) {
      await qr.query(
        `INSERT INTO "meeting_attendees" ("id", "meetingId", "userId", "status")
         VALUES ($1, $2, $3, $4)`,
        [uuid(), meeting2Id, userId, 'attended'],
      );
    }
    console.log('  7 meeting attendees created');

    // ── Action Items (Tasks) ──────────────────────────────────────

    const tasks = [
      {
        title: 'Prepare Q1 financial report',
        description: 'Compile income, expenses, and balance sheet for Q1 presentation.',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        assigneeId: member1Id,
        dueDate: daysFromNow(5),
        meetingId: meeting1Id,
        category: 'Finance',
      },
      {
        title: 'Draft strategic plan update',
        description: 'Update the five-year strategic plan with current progress metrics.',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        assigneeId: adminId,
        dueDate: daysFromNow(14),
        meetingId: null,
        category: 'Strategy',
      },
      {
        title: 'Distribute meeting minutes',
        description: 'Send approved minutes from the emergency budget review.',
        status: TaskStatus.COMPLETED,
        priority: TaskPriority.LOW,
        assigneeId: secretaryId,
        dueDate: daysFromNow(-3),
        meetingId: meeting2Id,
        category: 'Administration',
        completedAt: Date.now() - 86_400_000,
        completedBy: secretaryId,
      },
      {
        title: 'Review vendor contracts',
        description: 'Audit existing vendor agreements for renewal or renegotiation.',
        status: TaskStatus.TODO,
        priority: TaskPriority.URGENT,
        assigneeId: member2Id,
        dueDate: daysFromNow(7),
        meetingId: null,
        category: 'Procurement',
      },
    ];

    for (const t of tasks) {
      await qr.query(
        `INSERT INTO "task_entity"
           ("id", "organisationId", "title", "description",
            "status", "priority", "assigneeId", "dueDate",
            "meetingId", "category", "createdBy", "createdAt",
            "completedAt", "completedBy")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          uuid(), orgId, t.title, t.description,
          t.status, t.priority, t.assigneeId, t.dueDate,
          t.meetingId, t.category, adminId, Date.now(),
          (t as any).completedAt ?? null, (t as any).completedBy ?? null,
        ],
      );
    }
    console.log(`  ${tasks.length} action items created`);

    // ── Polls / Votes ─────────────────────────────────────────────

    const polls = [
      {
        question: 'Approve the Q1 budget allocation?',
        description: 'Vote to approve the proposed Q1 budget of $250,000 across departments.',
        status: PollStatus.ACTIVE,
        options: [
          { id: uuid(), text: 'Approve', votes: 2, voterIds: [adminId, member1Id] },
          { id: uuid(), text: 'Reject', votes: 0, voterIds: [] },
          { id: uuid(), text: 'Abstain', votes: 1, voterIds: [member2Id] },
        ],
        expiresAt: daysFromNow(3),
        meetingId: meeting1Id,
        requireQuorum: true,
        quorumPercentage: 60,
      },
      {
        question: 'Should we adopt the new code of conduct?',
        description: 'Review and vote on the revised code of conduct document.',
        status: PollStatus.DRAFT,
        options: [
          { id: uuid(), text: 'Yes', votes: 0, voterIds: [] },
          { id: uuid(), text: 'No', votes: 0, voterIds: [] },
        ],
        expiresAt: daysFromNow(14),
        meetingId: null,
        requireQuorum: false,
        quorumPercentage: null,
      },
      {
        question: 'Select the venue for the annual gala',
        description: 'Choose from three shortlisted venues.',
        status: PollStatus.CLOSED,
        options: [
          { id: uuid(), text: 'Grand Ballroom', votes: 3, voterIds: [adminId, member1Id, member2Id] },
          { id: uuid(), text: 'Rooftop Terrace', votes: 1, voterIds: [secretaryId] },
          { id: uuid(), text: 'Campus Auditorium', votes: 0, voterIds: [] },
        ],
        expiresAt: Date.now() - 86_400_000,
        meetingId: meeting2Id,
        requireQuorum: false,
        quorumPercentage: null,
        closedAt: Date.now() - 86_400_000,
        closedBy: adminId,
      },
    ];

    for (const p of polls) {
      await qr.query(
        `INSERT INTO "poll_entity"
           ("id", "organisationId", "question", "description",
            "status", "options", "expiresAt", "meetingId",
            "requireQuorum", "quorumPercentage",
            "createdBy", "createdAt", "closedAt", "closedBy")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          uuid(), orgId, p.question, p.description,
          p.status, JSON.stringify(p.options), p.expiresAt, p.meetingId,
          p.requireQuorum, p.quorumPercentage,
          adminId, Date.now(),
          (p as any).closedAt ?? null, (p as any).closedBy ?? null,
        ],
      );
    }
    console.log(`  ${polls.length} polls created`);

    // ── Announcements ─────────────────────────────────────────────

    const announcements = [
      {
        title: 'Welcome to the new board portal',
        content:
          'We are pleased to announce the launch of our new e-Board Management Information System. All board members can now access meeting schedules, documents, and voting from a single platform.',
        isPinned: true,
        audience: { type: AudienceType.ALL },
        publishedByName: 'Alice Chairperson',
      },
      {
        title: 'Reminder: Q1 Board Meeting next week',
        content:
          'Please prepare your reports and submit any agenda items by Friday. The meeting will take place in the Main Hall with a virtual option available.',
        isPinned: false,
        audience: { type: AudienceType.BOARD_ONLY },
        publishedByName: 'Bob Secretary',
        publishedBy: secretaryId,
      },
      {
        title: 'Policy update: Travel expense guidelines',
        content:
          'The finance committee has updated the travel expense reimbursement policy. Maximum per-diem rates have been adjusted. Please review the updated document in the Documents section.',
        isPinned: false,
        audience: { type: AudienceType.ALL },
        publishedByName: 'Carol Treasurer',
        publishedBy: member1Id,
        expiresAt: daysFromNow(30),
      },
    ];

    for (const a of announcements) {
      await qr.query(
        `INSERT INTO "announcement_entity"
           ("id", "organisationId", "title", "content",
            "isPinned", "audience", "publishedBy", "publishedByName",
            "publishedAt", "expiresAt", "readBy")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          uuid(), orgId, a.title, a.content,
          a.isPinned, JSON.stringify(a.audience),
          (a as any).publishedBy ?? adminId,
          a.publishedByName,
          Date.now(),
          (a as any).expiresAt ?? null,
          JSON.stringify([]),
        ],
      );
    }
    console.log(`  ${announcements.length} announcements created`);

    console.log('\nSeed completed successfully.');
    console.log('Login credentials: any user email above with password "Password1!"');
  } finally {
    await qr.release();
    await ds.destroy();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
