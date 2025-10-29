import React from "react";
import { clsx } from "clsx";

interface TagChipProps {
  tag: string;
  count?: number;
  active?: boolean;
  onClick?: () => void;
}

export const TagChip: React.FC<TagChipProps> = ({ tag, count, active = false, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "flex items-center gap-2 rounded-full border px-3 py-1 text-sm transition",
        active
          ? "border-brand bg-brand text-white shadow"
          : "border-slate-300 bg-white text-slate-700 hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
      )}
    >
      <span>{tag}</span>
      {typeof count === "number" && <span className="text-xs opacity-80">{count}</span>}
    </button>
  );
};
