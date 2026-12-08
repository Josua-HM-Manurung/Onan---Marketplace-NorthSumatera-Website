import { ForbiddenException, Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import { one } from "../../common/sql";
import type { AuthUser } from "./auth.types";

export type OwnStore = { id: string; name: string; slug: string; status: "ACTIVE" | "SUSPENDED"; province: string; city: string };

@Injectable()
export class AccessService {
  constructor(private readonly db: DataSource) {}

  /** The seller's own store; 403 when the user has not opened one yet. */
  async store(user: AuthUser, { allowSuspended = false } = {}): Promise<OwnStore> {
    const store = await one<OwnStore>(this.db, `SELECT id, name, slug, status, province, city FROM stores WHERE owner_id = $1`, [user.id]);
    if (!store) throw new ForbiddenException("Kamu belum membuka toko");
    if (store.status === "SUSPENDED" && !allowSuspended) throw new ForbiddenException("Toko sedang dinonaktifkan oleh admin");
    return store;
  }
}
