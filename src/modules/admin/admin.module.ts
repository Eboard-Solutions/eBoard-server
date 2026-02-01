import { Module } from '@nestjs/common';
import { OrganisationsModule } from '../organisations/organisations.module';

import { AdminController } from './admin.controller';

@Module({
  imports: [OrganisationsModule],
  controllers: [AdminController],
  providers: [],
})
export class AdminModule {}
