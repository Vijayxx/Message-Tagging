"use client";

import React from "react";
import { CheckCircle, TrendingUp, Video, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BentoItem {
  title: string;
  description: string;
  icon: React.ReactNode;
  status?: string;
  tags?: string[];
  meta?: string;
  cta?: string;
  colSpan?: number;
  hasPersistentHover?: boolean;
  onClick?: () => void;
}

interface BentoGridProps {
  items: BentoItem[];
}

const defaultItems: BentoItem[] = [
  {
    title: "Analytics Dashboard",
    meta: "v2.4.1",
    description: "Real-time metrics with AI-powered insights and predictive analytics",
    icon: <TrendingUp className="h-4 w-4 text-blue-500" />,
    status: "Live",
    tags: ["Statistics", "Reports", "AI"],
    colSpan: 2,
    hasPersistentHover: true,
  },
  {
    title: "Task Manager",
    meta: "84 completed",
    description: "Automated workflow management with priority scheduling",
    icon: <CheckCircle className="h-4 w-4 text-emerald-500" />,
    status: "Updated",
    tags: ["Productivity", "Automation"],
  },
  {
    title: "Media Library",
    meta: "12GB used",
    description: "Cloud storage with intelligent content processing",
    icon: <Video className="h-4 w-4 text-purple-500" />,
    tags: ["Storage", "CDN"],
    colSpan: 2,
  },
  {
    title: "Global Network",
    meta: "6 regions",
    description: "Multi-region deployment with edge computing",
    icon: <Globe className="h-4 w-4 text-sky-500" />,
    status: "Beta",
    tags: ["Infrastructure", "Edge"],
  },
];

export function BentoGrid({ items = defaultItems }: BentoGridProps) {
  return (
    <div className="grid w-full max-w-6xl grid-cols-1 gap-3 p-2 md:grid-cols-3">
      {items.map((item, index) => (
        <div
          key={`${item.title}-${index}`}
          className={cn(
            "group relative overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#121212]/85 p-4 transition-all duration-300",
            "hover:-translate-y-0.5 hover:shadow-[0_25px_50px_rgba(0,0,0,0.55)]",
            item.colSpan === 2 ? "md:col-span-2" : "md:col-span-1",
            {
              "shadow-lg shadow-slate-900/10": item.hasPersistentHover,
              "cursor-pointer": Boolean(item.onClick),
            }
          )}
          role={item.onClick ? "button" : undefined}
          tabIndex={item.onClick ? 0 : undefined}
          onClick={item.onClick}
          onKeyDown={(event) => {
            if (!item.onClick) return;
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              item.onClick();
            }
          }}
        >
          <div
            className={cn(
              "absolute inset-[-1px] -z-10 rounded-2xl bg-gradient-to-br from-[#fafafa0d] via-[#ffffff08] to-[#fafafa0d] p-px",
              item.hasPersistentHover ? "opacity-100" : "opacity-0 group-hover:opacity-100",
              "transition-opacity duration-300"
            )}
          />
          <div className="flex flex-col space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1c1c1c] text-slate-100 shadow-inner shadow-black/50 transition-all duration-300 group-hover:bg-[#2a2a2a]">
                {item.icon}
              </div>
              <span className="rounded-lg bg-[#1f1f1f]/80 px-2 py-1 text-xs font-medium text-[#d4d4d4] backdrop-blur-sm transition-colors duration-300 group-hover:bg-[#2a2a2a]/80">
                {item.status ?? "Active"}
              </span>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-[15px] font-semibold tracking-tight text-[#f2f2f2]">
                {item.title}
                {item.meta && (
                  <span className="ml-2 text-xs font-normal text-slate-400">{item.meta}</span>
                )}
              </h3>
              <p className="text-sm text-[#a8a8a8]">{item.description}</p>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex flex-wrap gap-2 text-xs text-[#bfbfbf]">
                {item.tags?.map((tag, tagIdx) => (
                  <span
                    key={`${item.title}-tag-${tagIdx}`}
                    className="rounded-md bg-[#1c1c1c]/80 px-2 py-1 transition-all duration-200 group-hover:bg-[#2a2a2a]/80"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
              <span className="text-xs text-[#bdbdbd] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                {item.cta ?? "Explore →"}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
