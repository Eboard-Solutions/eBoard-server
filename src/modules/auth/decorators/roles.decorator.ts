import { SetMetadata } from '@nestjs/common';
import { eROLE } from 'src/common/enums/role.enums';

export const Roles = (...roles: eROLE[]) => SetMetadata('roles', roles);
