import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";
import { PROVINCES } from "../../common/shipping";
import { CurrentUser, type AuthUser } from "../auth/auth.types";
import { STATUS_FILTER } from "../orders/orders.service";
import { SellerService } from "./seller.service";

class StoreDto {
  @IsString() @MinLength(3) @MaxLength(80) name: string;
  @IsOptional() @IsString() @MaxLength(160) tagline?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsIn(PROVINCES as unknown as string[], { message: "Pilih provinsi dari daftar" }) province: string;
  @IsString() @MinLength(2) @MaxLength(80) city: string;
}

class UpdateStoreDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(80) name?: string;
  @IsOptional() @IsString() @MaxLength(160) tagline?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsIn(PROVINCES as unknown as string[]) province?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) city?: string;
}

class VariantDto {
  @IsOptional() @IsUUID() id?: string;
  @IsString() @MinLength(1) @MaxLength(80) name: string;
  @IsOptional() @IsString() @MaxLength(60) sku?: string;
  @IsInt() @Min(100, { message: "Harga minimal Rp100" }) @Max(500_000_000) price: number;
  @IsInt() @Min(0) @Max(1_000_000) stock: number;
}

class ProductDto {
  @IsString() @MinLength(5, { message: "Nama produk minimal 5 karakter" }) @MaxLength(140) name: string;
  @IsString() @MaxLength(60) categorySlug: string;
  @IsString() @MaxLength(5000) description: string;
  @IsInt() @Min(1) @Max(50_000) weightGrams: number;
  @IsIn(["DRAFT", "ACTIVE", "ARCHIVED"]) status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  @IsArray()
  @ArrayMinSize(1, { message: "Minimal satu varian" })
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => VariantDto)
  variants: VariantDto[];
}

class OrdersQuery {
  @IsOptional() @IsIn(Object.keys(STATUS_FILTER)) status?: string;
}
class ShipDto {
  @IsString() @MinLength(6, { message: "Nomor resi minimal 6 karakter" }) @MaxLength(60) trackingNumber: string;
}
class CancelDto {
  @IsString() @MinLength(5) @MaxLength(300) reason: string;
}
class ReplyDto {
  @IsString() @MinLength(2) @MaxLength(1000) reply: string;
}
class ProductsQuery {
  @IsOptional() @IsIn(["DRAFT", "ACTIVE", "ARCHIVED", "BLOCKED"]) status?: string;
}

@ApiTags("seller")
@ApiBearerAuth()
@Controller("seller")
export class SellerController {
  constructor(private readonly seller: SellerService) {}

  @Post("store")
  @ApiOperation({ summary: "Buka toko" })
  openStore(@CurrentUser() user: AuthUser, @Body() dto: StoreDto) {
    return this.seller.openStore(user, dto);
  }

  @Get("store")
  store(@CurrentUser() user: AuthUser) {
    return this.seller.store(user);
  }

  @Patch("store")
  updateStore(@CurrentUser() user: AuthUser, @Body() dto: UpdateStoreDto) {
    return this.seller.updateStore(user, dto);
  }

  @Get("dashboard")
  dashboard(@CurrentUser() user: AuthUser) {
    return this.seller.dashboard(user);
  }

  @Get("products")
  products(@CurrentUser() user: AuthUser, @Query() query: ProductsQuery) {
    return this.seller.products(user, query.status);
  }

  @Post("products")
  createProduct(@CurrentUser() user: AuthUser, @Body() dto: ProductDto) {
    return this.seller.createProduct(user, dto);
  }

  @Get("products/:id")
  product(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.seller.product(user, id);
  }

  @Patch("products/:id")
  updateProduct(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: ProductDto) {
    return this.seller.updateProduct(user, id, dto);
  }

  @Post("products/:id/images")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FilesInterceptor("images", 6, { limits: { fileSize: 3 * 1024 * 1024 } }))
  addImages(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @UploadedFiles() files: { mimetype: string; size: number; buffer: Buffer }[] = [],
  ) {
    return this.seller.addImages(user, id, files);
  }

  @Post("products/:id/images/:imageId/cover")
  @HttpCode(200)
  cover(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @Param("imageId", ParseUUIDPipe) imageId: string) {
    return this.seller.coverImage(user, id, imageId);
  }

  @Delete("products/:id/images/:imageId")
  removeImage(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @Param("imageId", ParseUUIDPipe) imageId: string) {
    return this.seller.removeImage(user, id, imageId);
  }

  @Get("orders")
  orders(@CurrentUser() user: AuthUser, @Query() query: OrdersQuery) {
    return this.seller.orders(user, query.status ? STATUS_FILTER[query.status] : null);
  }

  @Get("orders/:id")
  order(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.seller.order(user, id);
  }

  @Post("orders/:id/process")
  @HttpCode(200)
  process(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.seller.process(user, id);
  }

  @Post("orders/:id/ship")
  @HttpCode(200)
  ship(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: ShipDto) {
    return this.seller.ship(user, id, dto.trackingNumber);
  }

  @Post("orders/:id/cancel")
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: CancelDto) {
    return this.seller.cancel(user, id, dto.reason);
  }

  @Get("reviews")
  reviews(@CurrentUser() user: AuthUser) {
    return this.seller.reviews(user);
  }

  @Post("reviews/:id/reply")
  @HttpCode(200)
  reply(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: ReplyDto) {
    return this.seller.reply(user, id, dto.reply);
  }
}
