import React from "react";

export interface PdfBadgeProps {
  filename: string;
  url: string;
  size?: number;
}

export const PdfBadge: React.FC<PdfBadgeProps> = ({ filename, url, size }) => {
  const humanSize = size ? formatFileSize(size) : null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-1 text-sm text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-900/20 dark:text-rose-200"
    >
      <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 16.5v-9m0 9 3-3m-3 3-3-3M4.5 9V6.75A2.25 2.25 0 0 1 6.75 4.5h10.5A2.25 2.25 0 0 1 19.5 6.75V9" />
      </svg>
      <span className="truncate text-xs font-medium">{filename}</span>
      {humanSize && <span className="text-[0.65rem] opacity-75">{humanSize}</span>}
    </a>
  );
};

function formatFileSize(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}
