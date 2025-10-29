import React, { useEffect, useMemo, useState } from "react";
import { clsx } from "clsx";

interface SearchBarProps {
  placeholder?: string;
  onSearch: (value: string) => void;
  debounceMs?: number;
  initialValue?: string;
  disabled?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = "Search messages",
  onSearch,
  debounceMs = 400,
  initialValue = "",
  disabled = false,
}) => {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    if (disabled) return;
    const handler = window.setTimeout(() => {
      onSearch(value.trim());
    }, debounceMs);
    return () => window.clearTimeout(handler);
  }, [value, onSearch, debounceMs, disabled]);

  const showClear = useMemo(() => value.length > 0, [value]);

  return (
    <div className="flex items-center gap-2 rounded-xl border border-[#2a2a2a] bg-[#131313] px-4 py-2 shadow-[0_12px_30px_rgba(0,0,0,0.35)]">
      <svg className="h-4 w-4 text-[#9f9f9f]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 5.65 5.65a7.5 7.5 0 0 0 10.6 10.6Z" />
      </svg>
      <input
        type="search"
        className="w-full bg-transparent text-sm text-[#f3f3f3] placeholder:text-[#6f6f6f] focus:outline-none"
        placeholder={placeholder}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        disabled={disabled}
      />
      {showClear && (
        <button
          type="button"
          onClick={() => setValue("")}
          className={clsx(
            "rounded-md px-2 py-1 text-xs font-medium",
            "text-[#9f9f9f] hover:bg-[#1f1f1f]"
          )}
        >
          Clear
        </button>
      )}
    </div>
  );
};
