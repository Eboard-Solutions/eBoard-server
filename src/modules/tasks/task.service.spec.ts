import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { TaskService } from './task.service';
import { TaskEntity } from './entities/task.entity';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { TaskPriority } from '../../common/enums/task-priority.enum';
import { eROLE } from '../../common/enums/role.enums';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';

const ORG_ID = 'org-1';
const USER_ID = 'user-1';
const OTHER_ID = 'user-2';

function mockUser(overrides: Partial<RequestWithUser> = {}): RequestWithUser {
  return { userId: USER_ID, email: 'a@b.com', organisationId: ORG_ID, role: eROLE.ORG_ADMIN, ...overrides };
}

function makeTask(overrides: Partial<TaskEntity> = {}): TaskEntity {
  return {
    id: 'task-1',
    organisationId: ORG_ID,
    title: 'Test task',
    description: 'desc',
    status: TaskStatus.TODO,
    priority: TaskPriority.MEDIUM,
    assigneeId: USER_ID,
    dueDate: Date.now() + 86_400_000,
    meetingId: null as any,
    category: null as any,
    notes: null as any,
    reminderAt: null as any,
    createdBy: USER_ID,
    createdAt: Date.now(),
    completedAt: null as any,
    completedBy: null as any,
    version: 1,
    setCreatedAt: jest.fn(),
    ...overrides,
  } as unknown as TaskEntity;
}

describe('TaskService', () => {
  let service: TaskService;
  let repoMock: Record<string, jest.Mock>;
  let notifMock: Record<string, jest.Mock>;
  let cacheMock: Record<string, jest.Mock>;

  beforeEach(() => {
    repoMock = {
      createQueryBuilder: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn(),
      remove: jest.fn(),
    };
    notifMock = { create: jest.fn().mockResolvedValue(undefined) };
    cacheMock = { invalidate: jest.fn().mockResolvedValue(undefined) };

    service = new TaskService(repoMock as any, notifMock as any, cacheMock as any);
  });

  // ── Item 3: completedBy auto-set on COMPLETED transition ─────────

  describe('update() — completedBy/completedAt auto-set', () => {
    function setupQueryBuilder(existing: TaskEntity) {
      const qb = {
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ ...existing }),
      };
      repoMock.createQueryBuilder.mockReturnValue(qb);
      repoMock.save.mockImplementation(async (e: any) => ({ ...e }));
    }

    it('sets completedAt and completedBy when status changes to COMPLETED', async () => {
      const task = makeTask({ status: TaskStatus.IN_PROGRESS });
      setupQueryBuilder(task);

      const result = await service.update(mockUser(), 'task-1', { status: TaskStatus.COMPLETED } as any);

      expect(result.data!.completedAt).toBeDefined();
      expect(result.data!.completedAt).toBeGreaterThan(0);
      expect(result.data!.completedBy).toBe(USER_ID);
    });

    it('clears completedAt and completedBy when status changes away from COMPLETED', async () => {
      const task = makeTask({
        status: TaskStatus.COMPLETED,
        completedAt: Date.now() - 1000,
        completedBy: USER_ID,
      });
      setupQueryBuilder(task);

      const result = await service.update(mockUser(), 'task-1', { status: TaskStatus.IN_PROGRESS } as any);

      expect(result.data!.completedAt).toBeNull();
      expect(result.data!.completedBy).toBeNull();
    });

    it('does not overwrite existing completedBy if already set', async () => {
      const task = makeTask({
        status: TaskStatus.IN_PROGRESS,
        completedBy: OTHER_ID,
      });
      setupQueryBuilder(task);

      const result = await service.update(mockUser(), 'task-1', { status: TaskStatus.COMPLETED } as any);

      expect(result.data!.completedBy).toBe(OTHER_ID);
    });
  });

  // ── Item 3: role-based authorization ─────────────────────────────

  describe('update() — role authorization', () => {
    function setupQueryBuilder(existing: TaskEntity) {
      const qb = {
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ ...existing }),
      };
      repoMock.createQueryBuilder.mockReturnValue(qb);
      repoMock.save.mockImplementation(async (e: any) => ({ ...e }));
    }

    it('allows OrgAdmin to update any task', async () => {
      const task = makeTask({ assigneeId: OTHER_ID, createdBy: OTHER_ID });
      setupQueryBuilder(task);

      const result = await service.update(
        mockUser({ role: eROLE.ORG_ADMIN }),
        'task-1',
        { title: 'Updated' } as any,
      );

      expect(result.data!.title).toBe('Updated');
    });

    it('allows BoardMember to update task they are assigned to', async () => {
      const task = makeTask({ assigneeId: USER_ID, createdBy: OTHER_ID });
      setupQueryBuilder(task);

      const result = await service.update(
        mockUser({ role: eROLE.BOARD_MEMBER }),
        'task-1',
        { title: 'Updated' } as any,
      );

      expect(result.data!.title).toBe('Updated');
    });

    it('allows BoardMember to update task they created', async () => {
      const task = makeTask({ assigneeId: OTHER_ID, createdBy: USER_ID });
      setupQueryBuilder(task);

      const result = await service.update(
        mockUser({ role: eROLE.BOARD_MEMBER }),
        'task-1',
        { title: 'Updated' } as any,
      );

      expect(result.data!.title).toBe('Updated');
    });

    it('rejects BoardMember from updating unrelated task', async () => {
      const task = makeTask({ assigneeId: OTHER_ID, createdBy: OTHER_ID });
      setupQueryBuilder(task);

      await expect(
        service.update(mockUser({ role: eROLE.BOARD_MEMBER }), 'task-1', { title: 'Nope' } as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects BoardMember from reassigning a task', async () => {
      const task = makeTask({ assigneeId: USER_ID, createdBy: USER_ID });
      setupQueryBuilder(task);

      await expect(
        service.update(mockUser({ role: eROLE.BOARD_MEMBER }), 'task-1', { assigneeId: OTHER_ID } as any),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ── 404 on missing task ──────────────────────────────────────────

  describe('update() — not found', () => {
    it('throws NotFoundException when task does not exist', async () => {
      const qb = {
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      repoMock.createQueryBuilder.mockReturnValue(qb);

      await expect(
        service.update(mockUser(), 'nonexistent', { title: 'X' } as any),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
