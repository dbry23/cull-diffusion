"use client";

interface ImageTileProps {
  subdir: string;
  filename: string;
  mtime: number;
  isSelected: boolean;
  onToggle: () => void;
  onOpenLightbox: () => void;
}

export default function ImageTile({
  subdir,
  filename,
  mtime,
  isSelected,
  onToggle,
  onOpenLightbox,
}: ImageTileProps) {
  const thumbnailSrc = `/api/thumbnail?path=${encodeURIComponent(subdir)}/${encodeURIComponent(filename)}&v=${mtime}`;

  return (
    <div
      className={`relative rounded-lg overflow-hidden cursor-pointer group ${
        isSelected ? "ring-4 ring-blue-500 ring-offset-1" : ""
      }`}
    >
      <div className="aspect-square bg-gray-200 overflow-hidden">
        <img
          src={thumbnailSrc}
          alt={filename}
          onClick={onOpenLightbox}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>

      <label
        className="absolute top-2 right-2 cursor-pointer"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="checkbox"
          checked={isSelected}
          onChange={onToggle}
          className="sr-only"
        />
        <div
          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors shadow ${
            isSelected
              ? "bg-blue-500 border-blue-500"
              : "bg-white/80 border-gray-400 group-hover:border-blue-400"
          }`}
        >
          {isSelected && (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </div>
      </label>
    </div>
  );
}
