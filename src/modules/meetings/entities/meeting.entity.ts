export class MeetingEntity {
  meetingId: string;
  title: string;
  description?: string;
  date: Date;
  participants: string[];
  format: 'online' | 'in-person';
}
