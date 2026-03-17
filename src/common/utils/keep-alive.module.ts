// import { HttpModule } from '@nestjs/axios';
// import { Module } from '@nestjs/common';
// import { ConfigModule } from '@nestjs/config';
// import { KeepAliveService } from './keep-alive.service';
// // import { KeepAliveController } from './keep-alive.controller';
// import { DatabaseService } from 'src/config/database/database.service';
// import { ScheduleModule } from '@nestjs/schedule';

// @Module({
//   imports: [HttpModule, ConfigModule, ScheduleModule.forRoot()],
//   providers: [KeepAliveService, DatabaseService],
//   controllers: [], // KeepAliveController is not needed as we have AppController for health checks
//   exports: [KeepAliveService],
// })
// export class KeepAliveModule {}
