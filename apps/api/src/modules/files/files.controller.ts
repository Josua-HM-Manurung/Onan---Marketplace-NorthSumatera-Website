import { Controller, Get, NotFoundException, Param, Res } from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import type { Response } from "express";
import { loadFile } from "../../common/storage";
import { Public } from "../auth/auth.types";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Serves product photos uploaded by sellers (storage/products/<store>/<file>). */
@ApiExcludeController()
@Public()
@Controller("files")
export class FilesController {
  @Get("products/:store/:file")
  async product(@Param("store") store: string, @Param("file") file: string, @Res() res: Response) {
    const ext = file.split(".").pop()?.toLowerCase() ?? "";
    if (!/^[0-9a-f-]{36}$/.test(store) || !/^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/.test(file)) throw new NotFoundException();
    const data = await loadFile(`products/${store}/${file}`).catch(() => {
      throw new NotFoundException();
    });
    res.setHeader("Content-Type", TYPES[ext]);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end(data);
  }
}
