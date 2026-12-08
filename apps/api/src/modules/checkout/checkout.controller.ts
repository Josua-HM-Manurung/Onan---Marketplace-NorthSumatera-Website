import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { IsInt, IsObject, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from "class-validator";
import { CurrentUser, type AuthUser } from "../auth/auth.types";
import { CheckoutService } from "./checkout.service";

class QuoteDto {
  @IsOptional() @IsUUID() addressId?: string;
  @IsOptional() @IsString() @MaxLength(30) voucherCode?: string;
  @IsOptional() @IsObject() shipping?: Record<string, string>;
  @IsOptional() @IsObject() notes?: Record<string, string>;
}

class PlaceDto extends QuoteDto {
  @IsUUID() declare addressId: string;
}

class BuyNowDto {
  @IsUUID() variantId: string;
  @IsInt() @Min(1) @Max(999) quantity: number;
}

@ApiTags("checkout")
@ApiBearerAuth()
@Controller("checkout")
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @Post("quote")
  @HttpCode(200)
  @ApiOperation({ summary: "Ringkasan checkout: ongkir per toko, voucher, total" })
  async quote(@CurrentUser() user: AuthUser, @Body() dto: QuoteDto) {
    const { _voucher, ...quote } = await this.checkout.quote(user, dto);
    void _voucher;
    return quote;
  }

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: "Buat pesanan dan tagihan pembayaran" })
  place(@CurrentUser() user: AuthUser, @Body() dto: PlaceDto) {
    return this.checkout.place(user, dto);
  }

  @Post("buy-now")
  @HttpCode(200)
  buyNow(@CurrentUser() user: AuthUser, @Body() dto: BuyNowDto) {
    return this.checkout.buyNow(user, dto.variantId, dto.quantity);
  }
}
