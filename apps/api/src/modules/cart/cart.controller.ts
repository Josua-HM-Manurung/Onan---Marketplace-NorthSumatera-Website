import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsBoolean, IsInt, IsOptional, IsUUID, Max, Min } from "class-validator";
import { CurrentUser, type AuthUser } from "../auth/auth.types";
import { CartService } from "./cart.service";

class AddDto {
  @IsUUID() variantId: string;
  @IsInt() @Min(1) @Max(999) quantity: number;
}
class UpdateDto {
  @IsOptional() @IsInt() @Min(1) @Max(999) quantity?: number;
  @IsOptional() @IsBoolean() selected?: boolean;
}
class SelectDto {
  @IsBoolean() selected: boolean;
  @IsOptional() @IsUUID() storeId?: string;
}

@ApiTags("cart")
@ApiBearerAuth()
@Controller("cart")
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.cart.get(user);
  }

  @Post()
  add(@CurrentUser() user: AuthUser, @Body() dto: AddDto) {
    return this.cart.add(user, dto.variantId, dto.quantity);
  }

  @Post("select")
  select(@CurrentUser() user: AuthUser, @Body() dto: SelectDto) {
    return this.cart.selectAll(user, dto.selected, dto.storeId);
  }

  @Patch(":variantId")
  update(@CurrentUser() user: AuthUser, @Param("variantId", ParseUUIDPipe) variantId: string, @Body() dto: UpdateDto) {
    return this.cart.update(user, variantId, dto);
  }

  @Delete(":variantId")
  remove(@CurrentUser() user: AuthUser, @Param("variantId", ParseUUIDPipe) variantId: string) {
    return this.cart.remove(user, variantId);
  }
}
