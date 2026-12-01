import React, { useEffect, useState } from 'react';
import { FastForward, Mic, Users } from 'lucide-react';
import { BUILDINGS } from '../data/aralin7Data';
import { getBuildingReporters } from '../data/reporterMapping';
import { robloxAudio } from '../audio/robloxAudio';
import type { CutsceneTriggerInfo } from '../three/BarangayWorld';

interface EyelidCutsceneOverlayProps {
  cutscene: CutsceneTriggerInfo;
  onContinue: () => void;
}

export const EyelidCutsceneOverlay: React.FC<EyelidCutsceneOverlayProps> = ({
  cutscene,
  onContinue,
}) => {
  const [lidPct, setLidPct] = useState<number>(
    cutscene.kind === 'wakeup' ? 51 : 12
  );
  const [showBanner, setShowBanner] = useState<boolean>(
    cutscene.kind === 'wakeup'
  );

  const building =
    cutscene.kind === 'house'
      ? BUILDINGS.find((b) => b.id === cutscene.buildingId) ?? null
      : null;
  const reporters =
    cutscene.kind === 'house' ? getBuildingReporters(cutscene.buildingId) : [];

  useEffect(() => {
    const timers: number[] = [];

    if (cutscene.kind === 'wakeup') {
      setLidPct(51);
      setShowBanner(true);
      timers.push(window.setTimeout(() => setLidPct(26), 320));
      timers.push(window.setTimeout(() => setLidPct(48), 680));
      timers.push(window.setTimeout(() => setLidPct(0), 1080));
    } else {
      // Multi-shot cinema letterbox bars gently retracting while doors swing open & AI voiceover narrates!
      setLidPct(11);
      setShowBanner(true);
      timers.push(window.setTimeout(() => setLidPct(6), 950));
      timers.push(window.setTimeout(() => setLidPct(0), 2900));

      if (building) {
        robloxAudio.playBuildingEntryVoiceover(
          building.lessonTitle,
          building.entryVoiceoverSummary ?? ''
        );
      }
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      if (cutscene.kind === 'house') {
        robloxAudio.stopIntroVoiceover();
      }
    };
  }, [cutscene, building]);

  return (
    <div
      data-testid="eyelid-cutscene-overlay"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between overflow-hidden"
    >
      {/* Top Cinematic Bar */}
      <div
        className="w-full bg-black transition-[height] duration-500 ease-out"
        style={{ height: `${lidPct}vh` }}
      />

      {/* Clean Main Title Banner + Assigned Group Reporter(s) */}
      <div className="pointer-events-auto mx-auto mb-8 flex flex-col items-center gap-3 px-4 text-center">
        {showBanner && (
          <div className="rounded-2xl bg-[#181b20]/95 border-2 border-white/25 px-6 sm:px-8 py-4 shadow-2xl max-w-3xl space-y-2.5">
            {building && (
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                <Mic className="h-3.5 w-3.5" />
                <span>{building.name} · AI Narration</span>
              </div>
            )}

            <h2
              data-testid="cutscene-title-only"
              className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight"
            >
              {cutscene.title}
            </h2>

            {reporters.length > 0 && (
              <div
                data-testid="cutscene-reporters"
                className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5"
              >
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 mr-1">
                  <Users className="h-3.5 w-3.5 text-amber-300" />
                  Mga Tagapag-ulat:
                </span>
                {reporters.map((r) => (
                  <span
                    key={r.id}
                    className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-200"
                  >
                    {r.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          data-testid="cutscene-continue"
          onClick={() => {
            robloxAudio.playClick();
            robloxAudio.stopIntroVoiceover();
            onContinue();
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#00b06f] hover:bg-[#00c97e] px-5 py-2.5 text-sm font-bold text-white shadow-xl cursor-pointer"
        >
          <span>Magpatuloy</span>
          <FastForward className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom Cinematic Bar */}
      <div
        className="w-full bg-black transition-[height] duration-500 ease-out"
        style={{ height: `${lidPct}vh` }}
      />
    </div>
  );
};
