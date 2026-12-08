import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { CurrentUser, type AuthUser } from "../auth/auth.types";
import { OrdersService, STATUS_FILTER } from "./orders.service";

class ListQuery {
  @IsOptional() @IsIn(Object.keys(STATUS_FILTER)) status?: string;
}
class ReviewDto {
  @IsInt() @Min(1) @Max(5) rating: number;
  @IsOptional() @IsString() @MaxLength(1000) body?: string;
}

@ApiTags("orders")
@ApiBearerAuth()
@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ListQuery) {
    return this.orders.list(user, query.status);
  }

  @Get(":id")
  detail(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.orders.detail(user, id);
  }

  @Post(":id/complete")
  @HttpCode(200)
  complete(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.orders.complete(user, id);
  }

  @Post(":id/items/:itemId/review")
  review(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Param("itemId", ParseUUIDPipe) itemId: string,
    @Body() dto: ReviewDto,
  ) {
    return this.orders.review(user, id, itemId, dto.rating, dto.body);
  }
}
