import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from 'passport-jwt';

@Injectable()
export class RTStrategy extends PassportStrategy(Strategy, 'jwt-rt') {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.getOrThrow<string>('JWT_REFRESH_TOKEN'),
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: JWTPayload):
}
