import { Expose, Type } from 'class-transformer';

export class UserResponseDto {
  @Expose()
  userId: string;

  @Expose()
  firstName: string;

  @Expose()
  lastName: string;

  @Expose()
  email: string;

  @Expose()
  profilePictureUrl: string | null;
}

export class MeetingAttendeeResponseDto {
  @Expose()
  attendeeId: string;

  @Expose()
  @Type(() => UserResponseDto)
  user: UserResponseDto;

  @Expose()
  attendanceStatus: string;

  @Expose()
  rsvpStatus: string;
}

export class MeetingListResponseDto {
  @Expose()
  meetingId: string;

  @Expose()
  title: string;

  @Expose()
  description: string;

  @Expose()
  meetingFormat: string;

  @Expose()
  meetingType: string;

  @Expose()
  meetingStatus: string;

  @Expose()
  meetingPriority: string;

  @Expose()
  location: string;

  @Expose()
  scheduledDate: Date;

  @Expose()
  startTime: string;

  @Expose()
  endTime: string;

  @Expose()
  @Type(() => UserResponseDto)
  creator: UserResponseDto;

  @Expose()
  createdAt: Date;
}

export class MeetingResponseDto extends MeetingListResponseDto {
  @Expose()
  organisationId: string;

  @Expose()
  onlineMeetingLink: string | null;

  @Expose()
  meetingFrequency: string;

  @Expose()
  actualStartTime: Date | null;

  @Expose()
  actualEndTime: Date | null;

  @Expose()
  quorumRequired: number | null;

  @Expose()
  quorumMet: boolean;

  @Expose()
  @Type(() => MeetingAttendeeResponseDto)
  attendees: MeetingAttendeeResponseDto[];

  @Expose()
  updatedAt: Date;
}