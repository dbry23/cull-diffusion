import { NextRequest } from "next/server";
import { getSourceDir } from "@/lib/env";
import { isSafeSegment, safeJoin, isImageFile } from "@/lib/fs";
import { getThumbnail } from "@/lib/thumbnail";
import fs from "fs";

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

    const buffer = await getThumbnail(absolutePath);

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Thumbnail generation failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
