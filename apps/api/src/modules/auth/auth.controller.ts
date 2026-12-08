import { Body, Controller, Get, HttpCode, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from "class-validator";
import { AuthService } from "./auth.service";
import { CurrentUser, Public, type AuthUser } from "./auth.types";

class LoginDto {
  @ApiProperty({ example: "pembeli@onan.local" })
  @IsEmail({}, { message: "Format email tidak valid" })
  email: string;

  @ApiProperty({ example: "horas123" })
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}

const PHONE = /^(\+62|62|0)8[0-9]{7,12}$/;

class RegisterDto extends LoginDto {
  @ApiProperty({ example: "Rina Simanjuntak" })
  @IsString()
  @MinLength(2, { message: "Nama minimal 2 huruf" })
  @MaxLength(120)
  name: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8, { message: "Password minimal 8 karakter" })
  @MaxLength(72)
  declare password: string;

  @ApiPropertyOptional({ example: "081234567890" })
  @IsOptional()
  @Matches(PHONE, { message: "Nomor HP tidak valid (contoh: 081234567890)" })
  phone?: string;
}

class ProfileDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @Matches(PHONE, { message: "Nomor HP tidak valid (contoh: 081234567890)" }) phone?: string;
}

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("register")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: "Daftar akun pembeli (bisa membuka toko kemudian)" })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @Post("login")
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @Get("me")
  @ApiBearerAuth()
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @Patch("me")
  @ApiBearerAuth()
  update(@CurrentUser() user: AuthUser, @Body() dto: ProfileDto) {
    return this.auth.updateProfile(user.id, dto);
  }
}
