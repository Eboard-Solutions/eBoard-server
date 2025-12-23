import { Body, Controller, Delete, Param, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { SuperAdminLoginDto } from './dto/superAdmin-login.dto';
import { ForgotPasswordDto } from './dto/fogotPassword.dto';
import { ForgotPasswordSuperAdminDto } from './dto/fogotPassword.dto';
import { Public } from './decorators/public.decorator';
import { ResetPasswordDto } from './dto/resetPassword.dto';
import { RegisterOrgAdminDto } from './dto/registerOrgAdmin.dto';
import { LoginOrgAdminDto } from './dto/loginOrgAdmin.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register/org-admin')
  async registerOrgAdmin(@Body() dto: RegisterOrgAdminDto) {
    return this.authService.signup(dto);
  }

  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.loginUser(dto);
  }

  //login super admin
  @Post('super-admin/login')
  async superAdminLogin(@Body() dto: SuperAdminLoginDto) {
    return this.authService.loginSuperAdmin(dto);
  }

  //orgAdmin login
  @Post('org-admin/login')
  async loginOrgAdmin(@Body() dto: LoginOrgAdminDto) {
    return this.authService.loginOrgAdmin(dto);
  }

  @Post('logout/:id')
  async logout(@Param('id') userId: string) {
    await this.authService.logoutUser(userId);
    return { message: 'Logged out successfully' };
  }

  @Post('refresh-tokens/:id')
  refreshTokens(
    @Param('id') userId: string,
    rt: string,
  ): Promise<{ rt: string }> {
    return this.authService.refreshTokens(userId, rt);
  }

  //forgot password: normal user
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  //forgot password: super admin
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

  @Delete('delete-account/:id')
  async deleteAccount(@Param('id') userId: string) {
    await this.authService.deleteAccount(userId);
    return { message: 'Account deleted successfully' };
  }
}
