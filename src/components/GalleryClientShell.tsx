"use client";

import { useState, useCallback, useMemo } from "react";
import { ImageEntry, type Action } from "@/lib/fs";
import GalleryGrid from "./GalleryGrid";
import Lightbox from "./Lightbox";
import SaveButton from "./SaveButton";
import SaveModal from "./SaveModal";
import Toast from "./Toast";

interface GalleryClientShellProps {
  subdir: string;
  images: ImageEntry[];
  completedActions: Record<string, Action>;
}

export default function GalleryClientShell({
  subdir,
  images,
  completedActions: initialCompleted,
}: GalleryClientShellProps) {
  // pending: set by user, not yet applied
  const [pending, setPending] = useState<Map<string, Action>>(new Map());
  // completed: loaded from actions.txt (read-only — cannot be changed)
  const [completed, setCompleted] = useState<Map<string, Action>>(
    () => new Map(Object.entries(initialCompleted))
  );

  const [isReversed, setIsReversed] = useState(false);
  const displayedImages = useMemo(
    () => (isReversed ? [...images].reverse() : images),
    [images, isReversed]
  );

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const handleSetAction = useCallback(
    (filename: string, action: Action) => {
      if (completed.has(filename)) return; // completed actions are read-only
      setPending((prev) => {
        const next = new Map(prev);
        if (next.get(filename) === action) {
          next.delete(filename); // toggle off
        } else {
          next.set(filename, action);
        }
        return next;
      });
    },
    [completed]
  );

  const handleOpenLightbox = useCallback((index: number) => {
    setLightboxIndex(index);
  }, []);

  const handlePrev = useCallback(() => {
    setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
  }, []);

  const handleNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev !== null && prev < displayedImages.length - 1 ? prev + 1 : prev
    );
  }, [displayedImages.length]);

  const handleCloseLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const handleApply = useCallback(
    async (folderName: string | null) => {
      setIsSubmitting(true);
      try {
        const res = await fetch("/api/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subdir,
            actions: Object.fromEntries(pending),
            destFolder: folderName,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Apply failed");

        // Move all pending actions into completed (now read-only)
        setCompleted((prev) => {
          const next = new Map(prev);
          for (const [f, a] of pending) next.set(f, a);
          return next;
        });
        setPending(new Map());
        setApplyModalOpen(false);

        const parts: string[] = [];
        if (data.saved > 0) parts.push(`${data.saved} saved`);
        if (data.redone > 0) parts.push(`${data.redone} redo`);
        if (data.deleted > 0) parts.push(`${data.deleted} deleted`);
        setToast({ message: `Applied: ${parts.join(", ")}`, type: "success" });
      } catch (e) {
        setToast({
          message: e instanceof Error ? e.message : "Apply failed",
          type: "error",
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [subdir, pending]
  );

  const dismissToast = useCallback(() => setToast(null), []);

  const pendingCounts = { save: 0, redo: 0, delete: 0 };
  for (const action of pending.values()) pendingCounts[action]++;

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setIsReversed(!isReversed)}
          className="px-3 py-1 text-sm font-medium rounded-lg border border-gray-300 hover:bg-gray-100 transition"
          title={isReversed ? "Sort normal" : "Sort reversed"}
        >
          {isReversed ? "↑ Normal" : "↓ Reverse"}
        </button>
      </div>

      <GalleryGrid
        subdir={subdir}
        images={displayedImages}
        pending={pending}
        completed={completed}
        onSetAction={handleSetAction}
        onOpenLightbox={handleOpenLightbox}
      />

      <SaveButton count={pending.size} onClick={() => setApplyModalOpen(true)} />

      {lightboxIndex !== null && (
        <Lightbox
          subdir={subdir}
          images={displayedImages}
          currentIndex={lightboxIndex}
          pendingAction={pending.get(displayedImages[lightboxIndex].filename) ?? null}
          completedAction={completed.get(displayedImages[lightboxIndex].filename) ?? null}
          onSetAction={(action) => handleSetAction(displayedImages[lightboxIndex].filename, action)}
          onClose={handleCloseLightbox}
          onPrev={handlePrev}
          onNext={handleNext}
        />
      )}

      {applyModalOpen && (
        <SaveModal
          pendingCounts={pendingCounts}
          onSubmit={handleApply}
          onClose={() => setApplyModalOpen(false)}
          isSubmitting={isSubmitting}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDismiss={dismissToast}
        />
      )}
    </>
  );
}
