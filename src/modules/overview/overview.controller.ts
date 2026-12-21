import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { OverviewService } from './overview.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { CustomRolesService } from '../custom-roles/custom-roles.service';
import { eROLE } from '../../common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Overview')
@ApiBearerAuth('access-token')
@UseInterceptors(CacheInterceptor)
@Controller('overview')
export class OverviewController {
  constructor(private readonly overviewService: OverviewService) {}

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Get('finance')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get financial overview and budget data' })
  getFinance(@GetUser() user: RequestWithUser) {
    return this.overviewService.getFinanceData(user);
  }

  // Board members rely on the same analytics payload (attendance trend,
  // upcoming meetings, active polls) on their dashboard, so they need read
  // access too gating to admins-only made the trend chart silently 403.
  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.BOARD_MEMBER)
  @Get('analytics')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get dashboard statistics and trends' })
  getAnalytics(@GetUser() user: RequestWithUser) {
    return this.overviewService.getDashboardStats(user);
  }

  @Roles(eROLE.SUPER_ADMIN, eROLE.SECRETARY, eROLE.ORG_ADMIN, eROLE.BOARD_MEMBER)
  @Get('counts')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Single source of truth for entity counts — sidebar badges, stat cards, page headers',
  })
  getCounts(@GetUser() user: RequestWithUser) {
    return this.overviewService.getCounts(user);
  }
}
