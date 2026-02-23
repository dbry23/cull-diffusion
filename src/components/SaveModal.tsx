"use client";

import { useState, useEffect } from "react";

interface SaveModalProps {
  onSubmit: (folderName: string) => Promise<void>;
  onClose: () => void;
  isSubmitting: boolean;
}

export default function SaveModal({ onSubmit, onClose, isSubmitting }: SaveModalProps) {
  const [existingFolders, setExistingFolders] = useState<string[]>([]);
  const [loadingFolders, setLoadingFolders] = useState(true);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");

  useEffect(() => {
    fetch("/api/dest-dirs")
      .then((r) => r.json())
      .then((data) => setExistingFolders(data.dirs ?? []))
      .catch(() => setExistingFolders([]))
      .finally(() => setLoadingFolders(false));
  }, []);

  const effectiveFolderName = newFolderName.trim() || selectedFolder;

  function handlePickExisting(name: string) {
    setSelectedFolder(name);
    setNewFolderName("");
  }

  function handleNewFolderChange(value: string) {
    setNewFolderName(value);
    if (value.trim()) setSelectedFolder(null);
  }

  async function handleSubmit() {
    if (!effectiveFolderName) return;
    await onSubmit(effectiveFolderName);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-4 pb-4 sm:pb-0">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold">Copy to folder</h2>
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
          {/* Existing folders */}
          <div>
            <p className="text-sm font-medium text-gray-600 mb-2">Existing folders</p>
            {loadingFolders ? (
              <p className="text-sm text-gray-400">Loading...</p>
            ) : existingFolders.length === 0 ? (
              <p className="text-sm text-gray-400">No existing folders.</p>
            ) : (
              <div className="space-y-1 max-h-48 overflow-y-auto">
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
            )}
          </div>

          {/* New folder */}
          <div>
            <label className="text-sm font-medium text-gray-600 block mb-2">
              Or create new folder
            </label>
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => handleNewFolderChange(e.target.value)}
              placeholder="Folder name"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isSubmitting}
            />
          </div>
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
            disabled={!effectiveFolderName || isSubmitting}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Copying..." : "Copy images"}
          </button>
        </div>
      </div>
    </div>
  );
}
