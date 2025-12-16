import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ConfigModule } from '@nestjs/config';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { DatabaseModule } from './config/database/database.module';
import { OrganisationsModule } from './modules/organisations/organisations.module';
import { MeetingsModule } from './modules/meetings/meetings.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    AuthModule,
    UsersModule,
    NotificationsModule,
    DatabaseModule,
    OrganisationsModule,
    MeetingsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
