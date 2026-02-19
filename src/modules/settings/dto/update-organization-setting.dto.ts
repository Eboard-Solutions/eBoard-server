import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
    IsString, 
    IsOptional, 
    IsNumber, 
    IsBoolean, 
    ValidateNested, 
    IsEmail,
    IsUUID,
    IsNotEmpty
} from 'class-validator';
import { Type } from 'class-transformer';


export class OrganizationSettingsDto {
    @ApiPropertyOptional() @IsOptional() @IsString() name?: string;
    @ApiPropertyOptional() @IsOptional() @IsEmail() contactEmail?: string;
    @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
    @ApiPropertyOptional() @IsOptional() @IsString() logoUrl?: string;
    @ApiPropertyOptional() @IsOptional() @IsString() taxId?: string;
}

export class MemberSettingsDto {
    @ApiPropertyOptional() @IsOptional() @IsBoolean() allowSelfRegistration?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() requireVerification?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() allowProfilePhotos?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsNumber() maxMembers?: number;
}

export class NotificationSettingsDto {
    @ApiPropertyOptional() @IsOptional() @IsBoolean() emailNotifications?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() meetingReminders?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() taskAssignments?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() weeklyDigest?: boolean;
}

export class SecuritySettingsDto {
    @ApiPropertyOptional() @IsOptional() @IsBoolean() pinRequired?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsNumber() sessionTimeout?: number;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() auditLogEnabled?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() dataEncryption?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() autoLogout?: boolean;
}

export class IntegrationSettingsDto {
    @ApiPropertyOptional() @IsOptional() @IsBoolean() googleCalendarEnabled?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() slackEnabled?: boolean;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() outlookEnabled?: boolean;
}


export class UpdateOrganizationSettingDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    appName?: string;

    @ApiPropertyOptional({ type: OrganizationSettingsDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => OrganizationSettingsDto)
    organizationSettings?: OrganizationSettingsDto;

    @ApiPropertyOptional({ type: MemberSettingsDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => MemberSettingsDto)
    memberSettings?: MemberSettingsDto;

    @ApiPropertyOptional({ type: NotificationSettingsDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => NotificationSettingsDto)
    notificationSettings?: NotificationSettingsDto;

    @ApiPropertyOptional({ type: SecuritySettingsDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => SecuritySettingsDto)
    securitySettings?: SecuritySettingsDto;

    @ApiPropertyOptional({ type: IntegrationSettingsDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => IntegrationSettingsDto)
    integrationSettings?: IntegrationSettingsDto;

}