import { Controller, Get } from '@nestjs/common';
import { CalenderService } from './calender.service';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { eROLE } from '../../common/enums/role.enums';

@ApiBearerAuth('access-token')
@Controller('calendar')
export class CalenderController {
  constructor(private readonly calenderService: CalenderService) { }

  @Roles(eROLE.BOARD_MEMBER, eROLE.ORG_ADMIN, eROLE.SECRETARY)
  @Get('events')
  @ApiOperation({
    summary: 'Get unified calendar events (Meetings, Tasks, Reminders'
  })
  async getEvents(
    @GetUser('organisationId') organisationId: string) {
    return this.calenderService.getOrganisationEvents(organisationId);
  }
}
