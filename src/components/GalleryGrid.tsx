"use client";

import { ImageEntry, type Action } from "@/lib/fs";
import ImageTile from "./ImageTile";

interface GalleryGridProps {
  subdir: string;
  images: ImageEntry[];
  pending: Map<string, Action>;
  completed: Map<string, Action>;
  onSetAction: (filename: string, action: Action) => void;
  onOpenLightbox: (index: number) => void;
}

export default function GalleryGrid({
  subdir,
  images,
  pending,
  completed,
  onSetAction,
  onOpenLightbox,
}: GalleryGridProps) {
  if (images.length === 0) {
    return (
      <p className="text-gray-500 text-center py-12">
        No images found in this folder.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
      {images.map((image, index) => (
        <ImageTile
          key={image.filename}
          subdir={subdir}
          filename={image.filename}
          mtime={image.mtime}
          pendingAction={pending.get(image.filename) ?? null}
          completedAction={completed.get(image.filename) ?? null}
          onSetAction={(action) => onSetAction(image.filename, action)}
          onOpenLightbox={() => onOpenLightbox(index)}
        />
      ))}
    </div>
  );
}
