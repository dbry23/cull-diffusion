import { NextResponse } from "next/server";
import { getDestDir } from "@/lib/env";
import { listSubdirs } from "@/lib/fs";
import fs from "fs";

export async function GET() {
  try {
    const destDir = getDestDir();

    if (!fs.existsSync(destDir)) {
      return NextResponse.json({ dirs: [] });
    }

    const dirs = listSubdirs(destDir);
    return NextResponse.json({ dirs });
  } catch (error) {
    return NextResponse.json(
      { error: "Could not read destination directory" },
      { status: 500 }
    );
  }
}
