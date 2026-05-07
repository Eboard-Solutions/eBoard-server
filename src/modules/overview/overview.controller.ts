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

  @Roles(eROLE.SECRETARY, eROLE.ORG_ADMIN)
  @Get('analytics')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get dashboard statistics and trends' })
  getAnalytics(@GetUser() user: RequestWithUser) {
    return this.overviewService.getDashboardStats(user);
  }
}
