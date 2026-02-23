"use client";

import { useEffect, useRef } from "react";
import { ImageEntry } from "@/lib/fs";

interface LightboxProps {
  subdir: string;
  images: ImageEntry[];
  currentIndex: number;
  isSelected: boolean;
  onToggle: () => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export default function Lightbox({
  subdir,
  images,
  currentIndex,
  isSelected,
  onToggle,
  onClose,
  onPrev,
  onNext,
}: LightboxProps) {
  const touchStartX = useRef<number | null>(null);
  const current = images[currentIndex];
  const imageSrc = `/api/image?path=${encodeURIComponent(subdir)}/${encodeURIComponent(current.filename)}`;

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") onPrev();
      else if (e.key === "ArrowRight") onNext();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onPrev, onNext]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex items-center justify-center"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        if (delta > 50) onPrev();
        else if (delta < -50) onNext();
        touchStartX.current = null;
      }}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 text-white/80 hover:text-white transition-colors"
        aria-label="Close"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      {/* Counter */}
      <div className="absolute top-4 left-4 text-white/70 text-sm font-medium">
        {currentIndex + 1} / {images.length}
      </div>

      {/* Prev button */}
      <button
        onClick={onPrev}
        disabled={currentIndex === 0}
        className="absolute left-2 top-1/2 -translate-y-1/2 z-10 p-3 text-white/70 hover:text-white transition-colors disabled:opacity-20"
        aria-label="Previous image"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>

      {/* Image */}
      <img
        src={imageSrc}
        alt={current.filename}
        className="max-w-full max-h-full object-contain select-none"
        draggable={false}
      />

      {/* Next button */}
      <button
        onClick={onNext}
        disabled={currentIndex === images.length - 1}
        className="absolute right-2 top-1/2 -translate-y-1/2 z-10 p-3 text-white/70 hover:text-white transition-colors disabled:opacity-20"
        aria-label="Next image"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>

      {/* Bottom bar: checkbox toggle + filename */}
      <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-3 px-4">
        <button
          onClick={onToggle}
          aria-label={isSelected ? "Uncheck image" : "Check image"}
          className="shrink-0"
        >
          <div
            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-colors shadow ${
              isSelected
                ? "bg-blue-500 border-blue-500"
                : "bg-white/20 border-white/60 hover:border-white"
            }`}
          >
            {isSelected && (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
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
        </button>
        <span className="text-white/60 text-xs truncate">{current.filename}</span>
      </div>
    </div>
  );
}
