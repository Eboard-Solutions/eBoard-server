export interface DashboardSummary {
  announcements: {
    total: number;
    pinned: number;
    latest: any[];
  };
  meetings: {
    upcomingCount: number;
    pendingMyRsvp: number;
    nextMeeting: any;
  };
  tasks: {
    todo: number;
    inProgress: number;
    overdue: number;
  };
  documents: {
    totalCount: number;
    recentUploads: number;
    storageUsed: number;
  };
  polls: {
    active: number;
    expiredRecent: number;
  };
}