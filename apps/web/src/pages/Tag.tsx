import React, { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useInfiniteQuery } from "@tanstack/react-query";
import { MsgCard } from "../components/MsgCard";
import { useApi } from "../lib/api";
import { TagVaultLogo } from "@/components/Logo";
import { AnimatedList } from "@/components/ui/animated-list";
import { BackgroundPaths } from "@/components/ui/background-paths";
import BoxLoader from "@/components/ui/box-loader";
import { ArrowLeftCircle, CalendarClock, FileText, Link2 } from "lucide-react";

interface MessagesResponse {
  items: Array<{
    id: string;
    text: string;
    links: string[];
    files: Array<{ id: string; filename: string; url: string; mimetype: string; size?: number }>;
    tag: string;
    tags: string[];
    createdAt: string;
  }>;
  nextCursor: string | null;
}

export const TagPage: React.FC = () => {
  const params = useParams<{ tag: string }>();
  const navigate = useNavigate();
  const decodedTag = decodeURIComponent(params.tag ?? "");
  const { request } = useApi();

  const query = useInfiniteQuery({
    queryKey: ["messages", decodedTag],
    queryFn: ({ pageParam }) =>
      request<MessagesResponse>("/api/messages", {
        searchParams: {
          tag: decodedTag,
          limit: 20,
          cursor: typeof pageParam === "string" ? pageParam : undefined,
        },
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: decodedTag.length > 0,
  });

  const allMessages = query.data?.pages.flatMap((page) => page.items) ?? [];
  const formattedItems = useMemo(() =>
    allMessages.slice(0, 6).map((item, index) => {
      const icon = item.files.length
        ? <FileText className="h-4 w-4" />
        : item.links.length
        ? <Link2 className="h-4 w-4" />
        : <CalendarClock className="h-4 w-4" />;
      return {
        id: `${item.id}-${index}`,
        text: item.text || "(no text)",
        createdAt: new Date(item.createdAt).toLocaleString(),
        files: item.files,
        links: item.links,
        icon,
      };
    }),
  [allMessages]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#0c0c0c] via-[#070707] to-[#0c0c0c] pb-20 text-[#f5f5f5]">
      <BackgroundPaths className="opacity-35 -top-24" />
      <header className="border-b border-[#1f1f1f] bg-[#0b0b0b]/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 rounded-full border border-[#232323] bg-[#131313] px-4 py-2 text-sm text-[#f4f4f4] transition hover:border-[#404040] hover:bg-[#1b1b1b]"
            >
              <ArrowLeftCircle className="h-4 w-4" /> Back
            </button>
            <div>
              <p className="text-xs uppercase tracking-[0.32em] text-[#9b9b9b]">Viewing tag</p>
              <h1 className="text-3xl font-semibold text-[#f5f5f5]">{decodedTag}</h1>
            </div>
          </div>
          <TagVaultLogo withLabel={false} />
        </div>
      </header>
      <main className="mx-auto mt-10 flex max-w-6xl flex-col gap-10 px-4">
        <section className="rounded-3xl border border-[#1f1f1f] bg-[#101010]/85 p-6 shadow-[0_35px_80px_rgba(0,0,0,0.55)]">
          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold text-[#f4f4f4]">Recent highlights</h2>
            <p className="text-sm text-[#9d9d9d]">Key notes within this tag animate in as new messages arrive.</p>
          </div>
          <div className="mt-6">
            {formattedItems.length > 0 ? (
              <AnimatedList className="w-full">
                {formattedItems.map((item) => (
                  <div
                    key={item.id}
                    className="relative mx-auto max-w-3xl rounded-2xl border border-[#202020] bg-[#161616]/90 p-4 shadow-[0_12px_35px_rgba(0,0,0,0.45)]"
                  >
                    <div className="flex items-start gap-3 text-sm">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1f1f1f] text-[#f5f5f5]">
                        {item.icon}
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-[#f0f0f0]">{item.text}</p>
                        <p className="text-xs uppercase tracking-[0.28em] text-[#8e8e8e]">{item.createdAt}</p>
                        {(item.links.length > 0 || item.files.length > 0) && (
                          <div className="flex flex-wrap gap-2 pt-2 text-xs text-[#c3c3c3]">
                            {item.links.map((link) => (
                              <a key={link} href={link} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#1d1d1d] px-2 py-1">
                                🔗 Link
                              </a>
                            ))}
                            {item.files.map((file) => (
                              <a
                                key={file.id}
                                href={file.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-full bg-[#1d1d1d] px-2 py-1"
                              >
                                📄 {file.filename}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </AnimatedList>
            ) : (
              <div className="flex h-32 items-center justify-center text-sm text-[#9d9d9d]">
                {query.isLoading ? "Loading highlights…" : "No notes yet for this tag."}
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[#f4f4f4]">All messages</h2>
          {query.isLoading && (
            <div className="flex items-center gap-2 text-sm text-[#9d9d9d]">
              <BoxLoader /> Loading messages…
            </div>
          )}
          {query.isError && <p className="text-sm text-rose-400">Failed to load messages.</p>}
          {allMessages.length === 0 && query.isSuccess && <p className="text-sm text-[#9d9d9d]">No messages yet for this tag.</p>}
          <div className="grid grid-cols-1 gap-4">
            {allMessages.map((item) => (
              <MsgCard
                key={item.id}
                text={item.text}
                links={item.links}
                files={item.files}
                tag={item.tag}
                tags={item.tags}
                createdAt={item.createdAt}
              />
            ))}
          </div>
          {query.hasNextPage && (
            <button
              type="button"
              onClick={() => query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
              className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full border border-[#2a2a2a] bg-[#161616] px-5 py-2 text-sm font-semibold text-[#f5f5f5] shadow-[0_12px_45px_rgba(0,0,0,0.5)] transition hover:bg-[#1f1f1f] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {query.isFetchingNextPage ? "Loading..." : "Load More"}
            </button>
          )}
        </section>
      </main>
    </div>
  );
};
