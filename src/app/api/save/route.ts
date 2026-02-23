import { NextRequest, NextResponse } from "next/server";
import { getSourceDir, getDestDir } from "@/lib/env";
import { isSafeSegment, safeJoin, isImageFile } from "@/lib/fs";
import fs from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { subdir, filenames, destFolder } = body as {
    subdir?: unknown;
    filenames?: unknown;
    destFolder?: unknown;
  };

  if (
    typeof subdir !== "string" ||
    typeof destFolder !== "string" ||
    !Array.isArray(filenames)
  ) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  if (!isSafeSegment(subdir)) {
    return NextResponse.json({ error: "Invalid subdirectory" }, { status: 400 });
  }

  if (!isSafeSegment(destFolder)) {
    return NextResponse.json({ error: "Invalid destination folder name" }, { status: 400 });
  }

  if (filenames.length === 0) {
    return NextResponse.json({ error: "No files selected" }, { status: 400 });
  }

  for (const filename of filenames) {
    if (
      typeof filename !== "string" ||
      !isSafeSegment(filename) ||
      !isImageFile(filename)
    ) {
      return NextResponse.json(
        { error: `Invalid filename: ${filename}` },
        { status: 400 }
      );
    }
  }

  try {
    const sourceDir = getSourceDir();
    const destDir = getDestDir();
    const sourcePath = safeJoin(sourceDir, subdir);
    const destPath = safeJoin(destDir, destFolder);

    fs.mkdirSync(destPath, { recursive: true });

    let copied = 0;
    for (const filename of filenames as string[]) {
      const src = safeJoin(sourcePath, filename);
      const dest = path.join(destPath, filename);

      if (!fs.existsSync(src)) continue;

      fs.copyFileSync(src, dest);
      copied++;
    }

    return NextResponse.json({ copied, destPath });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to copy files", detail },
      { status: 500 }
    );
  }
}
