"use client";

import { useEffect, useRef, useState } from "react";
import { ImageEntry, type Action } from "@/lib/fs";

interface LightboxProps {
  subdir: string;
  images: ImageEntry[];
  currentIndex: number;
  pendingAction: Action | null;
  completedAction: Action | null;
  onSetAction: (action: Action) => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 5;

function getPinchDistance(touches: React.TouchList): number {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.sqrt(dx * dx + dy * dy);
}

export default function Lightbox({
  subdir,
  images,
  currentIndex,
  pendingAction,
  completedAction,
  onSetAction,
  onClose,
  onPrev,
  onNext,
}: LightboxProps) {
  const isReadOnly = completedAction !== null;
  const imgRef = useRef<HTMLImageElement>(null);
  const [sdModel, setSdModel] = useState<string | null>(null);

  useEffect(() => {
    setSdModel(null);
    const filename = images[currentIndex].filename;
    if (!filename.toLowerCase().endsWith(".png")) {
      return;
    }
    fetch(`/api/metadata?path=${encodeURIComponent(subdir)}/${encodeURIComponent(filename)}`)
      .then((r) => r.json())
      .then((data) => setSdModel(data.model ?? null))
      .catch(() => setSdModel(null));
  }, [currentIndex, subdir, images]);

  // Transform state kept in refs so updates go directly to the DOM
  // without triggering React re-renders on every touchmove.
  const scaleRef = useRef(1);
  const translateRef = useRef({ x: 0, y: 0 });

  // Touch interaction refs
  const pinchRef = useRef<{ dist: number; scale: number } | null>(null);
  const panRef = useRef<{ startX: number; startY: number; startTx: number; startTy: number } | null>(null);
  const swipeStartXRef = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);

  function applyTransform() {
    if (!imgRef.current) return;
    const { x, y } = translateRef.current;
    imgRef.current.style.transform = `translate(${x}px, ${y}px) scale(${scaleRef.current})`;
  }

  function resetTransform() {
    scaleRef.current = 1;
    translateRef.current = { x: 0, y: 0 };
    applyTransform();
  }

  // Reset zoom whenever the displayed image changes
  useEffect(() => {
    resetTransform();
  }, [currentIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // Body scroll lock
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") onPrev();
      else if (e.key === "ArrowRight") onNext();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onPrev, onNext]);

  function handleTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      // Begin pinch — record starting distance and current scale
      pinchRef.current = {
        dist: getPinchDistance(e.touches),
        scale: scaleRef.current,
      };
      swipeStartXRef.current = null;
      panRef.current = null;
    } else if (e.touches.length === 1) {
      pinchRef.current = null;
      const touch = e.touches[0];
      swipeStartXRef.current = touch.clientX;
      panRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTx: translateRef.current.x,
        startTy: translateRef.current.y,
      };

      // Double-tap → reset zoom
      const now = Date.now();
      if (now - lastTapRef.current < 300) {
        resetTransform();
        lastTapRef.current = 0;
      } else {
        lastTapRef.current = now;
      }
    }
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchRef.current) {
      // Pinch to zoom
      const newDist = getPinchDistance(e.touches);
      scaleRef.current = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, pinchRef.current.scale * (newDist / pinchRef.current.dist))
      );
      applyTransform();
    } else if (e.touches.length === 1 && scaleRef.current > 1 && panRef.current) {
      // Pan while zoomed in
      const touch = e.touches[0];
      translateRef.current = {
        x: panRef.current.startTx + touch.clientX - panRef.current.startX,
        y: panRef.current.startTy + touch.clientY - panRef.current.startY,
      };
      applyTransform();
    }
  }

  function handleTouchEnd(e: React.TouchEvent) {
    // One finger lifted during a pinch — transition remaining finger to pan mode
    if (e.touches.length === 1 && pinchRef.current) {
      pinchRef.current = null;
      const touch = e.touches[0];
      panRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTx: translateRef.current.x,
        startTy: translateRef.current.y,
      };
      swipeStartXRef.current = touch.clientX;
      return;
    }

    // All fingers lifted
    if (e.touches.length === 0) {
      const wasPinch = pinchRef.current !== null;
      pinchRef.current = null;
      panRef.current = null;

      // Snap back if somehow below minimum
      if (scaleRef.current < MIN_SCALE) {
        scaleRef.current = MIN_SCALE;
        translateRef.current = { x: 0, y: 0 };
        applyTransform();
      }

      // Swipe navigation: only when this was a single-finger gesture at 1× zoom
      if (!wasPinch && scaleRef.current === 1 && swipeStartXRef.current !== null) {
        const delta = e.changedTouches[0].clientX - swipeStartXRef.current;
        if (delta > 50) onPrev();
        else if (delta < -50) onNext();
      }

      swipeStartXRef.current = null;
    }
  }

  const current = images[currentIndex];
  const imageSrc = `/api/image?path=${encodeURIComponent(subdir)}/${encodeURIComponent(current.filename)}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex items-center justify-center touch-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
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

      {/* Image — transform applied directly via ref for smooth gesture response */}
      <img
        ref={imgRef}
        src={imageSrc}
        alt={current.filename}
        className="max-w-full max-h-full object-contain select-none"
        style={{ transformOrigin: "center center" }}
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

      {/* Bottom bar: filename + action buttons */}
      <div className="absolute bottom-4 left-0 right-0 flex flex-col items-center gap-2 px-6">
        <span className="text-white/50 text-xs truncate max-w-full">{current.filename}</span>
        {sdModel && (
          <span className="text-white/40 text-xs truncate max-w-full">{sdModel}</span>
        )}

        {isReadOnly ? (
          <div className={`px-4 py-1.5 rounded-full text-white text-sm font-semibold ${
            completedAction === "save"   ? "bg-green-600" :
            completedAction === "redo"   ? "bg-amber-600" :
                                           "bg-red-600"
          }`}>
            {completedAction === "save" ? "Saved" : completedAction === "redo" ? "Redo" : "Deleted"}
          </div>
        ) : (
          <div className="flex gap-2">
            {(["save", "redo", "delete"] as Action[]).map((action) => {
              const isActive = pendingAction === action;
              const colors = {
                save:   isActive ? "bg-green-500 text-white" : "bg-white/15 text-white/70 hover:bg-white/25",
                redo:   isActive ? "bg-amber-500 text-white" : "bg-white/15 text-white/70 hover:bg-white/25",
                delete: isActive ? "bg-red-500 text-white"   : "bg-white/15 text-white/70 hover:bg-white/25",
              };
              return (
                <button
                  key={action}
                  onClick={() => onSetAction(action)}
                  aria-label={action}
                  aria-pressed={isActive}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors capitalize ${colors[action]}`}
                >
                  {action === "delete" ? "Del" : action.charAt(0).toUpperCase() + action.slice(1)}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
