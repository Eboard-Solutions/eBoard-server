import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './modules/auth/decorators/public.decorator';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get('/')
  healthCheck(){
    return {
      status: 'ok',
      message: 'eBoard API is running',
      timeStamp: new Date().toISOString(),
    };
  }

  // @Public()
  // @Get()
  // getHello(): string {
  //   return this.appService.getHello();
  // }

  @Public()
  @Get('ping')
  ping(): string {
    return 'pong';
  }
}
