import { getSourceDir } from "@/lib/env";
import { isSafeSegment, safeJoin, listImages, readActionsFile, ImageEntry, type Action } from "@/lib/fs";
import { notFound } from "next/navigation";
import Link from "next/link";
import GalleryClientShell from "@/components/GalleryClientShell";
import fs from "fs";

export const dynamic = "force-dynamic";

export default async function GalleryPage({
  params,
}: {
  params: Promise<{ subdir: string }>;
}) {
  const { subdir } = await params;

  if (!isSafeSegment(subdir)) {
    notFound();
  }

  let images: ImageEntry[] = [];
  let completedActions: Record<string, Action> = {};
  let error: string | null = null;

  try {
    const sourceDir = getSourceDir();
    const subdirPath = safeJoin(sourceDir, subdir);

    if (!fs.existsSync(subdirPath) || !fs.statSync(subdirPath).isDirectory()) {
      notFound();
    }

    images = listImages(subdirPath);
    completedActions = readActionsFile(subdirPath);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "NEXT_NOT_FOUND") throw e;
    error = e instanceof Error ? e.message : "Could not load images";
  }

  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/"
          className="text-gray-500 hover:text-gray-700 flex items-center gap-1"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back
        </Link>
        <h1 className="text-xl font-semibold">{decodeURIComponent(subdir)}</h1>
      </div>

      {error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
          {error}
        </div>
      ) : (
        <GalleryClientShell subdir={subdir} images={images} completedActions={completedActions} />
      )}
    </main>
  );
}
