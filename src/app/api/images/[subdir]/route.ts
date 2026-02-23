import { NextRequest, NextResponse } from "next/server";
import { getSourceDir } from "@/lib/env";
import { isSafeSegment, safeJoin, listImages } from "@/lib/fs";
import fs from "fs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ subdir: string }> }
) {
  const { subdir } = await params;

  if (!isSafeSegment(subdir)) {
    return NextResponse.json({ error: "Invalid subdirectory" }, { status: 400 });
  }

  try {
    const sourceDir = getSourceDir();
    const subdirPath = safeJoin(sourceDir, subdir);

    if (!fs.existsSync(subdirPath) || !fs.statSync(subdirPath).isDirectory()) {
      return NextResponse.json({ error: "Subdirectory not found" }, { status: 404 });
    }

    const images = listImages(subdirPath);
    return NextResponse.json({ subdir, images });
  } catch (error) {
    return NextResponse.json(
      { error: "Could not read subdirectory" },
      { status: 500 }
    );
  }
}
