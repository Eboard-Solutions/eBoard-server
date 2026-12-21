import { OverviewService } from './overview.service';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { eROLE } from '../../common/enums/role.enums';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { PollStatus } from '../../common/enums/poll-status.enum';
import { UserStatus } from '../../common/enums/status.enum';
import { eMEETING_STATUS, eATTENDANCE_STATUS } from '../../common/enums/meeting.enum';

const ORG_ID = 'org-1';
const USER_ID = 'user-1';

function mockUser(overrides: Partial<RequestWithUser> = {}): RequestWithUser {
  return { userId: USER_ID, email: 'a@b.com', organisationId: ORG_ID, role: eROLE.ORG_ADMIN, ...overrides };
}

function makeQB(result: any) {
  return {
    addSelect: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    getCount: jest.fn().mockResolvedValue(typeof result === 'number' ? result : 0),
    getMany: jest.fn().mockResolvedValue(Array.isArray(result) ? result : []),
    getManyAndCount: jest.fn().mockResolvedValue(Array.isArray(result) ? [result, result.length] : [[], 0]),
    getOne: jest.fn().mockResolvedValue(null),
  };
}

describe('OverviewService', () => {
  let service: OverviewService;
  let meetingRepoMock: any;
  let attendeeRepoMock: any;
  let taskRepoMock: any;
  let pollRepoMock: any;
  let documentRepoMock: any;
  let announcementRepoMock: any;
  let userRepoMock: any;

  beforeEach(() => {
    meetingRepoMock = { createQueryBuilder: jest.fn(), find: jest.fn(), count: jest.fn() };
    attendeeRepoMock = { createQueryBuilder: jest.fn() };
    taskRepoMock = { createQueryBuilder: jest.fn(), find: jest.fn() };
    pollRepoMock = { createQueryBuilder: jest.fn(), find: jest.fn() };
    documentRepoMock = { createQueryBuilder: jest.fn() };
    announcementRepoMock = { createQueryBuilder: jest.fn() };
    userRepoMock = { count: jest.fn() };

    service = new OverviewService(
      meetingRepoMock,
      attendeeRepoMock,
      taskRepoMock,
      pollRepoMock,
      documentRepoMock,
      announcementRepoMock,
      userRepoMock,
    );
  });

  // ── Item 1: getCounts returns a consistent structure ─────────────

  describe('getCounts()', () => {
    beforeEach(() => {
      meetingRepoMock.createQueryBuilder.mockReturnValue(makeQB(5));
      taskRepoMock.createQueryBuilder.mockReturnValue(makeQB(3));
      pollRepoMock.createQueryBuilder.mockReturnValue(makeQB(2));
      documentRepoMock.createQueryBuilder.mockReturnValue(makeQB(10));
      announcementRepoMock.createQueryBuilder.mockReturnValue(makeQB(4));
      userRepoMock.count.mockResolvedValue(8);
    });

    it('returns all count categories in a single response', async () => {
      const result = await service.getCounts(mockUser());
      const data = result.data!;

      expect(data).toHaveProperty('meetings');
      expect(data).toHaveProperty('tasks');
      expect(data).toHaveProperty('polls');
      expect(data).toHaveProperty('documents');
      expect(data).toHaveProperty('announcements');
      expect(data).toHaveProperty('members');
    });

    it('meetings section has upcoming and total', async () => {
      const result = await service.getCounts(mockUser());
      const { meetings } = result.data!;

      expect(meetings).toHaveProperty('upcoming');
      expect(meetings).toHaveProperty('total');
      expect(typeof meetings.upcoming).toBe('number');
      expect(typeof meetings.total).toBe('number');
    });

    it('tasks section has myOpen, totalOpen, and overdue', async () => {
      const result = await service.getCounts(mockUser());
      const { tasks } = result.data!;

      expect(tasks).toHaveProperty('myOpen');
      expect(tasks).toHaveProperty('totalOpen');
      expect(tasks).toHaveProperty('overdue');
    });

    it('polls section has active, myUnvoted, and total', async () => {
      const result = await service.getCounts(mockUser());
      const { polls } = result.data!;

      expect(polls).toHaveProperty('active');
      expect(polls).toHaveProperty('myUnvoted');
      expect(polls).toHaveProperty('total');
    });

    it('members section has total, voting, and pendingInvitations', async () => {
      const result = await service.getCounts(mockUser());
      const { members } = result.data!;

      expect(members).toHaveProperty('total');
      expect(members).toHaveProperty('voting');
      expect(members).toHaveProperty('pendingInvitations');
    });

    it('returns zeroes when organisationId is missing', async () => {
      const result = await service.getCounts(mockUser({ organisationId: '' as any }));
      const data = result.data!;

      expect(data.meetings.upcoming).toBe(0);
      expect(data.meetings.total).toBe(0);
      expect(data.tasks.myOpen).toBe(0);
      expect(data.polls.active).toBe(0);
      expect(data.members.total).toBe(0);
    });
  });

  // ── Item 2: Attendance trend calculation ─────────────────────────

  describe('getDashboardStats() — attendance trend', () => {
    it('returns 6-month attendance trend with percentage values', async () => {
      const now = new Date();
      const scheduledDate = new Date(now.getFullYear(), now.getMonth(), 15);

      const meetings = [{
        meetingId: 'm1',
        scheduledDate,
        attendees: [
          { attendanceStatus: eATTENDANCE_STATUS.ATTENDED },
          { attendanceStatus: eATTENDANCE_STATUS.INVITED },
          { attendanceStatus: eATTENDANCE_STATUS.CHECKED_IN },
          { attendanceStatus: eATTENDANCE_STATUS.DECLINED },
        ],
      }];

      meetingRepoMock.createQueryBuilder.mockReturnValue(makeQB(meetings));
      taskRepoMock.find.mockResolvedValue([]);
      pollRepoMock.find.mockResolvedValue([]);
      documentRepoMock.createQueryBuilder.mockReturnValue(makeQB([]));

      const result = await service.getDashboardStats(mockUser());
      const trend = result.data!.attendanceTrend;

      expect(trend).toHaveLength(6);
      trend.forEach((entry: any) => {
        expect(entry).toHaveProperty('month');
        expect(entry).toHaveProperty('value');
        expect(typeof entry.value).toBe('number');
        expect(entry.value).toBeGreaterThanOrEqual(0);
        expect(entry.value).toBeLessThanOrEqual(100);
      });

      const currentMonthEntry = trend[trend.length - 1];
      expect(currentMonthEntry.value).toBe(50);
    });

    it('reports 0% for months with no meetings', async () => {
      meetingRepoMock.createQueryBuilder.mockReturnValue(makeQB([]));
      taskRepoMock.find.mockResolvedValue([]);
      pollRepoMock.find.mockResolvedValue([]);
      documentRepoMock.createQueryBuilder.mockReturnValue(makeQB([]));

      const result = await service.getDashboardStats(mockUser());
      const trend = result.data!.attendanceTrend;

      expect(trend).toHaveLength(6);
      trend.forEach((entry: any) => {
        expect(entry.value).toBe(0);
      });
    });
  });
});
