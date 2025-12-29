import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UsersService } from '../user/user.service';
import { MailService } from '../mail/mail.service';
import { randomUUID } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  // ======================
  // Signup
  // ======================
  async signup(dto: SignupDto) {
    const { email, password } = dto;

    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new BadRequestException('Email already in use');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.usersService.createUser(email, hashedPassword);

    const token = randomUUID();

    await this.prisma.token.create({
      data: {
        token: await bcrypt.hash(token, 10),
        type: 'EMAIL_VERIFICATION',
        userId: user.id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60), // 1 hour
      },
    });

    //  SEND EMAIL
    await this.mailService.sendVerificationEmail(user.email, token);

    return {
      message: 'Signup successful. Please verify your email.',
    };
  }

  // ======================
  // Email Verification
  // ======================
  async verifyEmail(token: string) {
    const tokens = await this.prisma.token.findMany({
      where: { type: 'EMAIL_VERIFICATION' },
      include: { user: true },
    });

    const matched = await Promise.all(
      tokens.map(async (t) => ({
        token: t,
        match: await bcrypt.compare(token, t.token),
      })),
    );

    const found = matched.find((t) => t.match);
    if (!found) {
      throw new BadRequestException('Invalid or expired token');
    }

    await this.usersService.verifyEmail(found.token.userId);

    await this.prisma.token.delete({
      where: { id: found.token.id },
    });

    return { message: 'Email verified successfully' };
  }

  // ======================
  // Login
  // ======================
  async login(dto: LoginDto) {
    const { email, password } = dto;

    const user = await this.usersService.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid)
      throw new UnauthorizedException('Invalid credentials');

    if (!user.isEmailVerified) {
      throw new ForbiddenException('Email not verified');
    }

    const tokens = await this.generateTokens(user.id, user.email);
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  // ======================
  // Forgot Password
  // ======================
  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return { message: 'If email exists, reset link sent' };
    }

    const token = randomUUID();

    await this.prisma.token.create({
      data: {
        token: await bcrypt.hash(token, 10),
        type: 'PASSWORD_RESET',
        userId: user.id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 30), // 30 min
      },
    });

    //  SEND EMAIL
    await this.mailService.sendPasswordResetEmail(user.email, token);

    return {
      message: 'Password reset link sent',
    };
  }

  // ======================
  // Reset Password
  // ======================
  async resetPassword(dto: ResetPasswordDto) {
    const { token, password } = dto;

    const tokens = await this.prisma.token.findMany({
      where: { type: 'PASSWORD_RESET' },
    });

    const matched = await Promise.all(
      tokens.map(async (t) => ({
        token: t,
        match: await bcrypt.compare(token, t.token),
      })),
    );

    const found = matched.find((t) => t.match);
    if (!found) {
      throw new BadRequestException('Invalid or expired token');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await this.prisma.user.update({
      where: { id: found.token.userId },
      data: { password: hashedPassword },
    });

    await this.prisma.token.delete({
      where: { id: found.token.id },
    });

    return { message: 'Password reset successful' };
  }

  // ======================
  // Refresh Tokens
  // ======================
  async refreshTokens(userId: string) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new ForbiddenException('Access denied');

    const tokens = await this.generateTokens(user.id, user.email);
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  // ======================
  // Logout
  // ======================
  async logout(userId: string) {
    await this.prisma.token.deleteMany({
      where: {
        userId,
        type: 'REFRESH',
      },
    });

    return { message: 'Logged out successfully' };
  }

  // ======================
  // Helpers
  // ======================
  async generateTokens(userId: string, email: string) {
    const payload = { sub: userId, email };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_ACCESS_SECRET,
      expiresIn: '15m',
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: '7d',
    });

    return { accessToken, refreshToken };
  }

  private async storeRefreshToken(userId: string, token: string) {
    const hashedToken = await bcrypt.hash(token, 10);

    await this.prisma.token.create({
      data: {
        token: hashedToken,
        type: 'REFRESH',
        userId,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
      },
    });
  }
}
