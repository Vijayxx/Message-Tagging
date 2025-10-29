import React, { useState } from "react";
import { PdfBadge } from "./PdfBadge";

export interface MessageFile {
  id: string;
  filename: string;
  url: string;
  mimetype: string;
  size?: number;
}

export interface MsgCardProps {
  text: string;
  links: string[];
  files: MessageFile[];
  tag: string;
  tags: string[];
  createdAt: string;
}

export const MsgCard: React.FC<MsgCardProps> = ({ text, links, files, tag, tags, createdAt }) => {
  const formattedDate = new Date(createdAt).toLocaleString();

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand/60 dark:border-slate-800 dark:bg-slate-900">
      <header className="mb-2 flex items-center justify-between text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
        <span>{formattedDate}</span>
        <span className="font-semibold text-brand">{tag}</span>
      </header>
      <p className="whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-100">{text}</p>
      {tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
          {tags.map((extraTag) => (
            <span key={extraTag} className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">
              {extraTag}
            </span>
          ))}
        </div>
      )}
      {links.length > 0 && (
        <div className="mt-3 space-y-2">
          {links.map((link) => (
            <LinkRow link={link} key={link} />
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {files.map((file) => (
            <PdfBadge key={file.id} filename={file.filename} url={file.url} size={file.size} />
          ))}
        </div>
      )}
    </article>
  );
};

const LinkRow: React.FC<{ link: string }> = ({ link }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Failed to copy link", error);
    }
  };

  return (
    <div className="flex items-center justify-between rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">
      <a href={link} target="_blank" rel="noopener noreferrer" className="truncate underline">
        {link}
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className="ml-3 rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
};
