import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { IsIn } from "class-validator";
import { CurrentUser, Public, type AuthUser } from "../auth/auth.types";
import type { MidtransNotification } from "./midtrans";
import { PaymentsService } from "./payments.service";

class SimulateDto {
  @IsIn(["success", "failure"]) result: "success" | "failure";
}

@ApiTags("payments")
@Controller("payments")
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /** Midtrans HTTP notification (set it in the Midtrans dashboard: <API>/api/payments/midtrans/notification). */
  @Public()
  @SkipThrottle()
  @Post("midtrans/notification")
  @HttpCode(200)
  @ApiOperation({ summary: "Webhook notifikasi pembayaran Midtrans" })
  notification(@Body() body: MidtransNotification) {
    return this.payments.notification(body);
  }

  @Get(":id")
  @ApiBearerAuth()
  get(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.payments.get(user, id);
  }

  @Post(":id/pay")
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Mulai pembayaran (mengembalikan URL Midtrans Snap)" })
  pay(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    const origin = (process.env.WEB_ORIGIN ?? "http://localhost:3000").split(",")[0].trim();
    return this.payments.pay(user, id, origin);
  }

  @Post(":id/refresh")
  @HttpCode(200)
  @ApiBearerAuth()
  refresh(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.payments.refresh(user, id);
  }

  @Post(":id/simulate")
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Mode simulasi: tandai berhasil/gagal tanpa gateway" })
  simulate(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: SimulateDto) {
    return this.payments.simulate(user, id, dto.result);
  }

  @Post(":id/cancel")
  @HttpCode(200)
  @ApiBearerAuth()
  cancel(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.payments.cancel(user, id);
  }
}
