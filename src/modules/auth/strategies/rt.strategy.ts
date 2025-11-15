import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Injectable } from '@nestjs/common';
import { JWTPayload } from 'src/common/types/jwt.types';
import { Request } from 'express';

export interface JwtPayloadWithRt extends JWTPayload {
  refreshToken: string;
}

@Injectable()
export class RtStrategy extends PassportStrategy(Strategy, 'jwt-rt') {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.getOrThrow<string>('JWT_REFRESH_TOKEN'),
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: JWTPayload): JwtPayloadWithRt {
    const authHeader = req.get('Authorization');

    if (!authHeader) {
      throw new Error('No refresh token provided');
    }

    const refreshToken = authHeader.replace('Bearer', '').trim();

    if (!refreshToken) {
      throw new Error('Invalid refresh token format');
    }

    return {
      ...payload,
      refreshToken,
    };
  }
}
