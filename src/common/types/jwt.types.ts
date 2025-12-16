import { eROLE } from '../enums/role.enums';

export type JWTPayload = {
  sub: string;
  organisationId: string;
  role: eROLE;
  type: 'access' | 'refresh';
  exp?: number;
  iat?: number;
};
