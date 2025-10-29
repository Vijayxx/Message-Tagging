import React from "react";
import BoxLoader from "@/components/ui/box-loader";

export const TagVaultLogo: React.FC<{ size?: number; withLabel?: boolean }> = ({ size = 48, withLabel = true }) => {
  const cubeSize = `${size}px`;
  return (
    <div className="flex items-center gap-4 text-slate-100">
      <div className="relative inline-flex items-center justify-center">
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-slate-300 via-slate-500 to-slate-200 opacity-60 blur-xl" />
        <div
          className="relative grid place-items-center rounded-2xl border border-slate-500/60 bg-slate-800 shadow-[0_25px_60px_rgba(15,15,15,0.55)]"
          style={{ width: cubeSize, height: cubeSize }}
        >
          <svg
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-[0_12px_35px_rgba(15,15,15,0.7)]"
            role="img"
            aria-label="TagVault logo"
          >
            <path
              d="M60 12L100 36V84L60 108L20 84V36L60 12Z"
              fill="url(#paint0_linear)"
              stroke="#d1d5db"
              strokeWidth="5"
            />
            <path d="M60 108L60 60" stroke="#d1d5db" strokeWidth="5" strokeLinecap="round" />
            <path d="M100 84L60 60" stroke="#e5e7eb" strokeWidth="5" strokeLinecap="round" />
            <path d="M20 84L60 60" stroke="#e5e7eb" strokeWidth="5" strokeLinecap="round" />
            <defs>
              <linearGradient id="paint0_linear" x1="20" y1="18" x2="104" y2="108" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#f9fafb" />
                <stop offset="0.5" stopColor="#9ca3af" />
                <stop offset="1" stopColor="#111827" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
      {withLabel && (
        <div className="flex flex-col leading-tight">
          <span className="text-2xl font-semibold tracking-tight text-slate-100">TagVault</span>
          <span className="text-xs uppercase tracking-[0.32em] text-slate-400">Organize Better</span>
        </div>
      )}
    </div>
  );
};
