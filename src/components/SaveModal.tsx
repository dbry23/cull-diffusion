"use client";

import { useState, useEffect } from "react";

interface PendingCounts {
  save: number;
  redo: number;
  delete: number;
}

interface SaveModalProps {
  pendingCounts: PendingCounts;
  onSubmit: (folderName: string | null) => Promise<void>;
  onClose: () => void;
  isSubmitting: boolean;
}

export default function SaveModal({
  pendingCounts,
  onSubmit,
  onClose,
  isSubmitting,
}: SaveModalProps) {
  const needsFolder = pendingCounts.save > 0 || pendingCounts.redo > 0;

  const [existingFolders, setExistingFolders] = useState<string[]>([]);
  const [loadingFolders, setLoadingFolders] = useState(needsFolder);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");

  useEffect(() => {
    if (!needsFolder) return;
    fetch("/api/dest-dirs")
      .then((r) => r.json())
      .then((data) => setExistingFolders(data.dirs ?? []))
      .catch(() => setExistingFolders([]))
      .finally(() => setLoadingFolders(false));
  }, [needsFolder]);

  const effectiveFolderName = newFolderName.trim() || selectedFolder;
  const canSubmit = !needsFolder || !!effectiveFolderName;

  function handlePickExisting(name: string) {
    setSelectedFolder(name);
    setNewFolderName("");
  }

  function handleNewFolderChange(value: string) {
    setNewFolderName(value);
    if (value.trim()) setSelectedFolder(null);
  }

  async function handleSubmit() {
    if (!canSubmit) return;
    await onSubmit(needsFolder ? effectiveFolderName : null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-4 pb-4 sm:pb-0">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold">Apply actions</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={isSubmitting}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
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
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Summary */}
          <div className="space-y-1">
            {pendingCounts.save > 0 && (
              <p className="text-sm text-gray-600">
                <span className="font-medium text-green-700">{pendingCounts.save} Save</span>
                {needsFolder && " → copied to chosen folder"}
              </p>
            )}
            {pendingCounts.redo > 0 && (
              <p className="text-sm text-gray-600">
                <span className="font-medium text-amber-700">{pendingCounts.redo} Redo</span>
                {needsFolder && " → copied to chosen folder/redo"}
              </p>
            )}
            {pendingCounts.delete > 0 && (
              <p className="text-sm text-gray-600">
                <span className="font-medium text-red-700">{pendingCounts.delete} Delete</span>
                {" → moved to Trash"}
              </p>
            )}
          </div>

          {/* Folder picker — only shown when save/redo actions exist */}
          {needsFolder && (
            <>
              <div className="border-t border-gray-100" />
              <div>
                <p className="text-sm font-medium text-gray-600 mb-2">Destination folder</p>
                {loadingFolders ? (
                  <p className="text-sm text-gray-400">Loading...</p>
                ) : existingFolders.length > 0 ? (
                  <div className="space-y-1 max-h-36 overflow-y-auto mb-3">
                    {existingFolders.map((name) => (
                      <button
                        key={name}
                        onClick={() => handlePickExisting(name)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                          selectedFolder === name && !newFolderName.trim()
                            ? "bg-blue-50 text-blue-700 font-medium"
                            : "hover:bg-gray-50 text-gray-700"
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                ) : null}
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => handleNewFolderChange(e.target.value)}
                  placeholder={existingFolders.length > 0 ? "Or create new folder" : "New folder name"}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={isSubmitting}
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex gap-3">
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit || isSubmitting}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Applying..." : "Apply"}
          </button>
        </div>
      </div>
    </div>
  );
}
