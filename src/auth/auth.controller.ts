import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RefreshAuthGuard } from './guards/refresh-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { GetUser } from './decorators/get-user.decorator';
import { Public } from './decorators/public.decorator';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // ======================
  // Signup
  // ======================
  @Public()
  @Post('register')
  signup(@Body() dto: SignupDto) {
    return this.authService.signup(dto);
  }

  // ======================
  // Email Verification
  // ======================
  @Public()
  @Get('verify-email')
  verifyEmail(@Query('token') token: string) {
    return this.authService.verifyEmail(token);
  }

  // ======================
  // Login
  // ======================
  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // ======================
  // Forgot Password
  // ======================
  @Public()
  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  // ======================
  // Reset Password
  // ======================
  @Public()
  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  // ======================
  // Refresh Token
  // ======================
  @Public()
  @UseGuards(RefreshAuthGuard)
  @Post('refresh')
  refresh(@GetUser() user) {
    return this.authService.refreshTokens(user.id);
  }

  // ======================
  // Logout
  // ======================
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  logout(@GetUser() user) {
    return this.authService.logout(user.id);
  }

  // ======================
  // Get Current User (Test / Protected)
  // ======================
  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@GetUser() user) {
    return user;
  }
}
