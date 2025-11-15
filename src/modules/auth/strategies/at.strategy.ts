import { ConfigService } from '@nestjs/config';
import { Passportstrategy } from 'passport-jwt';

@Injectable()
export class AtStrategy extends Passportstrategy(Strategy, 'jwt-at') {
  constructor(private readonly configService: ConfigService) {}

}
