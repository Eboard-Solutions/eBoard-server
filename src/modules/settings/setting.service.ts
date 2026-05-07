// src/modules/setting/setting.service.ts
import {
  BadRequestException,
  HttpStatus,
  Injectable,
  NotFoundException,
  Logger
} from '@nestjs/common';
import { UpdateOrganizationSettingDto } from './dto/update-organization-setting.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrganizationSettingEntity } from './entities/organization-setting.entity';
import { StorageService } from '../../storage/storage.service';
// import { StorageDirectory } from '../../common/enums/storage-directory.enum';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { CacheInvalidators } from 'src/common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';

@Injectable()
export class SettingService {
  private readonly logger = new Logger(SettingService.name);
  constructor(
    @InjectRepository(OrganizationSettingEntity)
    private readonly organizationSettingRepository: Repository<OrganizationSettingEntity>,
    private readonly storageService: StorageService,
    private cacheInvalidator: CacheInvalidators
  ) { }

  // ── Get default settings from JWT ─────────────────────────────────────────
  async findOrganizationDefaultSettings(user: RequestWithUser) {
    const orgId = user.organisationId || 'DEFAULT';

    const setting =
      (await this.organizationSettingRepository.findOne({
        where: { id: orgId },
      })) ?? (await this.createInitialOrganizationSettings(orgId));

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Default settings retrieved successfully',
      data: setting,
    });
  }

  // ── Get all settings ──────────────────────────────────────────────────────
  async findAllOrganizationSettings() {
    const settings = await this.organizationSettingRepository.find({
      order: { createdAt: 'DESC' },
    });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Settings retrieved successfully',
      data: settings,
    });
  }

  // ── Get one by ID (hard 404 if missing) ───────────────────────────────────
  // Kept for internal use / SuperAdmin tooling where a hard 404 is appropriate.
  async findOneOrganizationSettings(id: string) {
    const setting = await this.organizationSettingRepository.findOneBy({ id });

    if (!setting) {
      throw new NotFoundException(`Setting with ID ${id} not found`);
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Setting retrieved successfully',
      data: setting,
    });
  }

  // ── Get or auto-create settings by organisationId ─────────────────────────
  // FIX: This is what GET /settings/organizations/:id now calls.
  // A newly registered org has no settings row yet — instead of throwing 404
  // it creates a default record on the fly and returns it.
  async findOrCreateOrganizationSettings(id: string) {
    const setting =
      (await this.organizationSettingRepository.findOneBy({ id })) ??
      (await this.createInitialOrganizationSettings(id));

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Setting retrieved successfully',
      data: setting,
    });
  }

  // ── Update settings ───────────────────────────────────────────────────────
  async updateOrganizationSettings(
    user: RequestWithUser,
    updateSettingDto: UpdateOrganizationSettingDto,
    file?: Express.Multer.File,
  ) {
    const id = user.organisationId;
    if (!id) {
      throw new BadRequestException(
        'Organisation ID is required to update settings',
      );
    }

    let setting = (await this.organizationSettingRepository.findOneBy({ id })) ?? (await this.createInitialOrganizationSettings(id));

    //update metadata from DTO
    const { version, ...cleanDto } = updateSettingDto as any;
    setting = this.organizationSettingRepository.merge(setting, cleanDto)

    //if a new logo file is uploaded
    if (file) {
      const oldLogoBlobName = setting.logoBlobName;

      const storageResult = await this.storageService.uploadFile(
        file, user.organisationId,
      );

      setting.logoBlobName = storageResult.blobName;

      if (oldLogoBlobName) {
        try {
          await this.storageService.deleteFile(oldLogoBlobName);
        } catch (e) {
          this.logger.error('old logo deletion failed', e);
        }
      }
    }

    const saved = await this.organizationSettingRepository.save(setting);

    await this.cacheInvalidator.invalidate(CacheKeys.orgSettingBaseKey, CacheKeys.orgSetting(user.organisationId));

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Settings updated successfully',
      data: saved,
    })

  }

  // ── Create initial default settings ──────────────────────────────────────
  async createInitialOrganizationSettings(orgId: string) {
    const setting = this.organizationSettingRepository.create({
      id: orgId,
      appName: 'E-Board',
      organizationSettings: {
        name: '',
        contactEmail: '',
        address: '',
        logoUrl: '',
        taxId: '',
      },
      memberSettings: {
        allowSelfRegistration: false,
        requireVerification: true,
        allowProfilePhotos: true,
        maxMembers: 50,
      },
      notificationSettings: {
        emailNotifications: true,
        meetingReminders: true,
        taskAssignments: false,
        weeklyDigest: true,
      },
      securitySettings: {
        pinRequired: true,
        sessionTimeout: 900,
        auditLogEnabled: true,
        dataEncryption: true,
        autoLogout: true,
      },
      integrationSettings: {
        googleCalendarEnabled: false,
        slackEnabled: false,
        outlookEnabled: false,
      },
    });

    await this.cacheInvalidator.invalidate(CacheKeys.orgSettingBaseKey, CacheKeys.orgSetting(orgId));

    return this.organizationSettingRepository.save(setting);
  }
}