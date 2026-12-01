import React from 'react';
import { Bird, Crosshair } from 'lucide-react';

interface SniperScopeOverlayProps {
  rifleEquipped: boolean;
  isScoped: boolean;
  birdsHit: number;
  hudHidden?: boolean;
}

export const SniperScopeOverlay: React.FC<SniperScopeOverlayProps> = ({
  rifleEquipped,
  isScoped,
  birdsHit,
  hudHidden = false,
}) => {
  if (!rifleEquipped) return null;

  if (!isScoped) {
    if (hudHidden) return null;
    return (
      <div
        data-testid="rifle-equipped-badge"
        className="pointer-events-none fixed bottom-24 right-4 z-20 rounded-xl bg-[#191b1d]/92 border border-amber-400/50 px-3.5 py-2 text-white shadow-xl"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
          <Crosshair className="h-4 w-4" />
          <span>Car Hood Sniper Rifle Equipped</span>
        </div>
        <p className="text-[11px] text-slate-300 mt-0.5">
          <strong>[Q] / Right-Click Hold:</strong> Scope · <strong>Left-Click:</strong> Shoot Birds ({birdsHit} hit)
        </p>
      </div>
    );
  }

  return (
    <div
      data-testid="sniper-scope-overlay"
      className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center"
    >
      {/* Vignette Scope Ring via radial mask */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 0%, transparent 29%, rgba(5, 8, 14, 0.88) 31%, rgba(3, 5, 10, 0.96) 100%)',
        }}
      />

      {/* Precision Scope Reticle */}
      <div className="relative h-[58vmin] w-[58vmin] rounded-full border-4 border-slate-800 shadow-[inset_0_0_24px_rgba(0,0,0,0.85)] flex items-center justify-center">
        {/* Horizontal Crosshair */}
        <div className="absolute inset-x-0 h-[1.5px] bg-emerald-400/80" />
        {/* Vertical Crosshair */}
        <div className="absolute inset-y-0 w-[1.5px] bg-emerald-400/80" />
        {/* Center Mil-Dot */}
        <div className="h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white/80" />

        {/* Mil-dot Ticks */}
        <div className="absolute top-[28%] h-[2px] w-4 bg-emerald-400/80" />
        <div className="absolute bottom-[28%] h-[2px] w-4 bg-emerald-400/80" />
        <div className="absolute left-[28%] w-[2px] h-4 bg-emerald-400/80" />
        <div className="absolute right-[28%] w-[2px] h-4 bg-emerald-400/80" />
      </div>

      {/* Scope Telemetry Bar */}
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 flex items-center gap-4 rounded-xl bg-black/80 border border-emerald-400/40 px-4 py-2 text-xs font-mono-num text-emerald-300">
        <span>ROBLOX M110 SCOPE · 3.5x</span>
        <span className="inline-flex items-center gap-1.5 text-amber-300 font-bold">
          <Bird className="h-3.5 w-3.5" />
          <span>Birds Hit: {birdsHit}</span>
        </span>
        <span className="text-slate-300">Left-Click: Fire · [Q]: Exit Scope</span>
      </div>
    </div>
  );
};
