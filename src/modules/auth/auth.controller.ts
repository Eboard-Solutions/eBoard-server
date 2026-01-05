import {
  // BadRequestException,
  Body,
  Controller,
  Delete,
  Param,
  Post,
  UseGuards,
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
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Public()
  @Post('register/org-admin')
  async registerOrgAdmin(@Body() dto: RegisterOrgAdminDto) {
    return this.authService.signup(dto);
  }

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

  @Post('logout/:id')
  async logout(@Param('id') userId: string) {
    await this.authService.logoutUser(userId);
    return { message: 'Logged out successfully' };
  }

  @Public()
  @UseGuards(RtGuard)
  @Post('refresh-tokens')
  refreshTokens(
    @GetUser('userId') userId: string,
    rt: string,
  ): Promise<{ rt: string }> {
    return this.authService.refreshTokens(userId, rt);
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

  @Public()
  @Delete('delete-account/:id')
  async deleteAccount(@Param('id') userId: string) {
    await this.authService.deleteAccount(userId);
    return { message: 'Account deleted successfully' };
  }
}
