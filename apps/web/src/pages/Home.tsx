import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { SearchBar } from "../components/SearchBar";
import { MsgCard } from "../components/MsgCard";
import { AskPanel } from "../components/AskPanel";
import { useApi } from "../lib/api";
import { TagVaultLogo } from "@/components/Logo";
import { BentoGrid, type BentoItem } from "@/components/ui/bento-grid";
import { BookMarked, CalendarDays, Files, Hash } from "lucide-react";
import { BackgroundPaths } from "@/components/ui/background-paths";

interface TagResponse {
  tags: Array<{ tag: string; count: number }>;
}

interface SearchResponse {
  items: Array<{
    id: string;
    text: string;
    links: string[];
    files: Array<{ id: string; filename: string; url: string; mimetype: string; size?: number }>;
    tag: string;
    tags: string[];
    createdAt: string;
  }>;
}

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { request, phone } = useApi();
  const [searchTerm, setSearchTerm] = useState("");

  const tagsQuery = useQuery({
    queryKey: ["tags"],
    queryFn: () => request<TagResponse>("/api/tags"),
  });

  const searchQuery = useQuery({
    queryKey: ["search", searchTerm],
    queryFn: () => request<SearchResponse>("/api/search", { searchParams: { q: searchTerm } }),
    enabled: searchTerm.length > 0,
  });

  const tagBentoItems = useMemo(() => {
    if (!tagsQuery.data?.tags) return [];
    return tagsQuery.data.tags.slice(0, 6).map((item, index) => {
      const iconOptions = [
        <Hash key="hash" className="h-4 w-4 text-[#d1d1d1]" />,
        <BookMarked key="book" className="h-4 w-4 text-[#d1d1d1]" />,
        <Files key="files" className="h-4 w-4 text-[#d1d1d1]" />,
        <CalendarDays key="cal" className="h-4 w-4 text-[#d1d1d1]" />,
      ];
      const icon = iconOptions[index % iconOptions.length];
      return {
        title: item.tag,
        meta: `${item.count} notes`,
        description: "Tap to jump into this topic",
        icon,
        status: index === 0 ? "Hot" : "Active",
        tags: [item.tag.replace(/^#/, ""), "study"],
        colSpan: index % 3 === 0 ? 2 : 1,
        hasPersistentHover: index % 3 === 0,
        cta: "Open",
        onClick: () => navigate(`/t/${encodeURIComponent(item.tag)}`),
      } as BentoItem;
    });
  }, [navigate, tagsQuery.data?.tags]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#101010] via-[#090909] to-[#050505] pb-20 text-[#f5f5f5]">
      <BackgroundPaths className="opacity-40 -top-32" />
      <header className="border-b border-slate-800/70 bg-[#0d0d0d]/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <TagVaultLogo />
          <div className="flex flex-col items-start gap-2 text-sm text-[#9b9b9b] sm:items-end">
            <span className="font-medium text-[#d0d0d0]">Logged in as</span>
            <span className="rounded-full border border-[#2a2a2a] bg-[#141414] px-3 py-1 text-xs uppercase tracking-wider text-[#f5f5f5] shadow-sm">
              {phone ?? "unknown"}
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto mt-10 flex max-w-6xl flex-col gap-10 px-4">
        <section className="rounded-3xl border border-slate-800/70 bg-[#0f0f0f]/80 p-6 shadow-[0_25px_60px_rgba(0,0,0,0.55)]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold text-[#f5f5f5]">Your knowledge vault</h2>
              <p className="max-w-xl text-sm text-[#b3b3b3]">
                Search by keyword, explore trending tags, or ask TagVault AI to surface the notes you need most.
              </p>
            </div>
            <div className="w-full max-w-md">
              <SearchBar placeholder="Search your messages" onSearch={setSearchTerm} initialValue={searchTerm} />
            </div>
          </div>
        </section>

        <AskPanel availableTags={tagsQuery.data?.tags ?? []} />

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#f2f2f2]">Live tag overview</h2>
            <p className="text-xs uppercase tracking-widest text-[#9c9c9c]">Stay organized</p>
          </div>
          {tagBentoItems.length > 0 ? (
            <BentoGrid items={tagBentoItems} />
          ) : (
            <p className="rounded-xl border border-dashed border-[#2d2d2d] bg-[#111]/70 px-4 py-8 text-center text-sm text-[#b5b5b5]">
              Tag your first message to see it reflected here.
            </p>
          )}
        </section>

        {searchTerm.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[#f2f2f2]">Search results</h2>
            <div className="mt-4">
              {searchQuery.isLoading && <p className="text-sm text-[#9b9b9b]">Searching...</p>}
              {searchQuery.isError && (
                <p className="text-sm text-rose-500">Unable to search right now. Please try again.</p>
              )}
              {searchQuery.data && searchQuery.data.items.length === 0 && (
                <p className="text-sm text-[#9b9b9b]">No results for "{searchTerm}"</p>
              )}
              <div className="mt-4 grid grid-cols-1 gap-4">
                {searchQuery.data?.items.map((item) => (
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
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
