import React, { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useApi } from "../lib/api";
import { MorphPanel } from "@/components/ui/ai-input";
import BoxLoader from "@/components/ui/box-loader";

interface AskPanelProps {
  availableTags: Array<{ tag: string; count: number }>;
}

interface AskSourceFile {
  id: string;
  filename: string;
  mimetype: string;
  size: number;
  url: string;
}

interface AskSource {
  id: string;
  tag: string;
  createdAt: string;
  text: string;
  links: string[];
  files: AskSourceFile[];
}

interface AskResponse {
  answer: string | null;
  message?: string;
  sources: AskSource[];
}

export const AskPanel: React.FC<AskPanelProps> = ({ availableTags }) => {
  const [selectedTag, setSelectedTag] = useState<string | "">("");
  const { request } = useApi();

  const askMutation = useMutation({
    mutationFn: async (question: string) => {
      const payload: { prompt: string; tag?: string } = { prompt: question };
      if (selectedTag) {
        payload.tag = selectedTag;
      }
      return request<AskResponse>("/api/ask", { method: "POST", data: payload });
    },
  });

  const handleAsk = async (question: string) => {
    askMutation.reset();
    await askMutation.mutateAsync(question);
  };

  const sources = askMutation.data?.sources ?? [];
  const answer = askMutation.data?.answer ?? null;
  const infoMessage = askMutation.data?.message ?? null;

  const sortedTags = useMemo(() => {
    return [...availableTags].sort((a, b) => b.count - a.count);
  }, [availableTags]);

  return (
    <section className="rounded-3xl border border-[#1f1f1f] bg-[rgba(15,15,15,0.85)] p-6 shadow-[0_30px_70px_rgba(0,0,0,0.55)] backdrop-blur">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#f5f5f5]">Ask TagVault</h2>
          <p className="text-sm text-[#9f9f9f]">
            Summarize your notes with AI. Ask a question and I&apos;ll reply using your stored messages.
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="text-sm text-[#d0d0d0]">
          Filter by tag
          <select
            value={selectedTag}
            onChange={(event) => setSelectedTag(event.target.value)}
            className="ml-2 rounded-md border border-[#2a2a2a] bg-[#161616] px-2 py-1 text-sm text-[#f0f0f0] focus:border-[#7a7a7a] focus:outline-none focus:ring-2 focus:ring-[#5a5a5a]/50"
          >
            <option value="">All tags</option>
            {sortedTags.map((item) => (
              <option key={item.tag} value={item.tag}>
                {item.tag} ({item.count})
              </option>
            ))}
          </select>
        </label>
        {askMutation.isPending && (
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-[#b0b0b0]">
            <BoxLoader />
            <span>Generating insight…</span>
          </div>
        )}
      </div>
      <div className="mt-6 flex justify-center">
        <MorphPanel onSubmit={handleAsk} isLoading={askMutation.isPending} placeholder="What should I revise for the #ComputerNetworks quiz?" />
      </div>
      {askMutation.isError && (
        <p className="mt-4 rounded-md bg-rose-100 px-3 py-2 text-sm text-rose-700 dark:bg-rose-900/30 dark:text-rose-200">
          Unable to contact TagVault AI. Please try again.
        </p>
      )}
      {infoMessage && (
        <p className="mt-4 rounded-md border border-[#2a2a2a] bg-[#151515] px-3 py-2 text-sm text-[#dcdcdc]">
          {infoMessage}
        </p>
      )}
      {answer && (
        <div className="mt-6 space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[#b8b8b8]">
            TagVault AI
          </h3>
          <p className="text-base text-[#f3f3f3]">{answer}</p>
        </div>
      )}
      {sources.length > 0 && (
        <div className="mt-6 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Notes consulted
          </h3>
          <ul className="space-y-3">
            {sources.map((source) => {
              const timestamp = new Date(source.createdAt).toLocaleString();
              return (
                <li
                  key={source.id}
                  className="rounded-2xl border border-[#2a2a2a] bg-[#121212]/90 p-4 text-sm text-[#e6e6e6]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9c9c9c]">
                    <span>{source.tag}</span>
                    <span>{timestamp}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-[#f5f5f5]">
                    {source.text || "(no text)"}
                  </p>
                  {source.links.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      {source.links.map((link) => (
                        <a
                          key={link}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full bg-[#1e1e1e] px-2 py-1 text-[#e0e0e0] hover:bg-[#2b2b2b]"
                        >
                          🔗 {link}
                        </a>
                      ))}
                    </div>
                  )}
                  {source.files.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      {source.files.map((file) => (
                        <a
                          key={file.id}
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#1e1e1e] px-2 py-1 text-[#f0f0f0] hover:bg-[#2b2b2b]"
                        >
                          📄 {file.filename}
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
};
