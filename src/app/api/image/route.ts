import { NextRequest } from "next/server";
import { getSourceDir } from "@/lib/env";
import { isSafeSegment, safeJoin, isImageFile } from "@/lib/fs";
import { createReadStream } from "fs";
import { Readable } from "stream";
import fs from "fs";
import path from "path";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const filePath = searchParams.get("path");

  if (!filePath) {
    return new Response(JSON.stringify({ error: "Missing path parameter" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const parts = filePath.split("/");
  if (parts.length !== 2 || !isSafeSegment(parts[0]) || !isSafeSegment(parts[1])) {
    return new Response(JSON.stringify({ error: "Invalid path" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!isImageFile(parts[1])) {
    return new Response(JSON.stringify({ error: "Not an image file" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const sourceDir = getSourceDir();
    const absolutePath = safeJoin(sourceDir, parts[0], parts[1]);

    if (!fs.existsSync(absolutePath)) {
      return new Response(JSON.stringify({ error: "Image not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const ext = path.extname(parts[1]).toLowerCase();
    const contentType = ext === ".png" ? "image/png" : "image/jpeg";

    const nodeStream = createReadStream(absolutePath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    return new Response(webStream, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Could not serve image" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
