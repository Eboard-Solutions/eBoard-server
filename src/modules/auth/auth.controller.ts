import {
  // BadRequestException,
  Body,
  Controller,
  Delete,
  Param,
  Get,
  Post,
  UseGuards,
  Patch,
  HttpStatus,
  UseInterceptors,
  UploadedFiles,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { SuperAdminLoginDto } from './dto/superAdmin-login.dto';
import { ForgotPasswordDto } from './dto/fogotPassword.dto';
import { ForgotPasswordSuperAdminDto } from './dto/fogotPassword.dto';
import { Public } from './decorators/public.decorator';
import { ResetPasswordDto } from './dto/resetPassword.dto';
import { RegisterOrgAdminDto } from './dto/registerOrgAdmin.dto';
import { LoginOrgAdminDto } from './dto/loginOrgAdmin.dto';
// import { ApiQuery } from '@nestjs/swagger';
import { RtGuard } from './guards';
import { GetUser } from './decorators/get-user.decorator';
import { Throttle } from '@nestjs/throttler';
import { IntrospectTokenDto } from './dto/introspect-token.dto';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ActivateAccountDto } from './dto/activate-account.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ResponseObject } from '../../common/api-response.model';
import { FileInterceptor } from '@nestjs/platform-express';
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('introspect')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'verify token validity' })
  async introspectToken(@Body() dto: IntrospectTokenDto) {
    return this.authService.introspectToken(dto.token);
  }

  //register organisation admin
  @Public()
  @Post('register/org-admin')
  async registerOrgAdmin(@Body() dto: RegisterOrgAdminDto) {
    return this.authService.signup(dto);
  }

  //login normal user
  @Public()
  @Throttle({ auth: { limit: 5, ttl: 60000 } })
  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.loginUser(dto);
  }

  //login super admin
  @Public()
  @Throttle({ auth: { limit: 5, ttl: 60000 } })
  @Post('super-admin/login')
  async superAdminLogin(@Body() dto: SuperAdminLoginDto) {
    return this.authService.loginSuperAdmin(dto);
  }

  //orgAdmin login
  @Public()
  @Throttle({ auth: { limit: 5, ttl: 60000 } })
  @Post('org-admin/login')
  async loginOrgAdmin(@Body() dto: LoginOrgAdminDto) {
    return this.authService.loginOrgAdmin(dto);
  }

  //get me data (currentUser)
  @ApiBearerAuth('access-token')
  @Get('me')
  async GetCurrentUser(@GetUser('userId') userId: string) {
    return this.authService.getCurrentUser(userId);
  }

  // @Post()
  // @UseInterceptors(FileInterceptor('file'))
  // async uploadAvata(
  //   @GetUser('userId') userId: string,
  //   @UploadedFiles(
  //     new ParseFilePipe({
  //       validators: [
  //         new MaxFileSizeValidator({ maxSize: 5_000_000 }),
  //         new FileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ }),
  //       ],
  //     }),
  //   )
  //   file: Express.Multer.File,
  // ) {
  //   return this.authService.updateAvatar(userId, file);
  // }

  //update profile
  @Patch('me')
  @ApiBearerAuth('access-token')
  async updateProfile(
    @GetUser('userId') userId: string,
    @Body() update: UpdateProfileDto,
  ) {
    return this.authService.updateMyProfile(userId, update);
  }

  //logout
  @Post('logout')
  async logout(@GetUser('userId') userId: string) {
    await this.authService.logoutUser(userId);
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Logged out successfully',
    });
  }

  @Public()
  @UseGuards(RtGuard)
  @Post('refresh-tokens')
  refreshTokens(
    @GetUser('userId') userId: string,
    @GetUser('refreshToken') refreshToken: string,
  ) {
    return this.authService.refreshTokens(userId, refreshToken);
  }

  // @Public()
  // @ApiQuery({ name: 'id', type: String, description: 'user id' })
  // @Post('/refresh-token')
  // async refeshTokens(@Body() refreshBody: { userId: string; rt: string }) {
  //   if (!refreshBody.userId || !refreshBody.rt) {
  //     throw new BadRequestException('userId and refreshToken are required');
  //   }
  //   return this.authService.refreshTokens(refreshBody.userId, refreshBody.rt);
  // }

  //forgot password: normal user
  @Public()
  @Throttle({ auth: { limit: 3, ttl: 60000 } })
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  //forgot password: super admin
  @Public()
  @Throttle({ auth: { limit: 3, ttl: 60000 } })
  @Post('forgot-password/super-admin')
  async ForgotPasswordSuperAdmin(@Body() dto: ForgotPasswordSuperAdminDto) {
    return this.authService.ForgotPasswordSuperAdmin(dto);
  }

  //reset password( common endpoint)
  @Public()
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  //change password
  @Post('change-password')
  async changePassword(
    @GetUser('userId') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(userId, dto);
  }

  @Public()
  @Post('activate-account')
  @ApiOperation({ summary: 'Activate account with token and set password' })
  async activateAccount(@Body() dto: ActivateAccountDto) {
    return this.authService.activateAccount(dto);
  }

  @Public()
  @Delete('delete-account/:id')
  async deleteAccount(@Param('id') userId: string) {
    return await this.authService.deleteAccount(userId);
  }
}
