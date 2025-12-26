import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt, StrategyOptionsWithRequest } from 'passport-jwt';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class RefreshStrategy extends PassportStrategy(
  Strategy,
  'refresh',
) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env.JWT_REFRESH_SECRET,
      passReqToCallback: true,
    } as StrategyOptionsWithRequest); // ✅ FIX
  }

  async validate(req: any, payload: any) {
    const authHeader = req.headers['authorization'];
    if (!authHeader) throw new UnauthorizedException();

    const refreshToken = authHeader.replace('Bearer', '').trim();

    const storedToken = await this.prisma.token.findFirst({
      where: {
        userId: payload.sub,
        type: 'REFRESH',
      },
    });

    if (!storedToken) throw new UnauthorizedException();

    const isValid = await bcrypt.compare(
      refreshToken,
      storedToken.token,
    );

    if (!isValid) throw new UnauthorizedException();

    return {
      id: payload.sub,
      email: payload.email,
    };
  }
}
