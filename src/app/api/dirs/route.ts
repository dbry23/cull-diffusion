import { NextResponse } from "next/server";
import { getSourceDir } from "@/lib/env";
import { listSubdirs } from "@/lib/fs";

export async function GET() {
  try {
    const sourceDir = getSourceDir();
    const dirs = listSubdirs(sourceDir);
    return NextResponse.json({ dirs });
  } catch (error) {
    return NextResponse.json(
      { error: "Could not read source directory" },
      { status: 500 }
    );
  }
}
