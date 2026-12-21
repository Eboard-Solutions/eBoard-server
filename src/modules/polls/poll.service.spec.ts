import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PollService } from './poll.service';
import { PollEntity } from './entities/poll.entity';
import { PollStatus } from '../../common/enums/poll-status.enum';
import { eROLE } from '../../common/enums/role.enums';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';

const ORG_ID = 'org-1';
const USER_ID = 'user-1';
const OTHER_ID = 'user-2';

function mockUser(overrides: Partial<RequestWithUser> = {}): RequestWithUser {
  return { userId: USER_ID, email: 'a@b.com', organisationId: ORG_ID, role: eROLE.ORG_ADMIN, ...overrides };
}

function makePoll(overrides: Partial<PollEntity> = {}): PollEntity {
  return {
    id: 'poll-1',
    organisationId: ORG_ID,
    meetingId: null as any,
    question: 'Test poll?',
    description: 'desc',
    options: [
      { id: 'opt-1', text: 'Yes', votes: 0, voterIds: [] },
      { id: 'opt-2', text: 'No', votes: 0, voterIds: [] },
    ],
    anonymous: false,
    multipleChoice: false,
    requireQuorum: false,
    quorumPercentage: null as any,
    status: PollStatus.ACTIVE,
    expiresAt: Date.now() + 86_400_000,
    createdBy: USER_ID,
    closedAt: null as any,
    closedBy: null as any,
    createdAt: Date.now(),
    version: 1,
    setCreatedAt: jest.fn(),
    ...overrides,
  } as unknown as PollEntity;
}

