import { Expose, Type } from 'class-transformer';
import { eAGENDA_STATUS } from 'src/common/enums/meeting.enum';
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
    title: string | null;
    @Expose()
    profilePicture: string | null;
    @Expose()
    status: string;
}

export class MeetingResponseDto {
  @Expose()
  meetingId: string;

  @Expose()
  title: string;

  @Expose()
  description: string;

  @Expose()
  meetingFormat: string;

  @Expose()
  location: string;

  @Expose()
  scheduledDate: Date;

  @Expose()
  startTime: string;

  @Expose()
  endTime: string;

  @Expose()
  meetingStatus: string;
}

export class AgendaItemResponseDto {
  @Expose()
  itemId: string;

  @Expose()
  orderIndex: number;

  @Expose()
  type: string;

  @Expose()
  title: string;

  @Expose()
  description: string | null;

  @Expose()
  duration: number;

  @Expose()
  presenterName: string;

  @Expose()
  @Type(() => UserResponseDto)
  presenter: UserResponseDto;

  @Expose()
  attachments: any | null;

  @Expose()
  notes: string | null;

  @Expose()
  startedAt: Date | null;

  @Expose()
  completedAt: Date | null;
}

export class AgendaResponseDto {
  @Expose()
  agendaId: string;

  @Expose()
  meetingId: string;

  @Expose()
  title: string;

  @Expose()
  description: string;

  @Expose()
  agendaStatus: eAGENDA_STATUS;

  @Expose()
  @Type(() => MeetingResponseDto)
  meeting: MeetingResponseDto;

  @Expose()
  @Type(() => UserResponseDto)
  creator: UserResponseDto;

  @Expose()
  publishedAt: Date | null;

  @Expose()
  @Type(() => AgendaItemResponseDto)
  items: AgendaItemResponseDto[];

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}

export class AgendaListResponseDto {
  @Expose()
  agendaId: string;

  @Expose()
  meetingId: string;

  @Expose()
  title: string;

  @Expose()
  agendaStatus: eAGENDA_STATUS;

  @Expose()
  @Type(() => UserResponseDto)
  creator: UserResponseDto;

  @Expose()
  publishedAt: Date | null;

  @Expose()
  createdAt: Date;
}