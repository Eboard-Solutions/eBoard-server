// src/modules/setting/setting.service.ts
import {
  BadRequestException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UpdateOrganizationSettingDto } from './dto/update-organization-setting.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrganizationSettingEntity } from './entities/organization-setting.entity';
import { StorageService } from 'src/storage/storage.service';
import { StorageDirectory } from 'src/common/enums/storage-directory.enum';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { CacheInvalidators } from 'src/common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';

@Injectable()
export class SettingService {
  constructor(
    @InjectRepository(OrganizationSettingEntity)
    private readonly organizationSettingRepository: Repository<OrganizationSettingEntity>,
    private readonly storageService: StorageService,
    private cacheInvalidator: CacheInvalidators
  ) {}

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

    // Auto-create if missing so update never 404s on a fresh org
    let existingSetting =
      (await this.organizationSettingRepository.findOneBy({ id })) ??
      (await this.createInitialOrganizationSettings(id));

    const oldLogoUrl = existingSetting.organizationSettings?.logoUrl;
    const { version, ...cleanDto } = updateSettingDto as any;

    const setting = await this.organizationSettingRepository.preload({
      id,
      ...cleanDto,
    });

    if (!setting) {
      throw new NotFoundException('Could not prepare settings for update');
    }

    // Preserve existing logo unless a new file is uploaded
    setting.organizationSettings = {
      ...(setting.organizationSettings || {}),
      logoUrl: oldLogoUrl,
    };

    if (file) {
      const storageResult = await this.storageService.uploadFile(
        user.organisationId,
        file,
        StorageDirectory.LOGO,
      );

      setting.organizationSettings.logoUrl = storageResult.url;

      if (oldLogoUrl) {
        try {
          await this.storageService.deleteFile(oldLogoUrl);
        } catch (e) {
          console.error('Old logo deletion failed', e);
        }
      }
    }

    const saved = await this.organizationSettingRepository.save(setting);

    await this.cacheInvalidator.invalidate(CacheKeys.orgSettingBaseKey, CacheKeys.orgSetting(user.organisationId));

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Settings updated successfully',
      data: saved,
    });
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