// import { Controller, Query, Get, Param, UseGuards } from '@nestjs/common';
// import { AuditService } from './audit.service';
// import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
// import { AtGuard, RolesGuard } from '../auth/guards';
// import { eROLE } from 'src/common/enums/role.enums';
// import { Roles } from '../auth/decorators/roles.decorator';
// // import { CreateAuditDto } from './dto/create-audit.dto';

// @ApiTags('audit')
// @ApiBearerAuth('access-token')
// @UseGuards(AtGuard, RolesGuard)
// @Roles(eROLE.SUPER_ADMIN)
// @Controller('audit')
// export class AuditController {
//   constructor(private readonly auditService: AuditService) {}

//   @Get('user/:userId')
//   @ApiQuery({ name: 'limit', required: false, type: Number })
//   async getUserAuditLogs(
//     @Param('userId') userId: string,
//     @Query('limit') limit?: number,
//   ) {
//     return this.auditService.getByUser(userId, limit);
//   }

//   @Get('organisation/:organisationId')
//   @ApiQuery({ name: 'limit', required: false, type: Number })
//   async getOrganisationAuditLogs(
//     @Param('organisationId') organisationId: string,
//     @Query('limit') limit?: number,
//   ) {
//     return this.auditService.getByOrganisation(organisationId, limit);
//   }

//   @Get('event-type/:type')
//   @ApiQuery({ name: 'limit', required: false, type: Number })
//   async getByEventType(
//     @Param('type') eventType: string,
//     @Query('limit') limit?: number,
//   ) {
//     return this.auditService.getByEventType(eventType, limit);
//   }

//   @Get('failures')
//   @ApiQuery({ name: 'eventType', required: false, type: String })
//   @ApiQuery({
//     name: 'limit',
//     required: false,
//     type: Number,
//   })
//   async getFailedEvents(
//     @Query('eventType') eventType?: string,
//     @Query('limit') limit?: number,
//   ) {
//     return this.auditService.getFailedEvents(eventType, limit);
//   }
// }
