import fs from "fs";
import path from "path";
import os from "os";
import crypto from "crypto";
import sharp from "sharp";

const CACHE_DIR = path.join(os.tmpdir(), "cull-diffusion-thumbs");
let cacheDirReady = false;

function ensureCacheDir(): void {
  if (!cacheDirReady) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    cacheDirReady = true;
  }
}

function getCacheKey(absolutePath: string, mtime: number): string {
  return crypto
    .createHash("sha256")
    .update(`${absolutePath}::${mtime}`)
    .digest("hex");
}

export async function getThumbnail(absolutePath: string): Promise<Buffer> {
  ensureCacheDir();

  const stat = fs.statSync(absolutePath);
  const mtime = stat.mtimeMs;
  const hash = getCacheKey(absolutePath, mtime);
  const cachePath = path.join(CACHE_DIR, `${hash}.jpg`);
  const tmpPath = path.join(CACHE_DIR, `${hash}.tmp`);

  if (fs.existsSync(cachePath)) {
    return fs.readFileSync(cachePath);
  }

  await sharp(absolutePath)
    .rotate()
    .resize({ width: 400, withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .toFile(tmpPath);

  fs.renameSync(tmpPath, cachePath);

  return fs.readFileSync(cachePath);
}
