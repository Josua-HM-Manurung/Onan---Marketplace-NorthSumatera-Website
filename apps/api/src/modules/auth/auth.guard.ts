import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import type { Role } from "../../database/entities";
import { IS_PUBLIC, ROLES, type AuthUser, type TokenPayload } from "./auth.types";

/**
 * Global guard: every route needs "Authorization: Bearer <jwt>" unless marked @Public().
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const [scheme, headerToken] = (request.headers.authorization ?? "").split(" ");
    const token = scheme === "Bearer" && headerToken ? headerToken : undefined;
    if (!token) throw new UnauthorizedException("Silakan masuk terlebih dahulu");

    let payload: TokenPayload;
    try {
      payload = await this.jwt.verifyAsync<TokenPayload>(token);
    } catch {
      throw new UnauthorizedException("Sesi berakhir, silakan masuk lagi");
    }
    request.user = { id: payload.sub, role: payload.role, name: payload.name, email: payload.email };

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES, targets);
    if (roles?.length && !roles.includes(payload.role)) {
      throw new ForbiddenException("Halaman ini khusus admin");
    }
    return true;
  }
}
