import {
  Controller,
  Get,
  UseGuards,
} from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get executive dashboard summary' })
  async getSummary(@GetUser() user: RequestWithUser) {
    return this.dashboardService.getSummary(user);
  }
}