describe('PollService', () => {
  let service: PollService;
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

    service = new PollService(repoMock as any, notifMock as any, cacheMock as any);
  });

  // ── Item 7: CLOSED poll guards ───────────────────────────────────

  describe('update() — closed poll immutability', () => {
    function setupQueryBuilder(existing: PollEntity) {
      const qb = {
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ ...existing }),
      };
      repoMock.createQueryBuilder.mockReturnValue(qb);
    }

    it('rejects modification of a CLOSED poll', async () => {
      const poll = makePoll({ status: PollStatus.CLOSED });
      setupQueryBuilder(poll);

      await expect(
        service.update(mockUser(), 'poll-1', { question: 'Changed?' } as any),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.update(mockUser(), 'poll-1', { question: 'Changed?' } as any),
      ).rejects.toThrow('Cannot modify a closed poll');
    });

    it('rejects option modification on an ACTIVE poll', async () => {
      const poll = makePoll({ status: PollStatus.ACTIVE });
      setupQueryBuilder(poll);

      await expect(
        service.update(mockUser(), 'poll-1', {
          options: [{ id: 'opt-1', text: 'Changed', votes: 0, voterIds: [] }],
        } as any),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.update(mockUser(), 'poll-1', {
          options: [{ id: 'opt-1', text: 'Changed', votes: 0, voterIds: [] }],
        } as any),
      ).rejects.toThrow('Cannot modify options on an active poll');
    });

    it('allows updates to DRAFT polls', async () => {
      const poll = makePoll({ status: PollStatus.DRAFT });
      setupQueryBuilder(poll);
      repoMock.save.mockImplementation(async (e: any) => ({ ...e }));

      const result = await service.update(mockUser(), 'poll-1', { question: 'New question?' } as any);

      expect(result.data!.question).toBe('New question?');
    });

    it('sets closedAt and closedBy when transitioning to CLOSED', async () => {
      const poll = makePoll({ status: PollStatus.ACTIVE });
      setupQueryBuilder(poll);
      repoMock.save.mockImplementation(async (e: any) => ({ ...e }));

      const result = await service.update(mockUser(), 'poll-1', { status: PollStatus.CLOSED } as any);

      expect(result.data!.closedAt).toBeGreaterThan(0);
      expect(result.data!.closedBy).toBe(USER_ID);
    });
  });

  // ── Item 7: CLOSED poll delete guard ─────────────────────────────

  describe('remove() — closed poll protection', () => {
    it('rejects deletion of a CLOSED poll', async () => {
      const poll = makePoll({ status: PollStatus.CLOSED });
      repoMock.findOne.mockResolvedValue(poll);

      await expect(service.remove(mockUser(), 'poll-1')).rejects.toThrow(BadRequestException);
      await expect(service.remove(mockUser(), 'poll-1')).rejects.toThrow(
        'Cannot delete a closed poll',
      );
    });

    it('allows deletion of DRAFT polls', async () => {
      const poll = makePoll({ status: PollStatus.DRAFT });
      repoMock.findOne.mockResolvedValue(poll);
      repoMock.remove.mockResolvedValue(poll);

      const result = await service.remove(mockUser(), 'poll-1');
      expect(result.statusCode).toBe(200);
    });
  });

  // ── Item 7: Voting guards ───────────────────────────────────────

  describe('castVote()', () => {
    function setupCastVoteQB(poll: PollEntity) {
      const qb = {
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ ...poll, options: poll.options.map(o => ({ ...o, voterIds: [...(o.voterIds || [])] })) }),
      };
      repoMock.createQueryBuilder.mockReturnValue(qb);
      repoMock.save.mockImplementation(async (e: any) => ({ ...e }));
    }

    it('rejects voting on a CLOSED poll', async () => {
      const poll = makePoll({ status: PollStatus.CLOSED });
      setupCastVoteQB(poll);

      await expect(
        service.castVote(mockUser(), { pollId: 'poll-1', optionId: 'opt-1' }),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.castVote(mockUser(), { pollId: 'poll-1', optionId: 'opt-1' }),
      ).rejects.toThrow('Voting is only allowed on active polls');
    });

    it('rejects voting on a DRAFT poll', async () => {
      const poll = makePoll({ status: PollStatus.DRAFT });
      setupCastVoteQB(poll);

      await expect(
        service.castVote(mockUser(), { pollId: 'poll-1', optionId: 'opt-1' }),
      ).rejects.toThrow('Voting is only allowed on active polls');
    });

    it('rejects voting on an expired poll', async () => {
      const poll = makePoll({ expiresAt: Date.now() - 86_400_000 });
      setupCastVoteQB(poll);

      await expect(
        service.castVote(mockUser(), { pollId: 'poll-1', optionId: 'opt-1' }),
      ).rejects.toThrow('This poll has expired');
    });

    it('records a vote on an active poll', async () => {
      const poll = makePoll();
      setupCastVoteQB(poll);

      const result = await service.castVote(mockUser(), { pollId: 'poll-1', optionId: 'opt-1' });

      const opt = result.data!.options.find((o: any) => o.id === 'opt-1')!;
      expect(opt.voterIds).toContain(USER_ID);
      expect(opt.votes).toBe(1);
    });

    it('single-choice: clears previous vote when switching options', async () => {
      const poll = makePoll();
      poll.options[0].voterIds = [USER_ID];
      poll.options[0].votes = 1;
      setupCastVoteQB(poll);

      const result = await service.castVote(mockUser(), { pollId: 'poll-1', optionId: 'opt-2' });

      const opt1 = result.data!.options.find((o: any) => o.id === 'opt-1')!;
      const opt2 = result.data!.options.find((o: any) => o.id === 'opt-2')!;
      expect(opt1.voterIds).not.toContain(USER_ID);
      expect(opt2.voterIds).toContain(USER_ID);
    });

    it('multiple-choice: rejects duplicate vote for same option', async () => {
      const poll = makePoll({ multipleChoice: true });
      poll.options[0].voterIds = [USER_ID];
      poll.options[0].votes = 1;
      setupCastVoteQB(poll);

      await expect(
        service.castVote(mockUser(), { pollId: 'poll-1', optionId: 'opt-1' }),
      ).rejects.toThrow('User has already voted for this option');
    });
  });

  // ── Item 7: Bulk delete guards ──────────────────────────────────

  describe('removeMany() — closed poll protection', () => {
    it('rejects bulk delete if any poll is CLOSED', async () => {
      const polls = [
        makePoll({ id: 'p1', status: PollStatus.DRAFT }),
        makePoll({ id: 'p2', status: PollStatus.CLOSED }),
      ];
      repoMock.find.mockResolvedValue(polls);

      await expect(
        service.removeMany(mockUser(), ['p1', 'p2']),
      ).rejects.toThrow(BadRequestException);
    });

    it('allows bulk delete when no polls are CLOSED', async () => {
      const polls = [
        makePoll({ id: 'p1', status: PollStatus.DRAFT }),
        makePoll({ id: 'p2', status: PollStatus.ACTIVE }),
      ];
      repoMock.find.mockResolvedValue(polls);
      repoMock.remove.mockResolvedValue(polls);

      const result = await service.removeMany(mockUser(), ['p1', 'p2']);
      expect(result.statusCode).toBe(200);
    });
  });
});
