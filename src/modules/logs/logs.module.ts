import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { LogsService } from './logs.service';
import { LoggerMiddleware } from './logger.middleware';

@Module({
  controllers: [],
  providers: [LogsService],
  exports: [LogsService],
})
export class LogsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
