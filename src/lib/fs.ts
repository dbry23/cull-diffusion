import fs from "fs";
import path from "path";
import os from "os";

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
      if (!e.isFile()) return false;
      const ext = path.extname(e.name).toLowerCase();
      return IMAGE_EXTENSIONS.has(ext);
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
  const filename = path.basename(filePath);
  const trashDir = path.join(os.homedir(), ".Trash");
  const ext = path.extname(filename);
  const base = path.basename(filename, ext);

  let destPath = path.join(trashDir, filename);
  let n = 2;
  while (fs.existsSync(destPath)) {
    destPath = path.join(trashDir, `${base} ${n}${ext}`);
    n++;
  }

  fs.renameSync(filePath, destPath);
}
