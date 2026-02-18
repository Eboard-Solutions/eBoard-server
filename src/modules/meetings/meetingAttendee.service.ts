import {
  // BadRequestException,
  // ConflictException,
  // ForbiddenException,
  Injectable,
  // NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Meeting, MeetingAttendees } from './entities';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
// import { AddAttendeeDto } from './dto/add-attendance.dto';
// import {
//   eATTENDANCE_STATUS,
//   eMEETING_STATUS,
// } from 'src/common/enums/meeting.enum';

@Injectable()
export class MeetingAttendeeService {
  constructor(
    @InjectRepository(MeetingAttendees)
    private attendeeRepo: Repository<MeetingAttendees>,
    @InjectRepository(Meeting) private meetingRepo: Repository<Meeting>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}
  //add attendees to meeting (Admin/secretary function)
}
