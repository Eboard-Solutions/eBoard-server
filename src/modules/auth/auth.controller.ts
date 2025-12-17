import { Body, Controller, Delete, Param, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { SuperAdminLoginDto } from './dto/superAdmin-login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.loginUser(dto);
  }

  //login super admin
  @Post('super-admin/login')
  async superAdminLogin(@Body() dto: SuperAdminLoginDto) {
    return this.authService.loginSuperAdmin(dto);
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

  @Delete('delete-account/:id')
  async deleteAccount(@Param('id') userId: string) {
    await this.authService.deleteAccont(userId);
    return { message: 'Account deleted successfully' };
  }
}
