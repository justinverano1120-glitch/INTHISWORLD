import React, { useEffect } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { STORY_INTRO_DATA, WORLD1_INTRO_DATA } from '../data/aralin7Data';
import { robloxAudio } from '../audio/robloxAudio';

interface StoryIntroOverlayProps {
  worldTarget: 'world1' | 'world2';
  onEnterWorld: () => void;
  onBack: () => void;
}

export const StoryIntroOverlay: React.FC<StoryIntroOverlayProps> = ({
  worldTarget,
  onEnterWorld,
  onBack,
}) => {
  const data = worldTarget === 'world1' ? WORLD1_INTRO_DATA : STORY_INTRO_DATA;

  useEffect(() => {
    // Subtle story chime only — AI TTS runs ONLY on the story title when selecting the card
    robloxAudio.playStoryChime();
  }, [worldTarget]);

  return (
    <div
      data-testid="story-intro-overlay"
      className="fixed inset-0 z-40 flex flex-col justify-between bg-[#090d16] text-white p-6 sm:p-10"
    >
      {/* Top minimal navigation */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            robloxAudio.stopIntroVoiceover();
            robloxAudio.playClick();
            onBack();
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 px-4 py-2 text-sm font-semibold text-slate-200 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Bumalik</span>
        </button>

        <div className="rounded-xl bg-slate-900 border border-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
          {worldTarget === 'world1'
            ? 'World 1 · 10-Wall Energizer'
            : 'World 2 · Barangay Bacao 3D Diorama'}
        </div>
      </div>

      {/* Dramatic Center Hook */}
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center text-center my-auto space-y-6">
        <p className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.22em] text-red-400">
          {data.eyebrow}
        </p>

        <h1
          className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-tight"
          style={{ textWrap: 'balance' }}
        >
          &ldquo;{data.title}&rdquo;
        </h1>

        <div className="w-full max-w-3xl rounded-2xl bg-slate-900/95 border border-white/15 px-6 py-6 sm:px-8 sm:py-7 shadow-2xl">
          <p className="text-xl sm:text-2xl font-medium text-emerald-100 leading-relaxed italic">
            &ldquo;{data.narrationHook}&rdquo;
          </p>
        </div>

        <div className="pt-2">
          <button
            type="button"
            data-testid="enter-world-btn"
            onClick={() => {
              robloxAudio.stopIntroVoiceover();
              robloxAudio.playTeleport();
              onEnterWorld();
            }}
            className="inline-flex items-center gap-3 rounded-2xl bg-red-600 hover:bg-red-500 active:scale-[0.98] px-10 py-5 font-display text-2xl sm:text-3xl font-bold text-white shadow-[0_12px_36px_rgba(220,38,38,0.5)] border-2 border-red-400/60 transition-all cursor-pointer"
          >
            <Play className="h-7 w-7 fill-white" />
            <span>{data.startButtonLabel}</span>
          </button>
        </div>
      </div>

      <p className="text-center text-xs sm:text-sm font-medium text-slate-400">
        {data.subCaption}
      </p>
    </div>
  );
};
