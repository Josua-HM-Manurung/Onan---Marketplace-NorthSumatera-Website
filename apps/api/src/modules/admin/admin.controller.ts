import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";
import { Role } from "../../database/entities";
import { Roles } from "../auth/auth.types";
import { AdminService } from "./admin.service";

class StoreStatusDto {
  @IsIn(["ACTIVE", "SUSPENDED"]) status: "ACTIVE" | "SUSPENDED";
}
class BlockDto {
  @IsOptional() @IsString() @MinLength(5) @MaxLength(300) reason?: string;
}
class VoucherDto {
  @Matches(/^[A-Za-z0-9]{4,30}$/, { message: "Kode voucher 4–30 huruf/angka tanpa spasi" }) code: string;
  @IsString() @MinLength(5) @MaxLength(200) description: string;
  @IsIn(["PERCENT", "FIXED"]) type: "PERCENT" | "FIXED";
  @IsInt() @Min(1) value: number;
  @IsOptional() @IsInt() @Min(1) maxDiscount?: number;
  @IsInt() @Min(0) minSpend: number;
  @IsOptional() @IsInt() @Min(1) quota?: number;
  @IsInt() @Min(1) @Max(100) perUserLimit: number;
  @IsDateString() startsAt: string;
  @IsDateString() endsAt: string;
}
class ToggleDto {
  @IsBoolean() active: boolean;
}
class FlashItemDto {
  @IsUUID() variantId: string;
  @IsInt() @Min(100) salePrice: number;
  @IsInt() @Min(1) @Max(100_000) quota: number;
}
class FlashSaleDto {
  @IsString() @MinLength(3) @MaxLength(80) name: string;
  @IsDateString() startsAt: string;
  @IsDateString() endsAt: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => FlashItemDto) items: FlashItemDto[];
}
class SearchQuery {
  @IsOptional() @IsString() @MaxLength(80) q?: string;
}

@ApiTags("admin")
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller("admin")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("overview")
  overview() {
    return this.admin.overview();
  }

  @Get("stores")
  stores() {
    return this.admin.stores();
  }

  @Post("stores/:id/status")
  @HttpCode(200)
  storeStatus(@Param("id", ParseUUIDPipe) id: string, @Body() dto: StoreStatusDto) {
    return this.admin.setStoreStatus(id, dto.status);
  }

  @Get("products")
  products(@Query() query: SearchQuery) {
    return this.admin.products(query.q);
  }

  @Post("products/:id/block")
  @HttpCode(200)
  block(@Param("id", ParseUUIDPipe) id: string, @Body() dto: BlockDto) {
    return this.admin.blockProduct(id, dto.reason ?? null);
  }

  @Get("vouchers")
  vouchers() {
    return this.admin.vouchers();
  }

  @Post("vouchers")
  createVoucher(@Body() dto: VoucherDto) {
    return this.admin.createVoucher(dto);
  }

  @Patch("vouchers/:id")
  toggleVoucher(@Param("id", ParseUUIDPipe) id: string, @Body() dto: ToggleDto) {
    return this.admin.toggleVoucher(id, dto.active);
  }

  @Get("flash-sales")
  flashSales() {
    return this.admin.flashSales();
  }

  @Post("flash-sales")
  createFlashSale(@Body() dto: FlashSaleDto) {
    return this.admin.createFlashSale(dto);
  }

  @Delete("flash-sales/:id")
  deleteFlashSale(@Param("id", ParseUUIDPipe) id: string) {
    return this.admin.deleteFlashSale(id);
  }

  @Get("variants")
  variants(@Query() query: SearchQuery) {
    return this.admin.variants(query.q ?? "");
  }
}
