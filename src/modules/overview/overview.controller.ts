import { Controller, Get } from '@nestjs/common';
import { OverviewService } from './overview.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';

@Public()
@ApiTags('Overview')
@Controller('overview')
export class OverviewController {
  constructor(private readonly overviewService: OverviewService) {}

  @Get('finance')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get financial overview and budget data' })
  getFinance() {
    return this.overviewService.getFinanceData();
  }

  @Get('analytics')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get dashboard statistics and trends' })
  getAnalytics() {
    return this.overviewService.getDashboardStats();
  }
}