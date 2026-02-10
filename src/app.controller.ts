import { Controller, Get, Logger } from '@nestjs/common';
import { Public } from './modules/auth/decorators/public.decorator';

@Controller('app')
export class AppController {
  @Public()
  @Get('ping')
  ping() {
    const logger = new Logger('AppController');
    logger.log('Ping received');
    return 'pong';
  }
}
