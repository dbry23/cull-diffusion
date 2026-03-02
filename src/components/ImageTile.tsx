"use client";

import { type Action } from "@/lib/fs";

interface ImageTileProps {
  subdir: string;
  filename: string;
  mtime: number;
  pendingAction: Action | null;
  completedAction: Action | null;
  onSetAction: (action: Action) => void;
  onOpenLightbox: () => void;
}

const ACTION_STYLES: Record<Action, { ring: string; badge: string; label: string }> = {
  save:   { ring: "ring-green-500",  badge: "bg-green-500",  label: "Saved"   },
  redo:   { ring: "ring-amber-500",  badge: "bg-amber-500",  label: "Redo"    },
  delete: { ring: "ring-red-500",    badge: "bg-red-500",    label: "Deleted" },
};

function SaveIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function RedoIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 .49-3.32" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  );
}

export default function ImageTile({
  subdir,
  filename,
  mtime,
  pendingAction,
  completedAction,
  onSetAction,
  onOpenLightbox,
}: ImageTileProps) {
  const thumbnailSrc = `/api/thumbnail?path=${encodeURIComponent(subdir)}/${encodeURIComponent(filename)}&v=${mtime}`;
  const activeAction = completedAction ?? pendingAction;
  const isReadOnly = completedAction !== null;

  const ringClass = activeAction ? ACTION_STYLES[activeAction].ring : "";

  return (
    <div className={`relative rounded-lg overflow-hidden group ${activeAction ? `ring-4 ring-offset-1 ${ringClass}` : ""}`}>
      {/* Thumbnail */}
      <div className="aspect-square bg-gray-200 overflow-hidden cursor-pointer">
        <img
          src={thumbnailSrc}
          alt={filename}
          onClick={onOpenLightbox}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>

      {/* Bottom bar: completed badge OR action buttons */}
      {isReadOnly ? (
        <div className={`flex items-center justify-center gap-1 px-2 py-1 ${ACTION_STYLES[completedAction!].badge}`}>
          <span className="text-white text-xs font-semibold">{ACTION_STYLES[completedAction!].label}</span>
        </div>
      ) : (
        <div className="flex" onClick={(e) => e.stopPropagation()}>
          {(["save", "redo", "delete"] as Action[]).map((action) => {
            const isActive = pendingAction === action;
            return (
              <button
                key={action}
                onClick={() => onSetAction(action)}
                className={`flex-1 flex items-center justify-center py-1.5 transition-colors ${
                  isActive
                    ? ACTION_STYLES[action].badge + " text-white"
                    : "bg-gray-100 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
                }`}
                aria-label={action}
                aria-pressed={isActive}
              >
                {action === "save"   && <SaveIcon />}
                {action === "redo"   && <RedoIcon />}
                {action === "delete" && <DeleteIcon />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
