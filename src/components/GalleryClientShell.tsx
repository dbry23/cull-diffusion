"use client";

import { useState, useCallback } from "react";
import { ImageEntry } from "@/lib/fs";
import GalleryGrid from "./GalleryGrid";
import Lightbox from "./Lightbox";
import SaveButton from "./SaveButton";
import SaveModal from "./SaveModal";
import Toast from "./Toast";

interface GalleryClientShellProps {
  subdir: string;
  images: ImageEntry[];
}

export default function GalleryClientShell({ subdir, images }: GalleryClientShellProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const handleToggle = useCallback((filename: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(filename)) {
        next.delete(filename);
      } else {
        next.add(filename);
      }
      return next;
    });
  }, []);

  const handleOpenLightbox = useCallback((index: number) => {
    setLightboxIndex(index);
  }, []);

  const handlePrev = useCallback(() => {
    setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
  }, []);

  const handleNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev !== null && prev < images.length - 1 ? prev + 1 : prev
    );
  }, [images.length]);

  const handleCloseLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const handleSave = useCallback(
    async (folderName: string) => {
      setIsSubmitting(true);
      try {
        const res = await fetch("/api/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subdir,
            filenames: Array.from(selected),
            destFolder: folderName,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error ?? "Save failed");
        }

        setSaveModalOpen(false);
        setToast({
          message: `Copied ${data.copied} image(s) to "${folderName}"`,
          type: "success",
        });
      } catch (e) {
        setToast({
          message: e instanceof Error ? e.message : "Save failed",
          type: "error",
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [subdir, selected]
  );

  const handleSelectAll = useCallback(() => {
    if (selected.size > 0) {
      setSelected(new Set());
    } else {
      setSelected(new Set(images.map((img) => img.filename)));
    }
  }, [selected.size, images]);

  const dismissToast = useCallback(() => setToast(null), []);

  return (
    <>
      {images.length > 0 && (
        <div className="flex justify-end mb-3">
          <button
            onClick={handleSelectAll}
            className="text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
          >
            {selected.size > 0 ? "Unselect All" : "Select All"}
          </button>
        </div>
      )}
      <GalleryGrid
        subdir={subdir}
        images={images}
        selected={selected}
        onToggle={handleToggle}
        onOpenLightbox={handleOpenLightbox}
      />

      <SaveButton count={selected.size} onClick={() => setSaveModalOpen(true)} />

      {lightboxIndex !== null && (
        <Lightbox
          subdir={subdir}
          images={images}
          currentIndex={lightboxIndex}
          isSelected={selected.has(images[lightboxIndex].filename)}
          onToggle={() => handleToggle(images[lightboxIndex].filename)}
          onClose={handleCloseLightbox}
          onPrev={handlePrev}
          onNext={handleNext}
        />
      )}

      {saveModalOpen && (
        <SaveModal
          onSubmit={handleSave}
          onClose={() => setSaveModalOpen(false)}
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
