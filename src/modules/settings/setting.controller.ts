// src/modules/setting/setting.controller.ts
import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  ParseUUIDPipe,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { SettingService } from './setting.service';
import { UpdateOrganizationSettingDto } from './dto/update-organization-setting.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiConsumes,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { ParseJsonPipe } from '../../common/pipe/parse-json.pipe';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import { AtGuard } from '../auth/guards';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Cached } from '../../common/helper/cache/cache.decorator';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';

@ApiTags('Settings')
@ApiBearerAuth('access-token')
@UseInterceptors(CacheInterceptor)
@Controller('settings')
@UseGuards(AtGuard) // FIX: guard was missing — @GetUser() returned nothing without it
export class SettingController {
  constructor(private readonly settingService: SettingService) {}

  // ── GET /settings/organizations/get-all ───────────────────────────────────
  // Declared before /:id so it is not swallowed by the param route
  @Get('organizations/get-all')
  @Cached(CacheKeys.orgSettings)
  @ApiOperation({ summary: 'Get all organization settings' })
  findAll() {
    return this.settingService.findAllOrganizationSettings();
  }

  // ── GET /settings/organizations/get-default ───────────────────────────────
  // Declared before /:id so it is not swallowed by the param route
  @Get('organizations/get-default')
  @ApiOperation({
    summary: 'Get default organization settings extracted from access token',
  })
  findOrganizationDefault(@GetUser() user: RequestWithUser) {
    return this.settingService.findOrganizationDefaultSettings(user);
  }

  // ── GET /settings/organizations/:id ───────────────────────────────────────
  // FIX: now calls findOrCreateOrganizationSettings so a newly registered org
  // that has no settings record yet gets defaults back instead of a 404.
  @Get('organizations/:id')
  @Cached(CacheKeys.orgSetting(':id'))
  @ApiOperation({ summary: 'Get settings for a specific organization' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.settingService.findOrCreateOrganizationSettings(id);
  }

  // ── PATCH /settings/organizations/update ──────────────────────────────────
  @Patch('organizations/update')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Update organization application settings' })
  @UseInterceptors(FileInterceptor('file'))
  async update(
    @GetUser() user: RequestWithUser,
    @Body(ParseJsonPipe) settingsRaw: any,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const updateSettingDto = plainToInstance(
      UpdateOrganizationSettingDto,
      settingsRaw,
    );
    const errors = await validate(updateSettingDto);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
    return this.settingService.updateOrganizationSettings(
      user,
      updateSettingDto,
      file,
    );
  }
}