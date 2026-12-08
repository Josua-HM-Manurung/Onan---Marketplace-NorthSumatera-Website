import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";

/** Uploaded study material lives on local disk (git-ignored). Override with STORAGE_DIR. */
export const STORAGE_ROOT = resolve(process.env.STORAGE_DIR ?? join(process.cwd(), "storage"));

function safePath(relative: string): string {
  const full = resolve(STORAGE_ROOT, relative);
  if (!full.startsWith(STORAGE_ROOT + sep)) throw new Error("Path penyimpanan tidak valid");
  return full;
}

export async function saveFile(relative: string, data: Buffer): Promise<void> {
  const full = safePath(relative);
  await mkdir(resolve(full, ".."), { recursive: true });
  await writeFile(full, data);
}

export function loadFile(relative: string): Promise<Buffer> {
  return readFile(safePath(relative));
}

export async function deleteFile(relative: string): Promise<void> {
  await rm(safePath(relative), { force: true });
}
