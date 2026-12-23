import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface RequestWithUser {
  userId: string;
  email: string;
  organisationId: string;
  role: string; // populated from JWT payload by AtStrategy.validate()
  refreshToken?:string
}

// Usage: @GetUser() user, @GetUser('email') email
export const GetUser = createParamDecorator(
  (data: keyof RequestWithUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user: RequestWithUser }>();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);
