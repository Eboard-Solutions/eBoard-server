// import { Injectable, Logger } from '@nestjs/common';
// // import { CreateAuditDto } from './dto/create-audit.dto';
// import { InjectRepository } from '@nestjs/typeorm';
// import { FindOptionsWhere, Repository } from 'typeorm';
// import { RecordAuditParams } from 'src/common/interfaces/recordAudit.interface';
// import { Audit } from './entities/audit.entity';

// @Injectable()
// export class AuditService {
//   private readonly logger = new Logger(AuditService.name);

//   constructor(@InjectRepository(Audit) private auditRepo: Repository<Audit>) {}

//   async recordEvent(params: RecordAuditParams): Promise<void> {
//     try {
//       const record = this.auditRepo.create({
//         eventType: params.eventType,
//         performedby: params.performedBy || null,
//         performerEmail: params.performerEmail || null,
//         performerRole: params.performerRole || null,
//         affectedUser: params.affectedUser || null,
//         affectedEmail: params.affectedEmail || null,
//         relatedOrg: params.relatedOrg || null,
//         details: params.details || null,
//         extraData: params.extraData || null,
//         sourceIp: params.sourceIp || null,
//         clientInfo: params.clientInfo || null,
//         wasSuccessful: params.wasSuccessful,
//         failuireReason: params.failureReason || null,
//         occuredAt: params.occuredAt,
//       });

//       await this.auditRepo.save(record);

//       this.logger.log(
//         `Audit: ${params.eventType} by ${params.performerEmail || 'system'}`,
//       );
//     } catch (error) {
//       this.logger.error(
//         `Audit record failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
//       );
//     }
//   }

//   async getByUser(userId: string, limit = 100) {
//     return this.auditRepo.find({
//       where: { performedby: userId },
//       order: { occuredAt: 'DESC' },
//       take: limit,
//     });
//   }

//   async getByOrganisation(organisationId: string, limit = 100) {
//     return this.auditRepo.find({
//       where: { relatedOrg: organisationId },
//       order: { occuredAt: 'DESC' },
//       take: limit,
//     });
//   }

//   async getFailedEvents(eventType?: string, limit = 50) {
//     const where: FindOptionsWhere<Audit> = { wasSuccessful: false };
//     if (eventType) {
//       where.eventType = eventType;
//     }

//     return this.auditRepo.find({
//       where,
//       order: { occuredAt: 'DESC' },
//       take: limit,
//     });
//   }

//   async getByEventType(eventType: string, limit = 100) {
//     return this.auditRepo.find({
//       where: { eventType },
//       order: { occuredAt: 'DESC' },
//       take: limit,
//     });
//   }
// }
