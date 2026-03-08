import { NextRequest } from "next/server";
import path from "path";
import fs from "fs";
import { getSourceDir } from "@/lib/env";
import { isSafeSegment, safeJoin } from "@/lib/fs";
import { extractSDMetadata } from "@/lib/sd-metadata";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const filePath = searchParams.get("path");

  if (!filePath) {
    return Response.json({ error: "Missing path parameter" }, { status: 400 });
  }

  const parts = filePath.split("/");
  if (parts.length !== 2 || !isSafeSegment(parts[0]) || !isSafeSegment(parts[1])) {
    return Response.json({ error: "Invalid path" }, { status: 400 });
  }

  if (path.extname(parts[1]).toLowerCase() !== ".png") {
    return Response.json({ parameters: null, model: null, modelHash: null });
  }

  try {
    const sourceDir = getSourceDir();
    const absolutePath = safeJoin(sourceDir, parts[0], parts[1]);

    if (!fs.existsSync(absolutePath)) {
      return Response.json({ error: "Image not found" }, { status: 404 });
    }

    return Response.json(extractSDMetadata(absolutePath));
  } catch {
    return Response.json({ error: "Could not read metadata" }, { status: 500 });
  }
}
