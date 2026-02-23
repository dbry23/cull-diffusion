"use client";

import { ImageEntry } from "@/lib/fs";
import ImageTile from "./ImageTile";

interface GalleryGridProps {
  subdir: string;
  images: ImageEntry[];
  selected: Set<string>;
  onToggle: (filename: string) => void;
  onOpenLightbox: (index: number) => void;
}

export default function GalleryGrid({
  subdir,
  images,
  selected,
  onToggle,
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
          isSelected={selected.has(image.filename)}
          onToggle={() => onToggle(image.filename)}
          onOpenLightbox={() => onOpenLightbox(index)}
        />
      ))}
    </div>
  );
}
