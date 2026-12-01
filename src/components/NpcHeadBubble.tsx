import React, { useEffect, useState } from 'react';
import { ChevronRight, MonitorPlay } from 'lucide-react';
import { NAMED_NPCS } from '../data/aralin7Data';
import { robloxAudio } from '../audio/robloxAudio';

interface ActiveNpcBubbleProps {
  npcId: string;
  x: number;
  y: number;
  onTypingChange: (typing: boolean) => void;
  onDone: (npcId: string) => void;
}

export const ActiveNpcHeadBubble: React.FC<ActiveNpcBubbleProps> = ({
  npcId,
  x,
  y,
  onTypingChange,
  onDone,
}) => {
  const npc = NAMED_NPCS.find((n) => n.id === npcId);
  const [pageIdx, setPageIdx] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);

  useEffect(() => {
    setPageIdx(0);
    setVisibleChars(0);
  }, [npcId]);

  const currentPage = npc?.pages[pageIdx];
  const fullText = currentPage?.quote ?? '';
  const isTyping = visibleChars < fullText.length;

  useEffect(() => {
    onTypingChange(isTyping);
  }, [isTyping, onTypingChange]);

  useEffect(() => {
    if (!npc || !currentPage) return;
    setVisibleChars(0);
  }, [npcId, pageIdx, npc, currentPage]);

  useEffect(() => {
    if (!npc || !currentPage) return;
    if (visibleChars >= fullText.length) return;

    const timer = window.setTimeout(() => {
      const nextCount = Math.min(fullText.length, visibleChars + 2);
      setVisibleChars(nextCount);

      const ch = fullText[nextCount - 1] ?? '';
      if (ch && ch !== ' ' && nextCount % 4 === 2) {
        robloxAudio.playBahVoiceBlip(npc.voicePitch, nextCount);
      }
    }, 26);

    return () => window.clearTimeout(timer);
  }, [visibleChars, fullText, npc, currentPage]);

  if (!npc || !currentPage) return null;

  const isLastPage = pageIdx >= npc.pages.length - 1;

  // Keep bubble inside screen bounds and cleanly below top HUD toolbar while anchored above NPC head
  const clampedX = Math.max(220, Math.min(window.innerWidth - 220, x));
  const clampedY = Math.max(325, Math.min(window.innerHeight - 90, y));

  return (
    <div
      data-testid="npc-head-bubble"
      style={{
        left: `${clampedX}px`,
        top: `${clampedY}px`,
        transform: 'translate(-50%, -100%)',
      }}
      className="pointer-events-auto fixed z-30 flex flex-col items-center w-[420px] max-w-[92vw]"
    >
      <div className="w-full rounded-2xl bg-white text-slate-900 border-[3px] border-slate-900 shadow-[0_14px_36px_rgba(0,0,0,0.45)] overflow-hidden">
        {/* Compact Scholar Header */}
        <div
          className="flex items-center justify-between gap-2 px-4 py-2 text-white"
          style={{ backgroundColor: npc.accentHex }}
        >
          <div className="min-w-0">
            <p className="font-display text-sm font-bold truncate">{npc.name}</p>
            <p className="text-[11px] font-medium text-white/90 truncate">
              {currentPage.subtitle}
            </p>
          </div>
          <span className="shrink-0 rounded-md bg-black/25 px-2 py-0.5 font-mono-num text-[11px] font-bold">
            {pageIdx + 1} / {npc.pages.length}
          </span>
        </div>

        {/* Fast Typewriter Speech Content */}
        <div className="px-4 py-3.5 text-sm sm:text-[15px] font-medium text-slate-900 leading-relaxed min-h-[92px] max-h-[42vh] overflow-y-auto codex-scroll">
          {fullText.slice(0, visibleChars)}
        </div>

        {/* Footer Actions: Skip / Next / Done */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5">
          {isTyping && (
            <button
              type="button"
              data-testid="npc-skip-typing"
              onClick={() => {
                robloxAudio.playClick();
                setVisibleChars(fullText.length);
              }}
              className="rounded-lg bg-slate-200 hover:bg-slate-300 px-3 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
            >
              Skip
            </button>
          )}

          {!isLastPage ? (
            <button
              type="button"
              data-testid="npc-next-page"
              onClick={() => {
                robloxAudio.playClick(1.1);
                if (isTyping) {
                  setVisibleChars(fullText.length);
                } else {
                  setPageIdx((p) => p + 1);
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="npc-done-btn"
              onClick={() => {
                robloxAudio.playPop();
                if (isTyping) {
                  setVisibleChars(fullText.length);
                } else {
                  onDone(npc.id);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00b06f] hover:bg-[#00c97e] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <span>{isTyping ? 'Finish Text' : 'Done'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Roblox Speech Bubble Downward Tail */}
      <div className="h-0 w-0 border-x-[11px] border-t-[13px] border-x-transparent border-t-slate-900 -mt-[1px]" />
    </div>
  );
};

interface PersistentNpcPowerPointBubbleProps {
  npcId: string;
  name: string;
  x: number;
  y: number;
  onOpenPowerPoint: (npcId: string) => void;
}

export const PersistentNpcPowerPointBubble: React.FC<
  PersistentNpcPowerPointBubbleProps
> = ({ npcId, name, x, y, onOpenPowerPoint }) => {
  return (
    <button
      type="button"
      data-testid={`npc-ppt-bubble-${npcId}`}
      onClick={() => {
        robloxAudio.playPop();
        onOpenPowerPoint(npcId);
      }}
      style={{
        left: `${x}px`,
        top: `${y}px`,
        transform: 'translate(-50%, -100%)',
      }}
      className="pointer-events-auto absolute z-20 flex flex-col items-center group cursor-pointer focus:outline-none"
    >
      <div className="flex items-center gap-2 rounded-2xl bg-white hover:bg-emerald-50 border-2 border-slate-900 px-3.5 py-2 shadow-xl transition-transform group-hover:scale-105">
        <MonitorPlay className="h-4 w-4 text-blue-600 shrink-0" />
        <div className="text-left">
          <p className="text-[11px] font-bold text-slate-900 leading-tight whitespace-nowrap">
            {name}
          </p>
          <p className="text-[11px] font-bold text-blue-700 leading-tight whitespace-nowrap">
            📊 Buksan bilang PowerPoint
          </p>
        </div>
      </div>
      <div className="h-0 w-0 border-x-[7px] border-t-[9px] border-x-transparent border-t-slate-900 -mt-[1px]" />
    </button>
  );
};
