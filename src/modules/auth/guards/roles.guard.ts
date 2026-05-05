import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { eROLE } from '../../../common/enums/role.enums';
import { Reflector } from '@nestjs/core';

interface RequestWithUser {
  user?: {
    role: eROLE;
  };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.get<eROLE[]>(
      'roles',
      context.getHandler(),
    );

    // No roles required on this route — allow through
    if (!requiredRoles) return true;

    const { user } = context.switchToHttp().getRequest<RequestWithUser>();

    // FIX: user is undefined when JWT is missing or invalid.
    // AtGuard should block those requests first, but if RolesGuard
    // runs before AtGuard sets request.user, this prevents the crash.
    if (!user) return false;

    return requiredRoles.includes(user.role);
  }
}