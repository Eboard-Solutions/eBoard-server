import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { UpdateOrganizationSettingDto } from './dto/update-organization-setting.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrganizationSettingEntity } from './entities/organization-setting.entity';
import { StorageService } from 'src/storage/storage.service';
import { StorageDirectory } from 'src/common/enums/storage-directory.enum';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';

@Injectable()
export class SettingService {
    constructor(
        @InjectRepository(OrganizationSettingEntity)
        private readonly organizationSettingRepository: Repository<OrganizationSettingEntity>,
        private readonly storageService: StorageService
    ) { }

    async findOrganizationDefaultSettings(user: RequestWithUser) {
        const orgCode = user.organisationId || "DEFAULT";
        const setting = await this.organizationSettingRepository.findOne({ where: { id: orgCode } });
        if (!setting) {
            return this.createInitialOrganizationSettings(orgCode);
        }
        return setting;
    }

    async findAllOrganizationSettings() {
        const settings = await this.organizationSettingRepository.find({
            order: { createdAt: 'DESC' }
        });

        return {
            message: "Settings retrieved successfully",
            statusCode: 200,
            data: settings,
        };
    }

    async findOneOrganizationSettings(id: string) {
        const setting = await this.organizationSettingRepository.findOneBy({ id });

        if (!setting) {
            throw new NotFoundException(`Setting with ID ${id} not found`);
        }

        return {
            data: setting
        };
    }

    async updateOrganizationSettings(user: RequestWithUser, updateSettingDto: UpdateOrganizationSettingDto, file?: Express.Multer.File) {
        const id = user.organisationId;
        if (!id) {
            throw new BadRequestException("Organisation ID is required to update settings");
        }

        let existingSetting = await this.organizationSettingRepository.findOneBy({ id });

        if (!existingSetting) {
            existingSetting = await this.createInitialOrganizationSettings(id);
        }

        const oldLogoUrl = existingSetting.organizationSettings?.logoUrl;
        const { version, ...cleanDto } = updateSettingDto as any;

        const setting = await this.organizationSettingRepository.preload({
            id: id,
            ...cleanDto,
        });

        if (setting) {
            setting.organizationSettings = {
                ...(setting.organizationSettings || {}),
                logoUrl: oldLogoUrl
            };
        }

        if (file && setting) {
            const storageResult = await this.storageService.uploadFile(
                user.organisationId,
                file,
                StorageDirectory.LOGO
            );

            setting.organizationSettings = {
                ...(setting.organizationSettings || {}),
                logoUrl: storageResult.url
            };

            if (oldLogoUrl) {
                try {
                    await this.storageService.deleteFile(oldLogoUrl);
                } catch (e) {
                    console.error("Old logo deletion failed", e);
                }
            }
        }

        if (!setting) {
            throw new NotFoundException("Could not prepare settings for update");
        }

        const saved = await this.organizationSettingRepository.save(setting);

        return {
            message: "Settings updated successfully",
            statusCode: 200,
            data: saved
        };
    }

    async createInitialOrganizationSettings(orgCode: string) {
        const setting = this.organizationSettingRepository.create({
            id: orgCode,
            appName: "E-Board",
            organizationSettings: {
                name: "",
                contactEmail: "",
                address: "",
                logoUrl: "",
                taxId: ""
            },
            memberSettings: {
                allowSelfRegistration: false,
                requireVerification: true,
                allowProfilePhotos: true,
                maxMembers: 50
            },
            notificationSettings: {
                emailNotifications: true,
                meetingReminders: true,
                taskAssignments: false,
                weeklyDigest: true
            },
            securitySettings: {
                pinRequired: true,
                sessionTimeout: 900,
                auditLogEnabled: true,
                dataEncryption: true,
                autoLogout: true
            },
            integrationSettings: {
                googleCalendarEnabled: false,
                slackEnabled: false,
                outlookEnabled: false
            }
        });

        return await this.organizationSettingRepository.save(setting);
    }
}