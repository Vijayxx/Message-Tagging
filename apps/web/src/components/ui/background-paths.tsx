"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

function FloatingPaths({ position }: { position: number }) {
  const paths = Array.from({ length: 36 }, (_, i) => {
    const offset = i * 5 * position;
    const depth = i * 6;
    return {
      id: i,
      d: `M-${380 - offset} -${189 + depth}C-${380 - offset} -${189 + depth} -${312 - offset} ${216 - depth} ${152 - offset} ${343 - depth}C${616 - offset} ${470 - depth} ${684 - offset} ${875 - depth} ${684 - offset} ${875 - depth}`,
      width: 0.5 + i * 0.03,
      opacity: 0.06 + i * 0.02,
    };
  });

  return (
    <div className="pointer-events-none absolute inset-0">
      <svg className="h-full w-full text-white/70" viewBox="0 0 696 316" fill="none">
        <title>Background paths</title>
        {paths.map((path) => (
          <motion.path
            key={path.id}
            d={path.d}
            stroke="currentColor"
            strokeWidth={path.width}
            strokeOpacity={path.opacity}
            initial={{ pathLength: 0.2, opacity: path.opacity }}
            animate={{ pathLength: 1, opacity: [path.opacity, path.opacity * 1.4, path.opacity] }}
            transition={{ duration: 22 + Math.random() * 8, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
          />
        ))}
      </svg>
    </div>
  );
}

export function BackgroundPaths({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <FloatingPaths position={1} />
      <FloatingPaths position={-1} />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/10 to-black/20" />
    </div>
  );
}
