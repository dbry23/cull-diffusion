import { NextRequest, NextResponse } from "next/server";
import { getSourceDir, getDestDir } from "@/lib/env";
import {
  isSafeSegment,
  safeJoin,
  isImageFile,
  readActionsFile,
  writeActionsFile,
  moveToTrash,
  type Action,
} from "@/lib/fs";
import fs from "fs";
import path from "path";

const VALID_ACTIONS = new Set(["save", "redo", "delete"]);

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { subdir, actions, destFolder } = body as {
    subdir?: unknown;
    actions?: unknown;
    destFolder?: unknown;
  };

  if (typeof subdir !== "string" || typeof actions !== "object" || actions === null) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  if (!isSafeSegment(subdir)) {
    return NextResponse.json({ error: "Invalid subdirectory" }, { status: 400 });
  }

  // Validate all filenames and action values
  const validActions: Record<string, Action> = {};
  for (const [filename, action] of Object.entries(actions as Record<string, unknown>)) {
    if (!isSafeSegment(filename) || !isImageFile(filename)) {
      return NextResponse.json({ error: `Invalid filename: ${filename}` }, { status: 400 });
    }
    if (!VALID_ACTIONS.has(action as string)) {
      return NextResponse.json({ error: `Invalid action: ${action}` }, { status: 400 });
    }
    validActions[filename] = action as Action;
  }

  if (Object.keys(validActions).length === 0) {
    return NextResponse.json({ error: "No actions provided" }, { status: 400 });
  }

  const hasCopy = Object.values(validActions).some((a) => a === "save" || a === "redo");

  if (hasCopy) {
    if (typeof destFolder !== "string" || !isSafeSegment(destFolder)) {
      return NextResponse.json(
        { error: "A valid destination folder is required for save/redo actions" },
        { status: 400 }
      );
    }
  }

  try {
    const sourceDir = getSourceDir();
    const destDir = getDestDir();
    const subdirPath = safeJoin(sourceDir, subdir);

    const savePath = hasCopy ? safeJoin(destDir, destFolder as string) : null;
    const redoPath = hasCopy ? path.join(savePath!, "redo") : null;

    if (savePath) fs.mkdirSync(savePath, { recursive: true });
    if (redoPath) fs.mkdirSync(redoPath, { recursive: true });

    let saved = 0;
    let redone = 0;
    let deleted = 0;

    for (const [filename, action] of Object.entries(validActions)) {
      const src = safeJoin(subdirPath, filename);
      if (!fs.existsSync(src)) continue;

      if (action === "save" && savePath) {
        fs.copyFileSync(src, path.join(savePath, filename));
        saved++;
      } else if (action === "redo" && redoPath) {
        fs.copyFileSync(src, path.join(redoPath, filename));
        redone++;
      } else if (action === "delete") {
        moveToTrash(src);
        deleted++;
      }
    }

    // Merge newly performed actions into the existing actions.txt
    const existing = readActionsFile(subdirPath);
    writeActionsFile(subdirPath, { ...existing, ...validActions });

    return NextResponse.json({ saved, redone, deleted });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: "Failed to apply actions", detail }, { status: 500 });
  }
}
