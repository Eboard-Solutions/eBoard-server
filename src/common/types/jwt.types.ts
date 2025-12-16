import { eROLE } from '../enums/role.enums';

export type JWTPayload = {
  sub: string;
  email: string;
  role: eROLE;
  exp?: number;
  iat?: number;
  organisation: string;
};
