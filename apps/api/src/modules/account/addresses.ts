import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from "class-validator";
import { DataSource } from "typeorm";
import { PROVINCES } from "../../common/shipping";
import { many, one } from "../../common/sql";
import { CurrentUser, type AuthUser } from "../auth/auth.types";

class AddressDto {
  @IsString() @MinLength(2) @MaxLength(40) label: string;
  @IsString() @MinLength(2) @MaxLength(120) recipient: string;
  @Matches(/^(\+62|62|0)8[0-9]{7,12}$/, { message: "Nomor HP tidak valid (contoh: 081234567890)" }) phone: string;
  @IsIn(PROVINCES as unknown as string[], { message: "Pilih provinsi dari daftar" }) province: string;
  @IsString() @MinLength(2) @MaxLength(80) city: string;
  @IsString() @MinLength(2) @MaxLength(80) district: string;
  @Matches(/^[0-9]{5}$/, { message: "Kode pos harus 5 angka" }) postalCode: string;
  @IsString() @MinLength(5) @MaxLength(300) street: string;
  @IsOptional() @IsBoolean() isDefault?: boolean;
}

const COLUMNS = `id, label, recipient, phone, province, city, district, postal_code AS "postalCode", street, is_default AS "isDefault"`;

@Injectable()
export class AddressesService {
  constructor(private readonly db: DataSource) {}

  list(user: AuthUser) {
    return many(this.db, `SELECT ${COLUMNS} FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at`, [user.id]);
  }

  async create(user: AuthUser, dto: AddressDto) {
    return this.db.transaction(async (tx) => {
      const count = await one<{ n: number }>(tx, `SELECT count(*)::int AS n FROM addresses WHERE user_id = $1`, [user.id]);
      const makeDefault = dto.isDefault || count!.n === 0;
      if (makeDefault) await tx.query(`UPDATE addresses SET is_default = false WHERE user_id = $1`, [user.id]);
      return one(
        tx,
        `INSERT INTO addresses (user_id, label, recipient, phone, province, city, district, postal_code, street, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING ${COLUMNS}`,
        [user.id, dto.label.trim(), dto.recipient.trim(), dto.phone, dto.province, dto.city.trim(), dto.district.trim(), dto.postalCode, dto.street.trim(), makeDefault],
      );
    });
  }

  async update(user: AuthUser, id: string, dto: AddressDto) {
    return this.db.transaction(async (tx) => {
      if (dto.isDefault) await tx.query(`UPDATE addresses SET is_default = false WHERE user_id = $1`, [user.id]);
      const row = await one(
        tx,
        `UPDATE addresses SET label = $3, recipient = $4, phone = $5, province = $6, city = $7, district = $8, postal_code = $9, street = $10,
           is_default = CASE WHEN $11::boolean THEN true ELSE is_default END
         WHERE id = $1 AND user_id = $2 RETURNING ${COLUMNS}`,
        [id, user.id, dto.label.trim(), dto.recipient.trim(), dto.phone, dto.province, dto.city.trim(), dto.district.trim(), dto.postalCode, dto.street.trim(), Boolean(dto.isDefault)],
      );
      if (!row) throw new NotFoundException("Alamat tidak ditemukan");
      return row;
    });
  }

  async remove(user: AuthUser, id: string) {
    await this.db.transaction(async (tx) => {
      const removed = await one<{ is_default: boolean }>(tx, `DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING is_default`, [id, user.id]);
      if (removed?.is_default) {
        await tx.query(
          `UPDATE addresses SET is_default = true WHERE id = (SELECT id FROM addresses WHERE user_id = $1 ORDER BY created_at LIMIT 1)`,
          [user.id],
        );
      }
    });
    return { deleted: true };
  }
}

@ApiTags("account")
@ApiBearerAuth()
@Controller("addresses")
export class AddressesController {
  constructor(private readonly addresses: AddressesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.addresses.list(user);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: AddressDto) {
    return this.addresses.create(user, dto);
  }

  @Patch(":id")
  update(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: AddressDto) {
    return this.addresses.update(user, id, dto);
  }

  @Delete(":id")
  remove(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.addresses.remove(user, id);
  }
}

@Module({ controllers: [AddressesController], providers: [AddressesService] })
export class AddressesModule {}
