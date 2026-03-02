"use client";

interface SaveButtonProps {
  count: number;
  onClick: () => void;
}

export default function SaveButton({ count, onClick }: SaveButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={count === 0}
      className="fixed bottom-6 right-6 z-40 px-5 py-3 rounded-full bg-blue-600 text-white font-semibold shadow-lg hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
    >
      Apply ({count})
    </button>
  );
}
