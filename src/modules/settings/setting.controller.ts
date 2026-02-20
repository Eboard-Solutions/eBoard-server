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
import { ParseJsonPipe } from 'src/common/pipe/parse-json.pipe';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';

@ApiTags('Settings')
@Controller('settings')
export class SettingController {
  constructor(private readonly settingService: SettingService) {}

  @Get('organizations/get-all')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get all organization settings' })
  findAll() {
    return this.settingService.findAllOrganizationSettings();
  }

  @Get('organizations/get-default')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary:
      'Get single default organization settings extracted from access token',
  })
  findOrganizationDefault(@GetUser() user: RequestWithUser) {
    return this.settingService.findOrganizationDefaultSettings(user);
  }

  @Get('organizations/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get settings for a specific organization' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.settingService.findOneOrganizationSettings(id);
  }

  @Patch('organizations/update')
  @ApiBearerAuth('access-token')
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
