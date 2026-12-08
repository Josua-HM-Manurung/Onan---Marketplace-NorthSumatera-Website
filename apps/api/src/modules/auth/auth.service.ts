import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { compare, hash } from "bcryptjs";
import { DataSource } from "typeorm";
import { one } from "../../common/sql";
import type { Role } from "../../database/entities";
import type { TokenPayload } from "./auth.types";

let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= hash("onan-dummy-password", 12));

type UserRow = { id: string; name: string; email: string; phone: string | null; role: Role; password_hash?: string };

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DataSource,
    private readonly jwt: JwtService,
  ) {}

  async register(input: { name: string; email: string; password: string; phone?: string }) {
    const email = input.email.trim().toLowerCase();
    if (await one(this.db, `SELECT 1 FROM users WHERE lower(email) = $1`, [email])) {
      throw new ConflictException("Email ini sudah terdaftar. Silakan masuk.");
    }
    const user = await one<UserRow>(
      this.db,
      `INSERT INTO users (name, email, password_hash, phone) VALUES ($1, $2, $3, $4) RETURNING id, name, email, phone, role`,
      [input.name.trim(), email, await hash(input.password, 12), input.phone?.trim() || null],
    );
    return this.session(user!);
  }

  async login(emailInput: string, password: string) {
    const user = await one<UserRow>(
      this.db,
      `SELECT id, name, email, phone, role, password_hash FROM users WHERE lower(email) = $1`,
      [emailInput.trim().toLowerCase()],
    );
    const valid = await compare(password, user?.password_hash ?? (await getDummyHash())).catch(() => false);
    if (!user || !valid) throw new UnauthorizedException("Email atau password salah");
    return this.session(user);
  }

  /** Profile plus the user's store (if they opened one) and cart size, for the site header. */
  async me(userId: string) {
    const user = await one<UserRow & { store: unknown; cart_count: number }>(
      this.db,
      `SELECT u.id, u.name, u.email, u.phone, u.role,
              (SELECT json_build_object('id', s.id, 'name', s.name, 'slug', s.slug, 'status', s.status)
                 FROM stores s WHERE s.owner_id = u.id) AS store,
              (SELECT coalesce(sum(quantity), 0)::int FROM cart_items c WHERE c.user_id = u.id) AS cart_count
       FROM users u WHERE u.id = $1`,
      [userId],
    );
    if (!user) throw new UnauthorizedException("Akun tidak ditemukan");
    return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, store: user.store, cartCount: user.cart_count };
  }

  async updateProfile(userId: string, input: { name?: string; phone?: string }) {
    await this.db.query(`UPDATE users SET name = coalesce($2, name), phone = coalesce($3, phone) WHERE id = $1`, [
      userId,
      input.name?.trim() || null,
      input.phone?.trim() || null,
    ]);
    return this.me(userId);
  }

  private async session(user: UserRow) {
    const payload: TokenPayload = { sub: user.id, role: user.role, name: user.name, email: user.email };
    return { accessToken: await this.jwt.signAsync(payload), user: { id: user.id, name: user.name, email: user.email, role: user.role } };
  }
}
