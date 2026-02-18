// src/common/utils/keep-alive.controller.ts
import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from './modules/auth/decorators/public.decorator';
import { KeepAliveService } from './common/utils/keep-alive.service';
import { ConfigService } from '@nestjs/config';

@ApiTags('health')
@Controller('health-check')
export class AppController {
  constructor(
    private readonly keepAliveService: KeepAliveService,
    private configService: ConfigService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Health check endpoint' })
  Check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment:
        this.configService.getOrThrow<string>('NODE_ENV') || 'development',
      message: 'Server is running',
      memory: process.memoryUsage(),
    };
  }

  @Public()
  @Get('ping')
  @ApiOperation({ summary: 'Ping endpoint for keep-alive' })
  ping() {
    return {
      message: 'pong',
      timestamp: new Date().toISOString(),
      serverTime: new Date().toISOString(),
    };
  }
}
