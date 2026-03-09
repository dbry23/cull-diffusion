import fs from "fs";
import path from "path";
import os from "os";
import { spawnSync } from "child_process";

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png"]);

export type Action = "save" | "redo" | "delete";

const VALID_ACTIONS = new Set<Action>(["save", "redo", "delete"]);
const ACTIONS_FILENAME = "actions.txt";

export function isSafeSegment(segment: string): boolean {
  return (
    segment.length > 0 &&
    !segment.includes("/") &&
    !segment.includes("\\") &&
    !segment.includes("..") &&
    !segment.startsWith(".")
  );
}

export function safeJoin(base: string, ...segments: string[]): string {
  const resolved = path.resolve(base, ...segments);
  const resolvedBase = path.resolve(base);
  if (!resolved.startsWith(resolvedBase + path.sep) && resolved !== resolvedBase) {
    throw new Error("Path traversal detected");
  }
  return resolved;
}

export function listSubdirs(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort((a, b) => b.localeCompare(a));
}

export interface ImageEntry {
  filename: string;
  mtime: number;
}

export function listImages(dir: string): ImageEntry[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries
    .filter((e) => {
      return e.isFile() && isImageFile(e.name);
    })
    .map((e) => {
      const stat = fs.statSync(path.join(dir, e.name));
      return { filename: e.name, mtime: stat.mtimeMs };
    })
    .sort((a, b) => a.filename.localeCompare(b.filename));
}

export function isImageFile(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  return IMAGE_EXTENSIONS.has(ext);
}

export function readActionsFile(subdirPath: string): Record<string, Action> {
  const filePath = path.join(subdirPath, ACTIONS_FILENAME);
  if (!fs.existsSync(filePath)) return {};

  const content = fs.readFileSync(filePath, "utf-8");
  const result: Record<string, Action> = {};

  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.lastIndexOf(": ");
    if (colonIdx === -1) continue;
    const filename = trimmed.slice(0, colonIdx);
    const action = trimmed.slice(colonIdx + 2) as Action;
    if (VALID_ACTIONS.has(action)) {
      result[filename] = action;
    }
  }

  return result;
}

export function writeActionsFile(
  subdirPath: string,
  actions: Record<string, Action>
): void {
  const filePath = path.join(subdirPath, ACTIONS_FILENAME);
  const entries = Object.entries(actions);
  if (entries.length === 0) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    return;
  }
  const lines = entries.map(([filename, action]) => `${filename}: ${action}`);
  fs.writeFileSync(filePath, lines.join("\n") + "\n", "utf-8");
}

export function moveToTrash(filePath: string): void {
  const platform = os.platform();

  if (platform === "win32") {
    const result = spawnSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        "Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($env:FILE_PATH, 'OnlyErrorDialogs', 'SendToRecycleBin')",
      ],
      { env: { ...process.env, FILE_PATH: filePath } }
    );
    if (result.status !== 0) {
      throw new Error(`Failed to move file to Recycle Bin: ${result.stderr?.toString()}`);
    }
    return;
  }

  const filename = path.basename(filePath);
  const ext = path.extname(filename);
  const base = path.basename(filename, ext);

  let trashFilesDir: string;
  if (platform === "darwin") {
    trashFilesDir = path.join(os.homedir(), ".Trash");
  } else {
    // Linux: XDG trash spec
    trashFilesDir = path.join(os.homedir(), ".local", "share", "Trash", "files");
    fs.mkdirSync(trashFilesDir, { recursive: true });
    fs.mkdirSync(path.join(os.homedir(), ".local", "share", "Trash", "info"), { recursive: true });
  }

  let destFilename = filename;
  let destPath = path.join(trashFilesDir, destFilename);
  let n = 2;
  while (fs.existsSync(destPath)) {
    destFilename = `${base} ${n}${ext}`;
    destPath = path.join(trashFilesDir, destFilename);
    n++;
  }

  if (platform !== "darwin") {
    // Write XDG .trashinfo file
    const infoDir = path.join(os.homedir(), ".local", "share", "Trash", "info");
    const deletionDate = new Date().toISOString().replace(/\.\d{3}Z$/, "");
    fs.writeFileSync(
      path.join(infoDir, `${destFilename}.trashinfo`),
      `[Trash Info]\nPath=${filePath}\nDeletionDate=${deletionDate}\n`,
      "utf-8"
    );
  }

  try {
    fs.renameSync(filePath, destPath);
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "EXDEV") {
      // Cross-device move (source and trash on different filesystems)
      fs.copyFileSync(filePath, destPath);
      fs.unlinkSync(filePath);
    } else {
      throw err;
    }
  }
}
