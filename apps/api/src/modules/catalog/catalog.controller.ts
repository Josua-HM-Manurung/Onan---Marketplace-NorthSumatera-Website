import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { Public } from "../auth/auth.types";
import { CatalogService } from "./catalog.service";

class SearchQuery {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsString() @MaxLength(60) category?: string;
  @IsOptional() @IsString() @MaxLength(90) store?: string;
  @IsOptional() @IsString() @MaxLength(80) city?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) minPrice?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) maxPrice?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) rating?: number;
  @IsOptional() @IsIn(["relevan", "terlaris", "terbaru", "termurah", "termahal", "rating"]) sort?: "relevan";
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(500) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(60) pageSize?: number;
}

class ReviewQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) rating?: number;
}

@ApiTags("catalog")
@Public()
@Controller("catalog")
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get("home")
  @ApiOperation({ summary: "Data beranda: kategori, flash sale, terlaris, terbaru, toko pilihan" })
  home() {
    return this.catalog.home();
  }

  @Get("categories")
  categories() {
    return this.catalog.categories();
  }

  @Get("products")
  @ApiOperation({ summary: "Cari produk dengan filter dan urutan" })
  search(@Query() query: SearchQuery) {
    return this.catalog.search(query);
  }

  @Get("products/:slug")
  product(@Param("slug") slug: string) {
    return this.catalog.product(slug);
  }

  @Get("products/:slug/reviews")
  reviews(@Param("slug") slug: string, @Query() query: ReviewQuery) {
    return this.catalog.reviewsBySlug(slug, query.page ?? 1, query.rating);
  }

  @Get("stores/:slug")
  store(@Param("slug") slug: string) {
    return this.catalog.store(slug);
  }
}
