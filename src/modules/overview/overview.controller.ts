import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { OverviewService } from './overview.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CacheInterceptor } from '@nestjs/cache-manager';

@ApiTags('Overview')
@UseInterceptors(CacheInterceptor)
@Controller('overview')
export class OverviewController {
  constructor(private readonly overviewService: OverviewService) {}

  @Get('finance')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get financial overview and budget data' })
  getFinance(@GetUser() user: RequestWithUser) {
    return this.overviewService.getFinanceData(user);
  }

  @Get('analytics')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get dashboard statistics and trends' })
  getAnalytics(@GetUser() user: RequestWithUser) {
    return this.overviewService.getDashboardStats(user);
  }
}
