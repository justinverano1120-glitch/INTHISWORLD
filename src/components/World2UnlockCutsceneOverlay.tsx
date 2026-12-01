import React from 'react';
import { Award, Play, Sparkles, Unlock } from 'lucide-react';
import { robloxAudio } from '../audio/robloxAudio';

interface World2UnlockCutsceneOverlayProps {
  onEnterWorld2: () => void;
  onReturnToLauncher: () => void;
}

export const World2UnlockCutsceneOverlay: React.FC<
  World2UnlockCutsceneOverlayProps
> = ({ onEnterWorld2, onReturnToLauncher }) => {
  return (
    <div
      data-testid="world2-unlock-cutscene"
      className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-slate-950/65 p-6 text-white text-center"
    >
      <div className="mx-auto w-full max-w-2xl rounded-3xl bg-[#151820]/96 border-2 border-amber-400/80 p-7 sm:p-10 shadow-[0_24px_80px_rgba(0,0,0,0.75)] space-y-5">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-400/60 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300 animate-pulse">
          <Unlock className="h-4 w-4" />
          <span>WORLD 1 COMPLETE · PORTAL ACTIVATED</span>
        </div>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-emerald-500 text-slate-950 shadow-lg">
          <Award className="h-9 w-9" />
        </div>

        <h1
          className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white"
          style={{ textWrap: 'balance' }}
        >
          🔓 WORLD 2 UNLOCKED!
        </h1>

        <p className="font-display text-lg sm:text-2xl font-bold text-emerald-300 italic">
          &ldquo;In this world, the Philippines had proper flood control.&rdquo;
        </p>

        <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
          Binabati kita! Nabuksan mo ang pangunahing 3D Roblox world para sa{' '}
          <strong className="text-white">
            Aralin 7: Pagsulat ng Panukalang Proyekto — Barangay Bacao, Cavite
          </strong>
          .
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            data-testid="enter-world2-btn"
            onClick={() => {
              robloxAudio.playTeleport();
              robloxAudio.stopIntroVoiceover();
              onEnterWorld2();
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 rounded-2xl bg-[#00b06f] hover:bg-[#00c97e] active:scale-[0.98] px-8 py-4 font-display text-xl sm:text-2xl font-bold text-white shadow-[0_12px_36px_rgba(0,176,111,0.55)] border-2 border-emerald-300/60 cursor-pointer transition-all"
          >
            <Play className="h-6 w-6 fill-white" />
            <span>Enter World 2 ▶</span>
          </button>

          <button
            type="button"
            onClick={() => {
              robloxAudio.playClick();
              onReturnToLauncher();
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/15 px-5 py-4 text-sm font-bold text-slate-200 cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span>Story Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
