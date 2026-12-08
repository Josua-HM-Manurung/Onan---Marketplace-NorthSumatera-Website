import { createParamDecorator, ExecutionContext, SetMetadata } from "@nestjs/common";
import type { Role } from "../../database/entities";

export type AuthUser = { id: string; role: Role; name: string; email: string };
export type TokenPayload = { sub: string; role: Role; name: string; email: string };

export const IS_PUBLIC = "isPublic";
export const ROLES = "roles";

/** Route needs no login. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Route is limited to these roles (checked after login). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

/** The logged-in user, set by AuthGuard. */
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): AuthUser => {
  return context.switchToHttp().getRequest<{ user: AuthUser }>().user;
});
