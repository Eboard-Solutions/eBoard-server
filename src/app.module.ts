import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { DatabaseModule } from './config/database/database.module';
import { OrganisationsModule } from './modules/organisations/organisations.module';
import { MeetingsModule } from './modules/meetings/meetings.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AtGuard, RolesGuard } from './modules/auth/guards';
import { CustomRolesModule } from './modules/custom-roles/custom-roles.module';
import { AdminController } from './modules/admin/admin.controller';
import { AdminModule } from './modules/admin/admin.module';
import { AppController } from './app.controller';

import { DocumentModule } from './modules/documents/document.module';
import { TaskModule } from './modules/tasks/task.module';
import { AnnouncementModule } from './modules/announcements/announcement.module';
import { PollModule } from './modules/polls/poll.module';
import { SettingModule } from './modules/settings/setting.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';

// import { KeepAliveModule } from './common/utils/keep-alive.module';
import { DatabaseService } from './config/database/database.service';
import { MinutesModule } from './modules/minutes/minutes.module';
import { AgendaModule } from './modules/agenda/agenda.module';
import { EmailModule } from './modules/email/email.module';
import { OverviewModule } from './modules/overview/overiew.module';
import { LogsModule } from './modules/logs/logs.module';
import { AppService } from './app.service';
import { HealthModule } from './modules/health/health.module';
import { CacheModule } from '@nestjs/cache-manager'
import { CalenderModule } from './modules/calender/calender.module';
import { ResolutonsModule } from './modules/resolutons/resolutons.module';
import  KeyvRedis  from '@keyv/redis'

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'long',
        ttl: 180000,
        limit: 100,
      },
      {
        name: 'medium',
        ttl: 100000,
        limit: 20,
      },
      {
        name: 'short',
        ttl: 60000,
        limit: 3,
      },
      {
        name: 'auth',
        ttl: 60000,
        limit: 5,
      },
    ]),
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    DatabaseModule,
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      useFactory: async(configService: ConfigService) => ({
        ttl: 60 * 1000,
        stores: [
          new KeyvRedis(configService.getOrThrow("REDIS_URL")),
        ],
      }),
      inject: [ConfigService]
    }),
    AuthModule,
    UsersModule,
    NotificationsModule,
    DocumentModule,
    TaskModule,
    AnnouncementModule,
    PollModule,
    DashboardModule,
    OverviewModule,
    SettingModule,
    OrganisationsModule,
    MeetingsModule,
    CustomRolesModule,
    AdminModule,
    // KeepAliveModule,
    MinutesModule,
    AgendaModule,
    EmailModule,
    LogsModule,
    HealthModule,
    CalenderModule,
    ResolutonsModule,
    // AuditModule,
  ],
  controllers: [AdminController, AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: AtGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    DatabaseService,
    AppService,
  ],
})
export class AppModule {}