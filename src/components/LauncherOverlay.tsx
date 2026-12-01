import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Coins,
  Flame,
  Gamepad2,
  Lock,
  Play,
  Settings,
  Sliders,
  Unlock,
  X,
} from 'lucide-react';
import { STORY_CARDS } from '../data/aralin7Data';
import { robloxAudio } from '../audio/robloxAudio';
import { SettingsModal, type AppSettings } from './SettingsModal';

export type { AppSettings };

export const WORLD2_ROBUX_PRICE = 50;

interface LauncherOverlayProps {
  step: 'title' | 'carousel';
  world2Unlocked: boolean;
  fakeRobux: number;
  onProceedToCarousel: () => void;
  onPlayWorld: (worldId: 'energizer' | 'flood-control') => void;
  onBuyWorld2WithRobux: () => void;
  onOpenMatchstickGame: () => void;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

export const LauncherOverlay: React.FC<LauncherOverlayProps> = ({
  step,
  world2Unlocked,
  fakeRobux,
  onProceedToCarousel,
  onPlayWorld,
  onBuyWorld2WithRobux,
  onOpenMatchstickGame,
  settings,
  onUpdateSettings,
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [robuxModalOpen, setRobuxModalOpen] = useState(false);

  const handleLockedClick = (title: string, isWorld2: boolean) => {
    robloxAudio.playError();
    if (isWorld2) {
      setLockedNotice(
        `Naka-lock pa ang World 2 ("${title}"). Tapusin muna ang World 1 o gamitin ang Unlock with ${WORLD2_ROBUX_PRICE} R$ button!`
      );
    } else {
      setLockedNotice(
        `"${title}" ay naka-lock pa bilang teaser story world. I-play ang World 1 o World 2!`
      );
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between bg-slate-950/75 p-5 sm:p-8 text-white overflow-y-auto">
      {/* Top minimal Roblox Launcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#232527] border border-white/15 shadow-lg">
            <svg viewBox="0 0 24 24" className="h-6 w-6 fill-white" aria-hidden="true">
              <path d="M5.2 2.5L21.5 6.8L18.8 21.5L2.5 17.2L5.2 2.5ZM9.7 9.4L8.9 13.8L13.3 14.9L14.2 10.5L9.7 9.4Z" />
            </svg>
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-tight leading-none text-white">
              ROBLOX STORY STUDIO
            </p>
            <p className="text-xs text-slate-300 mt-0.5">
              Filipino sa Piling Larang (Akademik) · Aralin 7
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Matchstick Math Mini-Game (2 Levels) */}
          <button
            type="button"
            data-testid="open-matchstick-game-btn"
            onClick={() => {
              robloxAudio.playPop();
              onOpenMatchstickGame();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 border border-amber-200/40 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-slate-950 shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Flame className="h-4 w-4 text-red-700" />
            <span>Matchstick Math</span>
          </button>

          {/* Fake Visual Robux Wallet */}
          <div
            data-testid="fake-robux-balance"
            title="Fake Visual Classroom Robux"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#232527] border border-amber-400/45 px-3 py-2 text-xs sm:text-sm font-extrabold text-amber-300 shadow whitespace-nowrap shrink-0"
          >
            <Coins className="h-4 w-4 text-amber-400" />
            <span className="font-mono-num">{fakeRobux} R$</span>
          </div>

          <button
            type="button"
            onClick={() => {
              robloxAudio.playClick();
              setShowSettings(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#232527] hover:bg-[#2f3235] border border-white/15 px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="h-4 w-4" />
            <span>Settings · FOV {settings.fov}°</span>
          </button>
        </div>
      </div>

      {/* Center Stage: Title Screen or 4-Card Carousel */}
      {step === 'title' ? (
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center text-center my-auto px-2">
          <div className="mb-4 inline-flex items-center gap-2 rounded-md bg-[#232527]/95 border border-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-emerald-400 uppercase">
            <Gamepad2 className="h-4 w-4" />
            <span>Classroom 3D Report Edition</span>
          </div>

          <h1
            className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)]"
            style={{ textWrap: 'balance' }}
          >
            &ldquo;IN THIS WORLD...&rdquo;
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-xl font-medium text-slate-200 leading-relaxed drop-shadow">
            Simulan sa <strong className="text-amber-300">World 1 (Energizer)</strong> upang buksan ang{' '}
            <strong className="text-emerald-300">World 2: Barangay Bacao Aralin 7</strong>!
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              data-start="true"
              onClick={() => {
                robloxAudio.playPop();
                onProceedToCarousel();
              }}
              className="inline-flex items-center gap-3 rounded-xl bg-[#00b06f] hover:bg-[#00c47c] active:scale-[0.98] px-8 py-4 font-display text-xl font-bold text-white shadow-[0_8px_24px_rgba(0,176,111,0.4)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-6 w-6 fill-white" />
              <span>Start / Play Game</span>
              <ChevronRight className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                robloxAudio.playPop();
                onOpenMatchstickGame();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-6 py-4 font-display text-lg font-bold text-slate-950 shadow-[0_8px_24px_rgba(245,158,11,0.35)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Flame className="h-5 w-5 text-red-700" />
              <span>Matchstick Math</span>
            </button>

            <button
              type="button"
              onClick={() => {
                robloxAudio.playClick();
                setShowSettings(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#232527] hover:bg-[#313438] border border-white/15 px-6 py-4 font-display text-lg font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sliders className="h-5 w-5" />
              <span>Settings &amp; FOV</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-7xl flex-col my-auto">
          <div className="mb-5 text-center">
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Piliin ang &ldquo;In This World...&rdquo; Story World
            </h2>
            <p className="mt-1 text-sm sm:text-base text-slate-300">
              Tapusin ang <span className="text-emerald-400 font-semibold">World 1 Energizer</span> upang mabuksan ang{' '}
              <span className="text-amber-300 font-semibold">World 2 Main Report</span> (o i-unlock gamit ang Fake Robux!).
            </p>
          </div>

          {lockedNotice && (
            <div className="mx-auto mb-4 rounded-lg bg-amber-950/95 border border-amber-400/40 px-4 py-2.5 text-sm font-medium text-amber-200 text-center max-w-2xl">
              {lockedNotice}
            </div>
          )}

          {/* Horizontal Story Carousel */}
          <div className="grid grid-cols-1 md:grid-cols-[1.3fr_1.3fr_0.95fr_0.95fr] gap-4 items-stretch">
            {STORY_CARDS.map((card) => {
              const isWorld1 = card.id === 'energizer';
              const isWorld2 = card.id === 'flood-control';
              const isCardLocked = isWorld1
                ? false
                : isWorld2
                  ? !world2Unlocked
                  : true;

              return (
                <div
                  key={card.id}
                  data-testid={`story-card-${card.id}`}
                  className={`flex flex-col justify-between rounded-2xl border p-5 transition-transform ${
                    isWorld1
                      ? 'bg-[#1e2124] border-emerald-400/70 shadow-[0_12px_36px_rgba(0,0,0,0.55)]'
                      : isWorld2
                        ? world2Unlocked
                          ? 'bg-[#1e242a] border-sky-400/70 shadow-[0_12px_36px_rgba(0,0,0,0.55)]'
                          : 'bg-[#1b1e23] border-amber-400/50 shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
                        : 'bg-[#232527]/95 border-white/10 opacity-90 hover:opacity-100'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold tracking-wider uppercase text-slate-400">
                      {isWorld1 ? (
                        <span className="text-emerald-400">{card.badge}</span>
                      ) : isWorld2 ? (
                        world2Unlocked ? (
                          <span className="inline-flex items-center gap-1.5 text-sky-400">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>WORLD 2 · UNLOCKED</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-amber-300">
                            <Lock className="h-3.5 w-3.5 shrink-0" />
                            <span>🔒 Complete World 1 to Unlock!</span>
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-slate-400">
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                          <span>Locked</span>
                        </span>
                      )}
                    </div>

                    <h3
                      className={`mt-2 font-display font-bold text-white leading-snug ${
                        isWorld1 || isWorld2 ? 'text-xl sm:text-2xl' : 'text-lg'
                      }`}
                    >
                      &ldquo;{card.title}&rdquo;
                    </h3>

                    <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {card.subtitle}
                    </p>

                    {card.narrationHook && (
                      <div className="mt-3.5 rounded-xl bg-slate-900/90 border border-white/10 p-3 text-xs sm:text-sm text-emerald-100 leading-relaxed italic">
                        &ldquo;{card.narrationHook}&rdquo;
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-white/10 space-y-2">
                    {!isCardLocked ? (
                      <button
                        type="button"
                        data-play-world1={isWorld1 ? 'true' : undefined}
                        data-play-main={isWorld2 ? 'true' : undefined}
                        onClick={() => {
                          robloxAudio.playTeleport();
                          robloxAudio.playInThisWorldTitleVoice(
                            isWorld1
                              ? 'In this world, you have to guess everything.'
                              : 'In this world, the Philippines had proper flood control.'
                          );
                          onPlayWorld(isWorld1 ? 'energizer' : 'flood-control');
                        }}
                        className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-display text-base sm:text-lg font-bold text-white transition-all cursor-pointer whitespace-nowrap ${
                          isWorld1
                            ? 'bg-[#00b06f] hover:bg-[#00c97e] shadow-[0_6px_20px_rgba(0,176,111,0.45)]'
                            : 'bg-sky-600 hover:bg-sky-500 shadow-[0_6px_20px_rgba(2,132,199,0.45)]'
                        }`}
                      >
                        <Play className="h-5 w-5 fill-white" />
                        <span>{isWorld1 ? 'PLAY WORLD 1' : 'PLAY WORLD 2'}</span>
                      </button>
                    ) : isWorld2 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleLockedClick(card.title, true)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 px-3 py-2.5 text-xs font-bold text-amber-200 transition-colors cursor-pointer"
                        >
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                          <span>Complete World 1 to Unlock!</span>
                        </button>

                        <button
                          type="button"
                          data-testid="buy-world2-robux-btn"
                          onClick={() => {
                            robloxAudio.playPop();
                            setRobuxModalOpen(true);
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 px-3 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 shadow-lg cursor-pointer transition-all"
                        >
                          <Coins className="h-4 w-4 shrink-0" />
                          <span>Unlock with {WORLD2_ROBUX_PRICE} R$ (Skip)</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleLockedClick(card.title, false)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 px-3 py-2.5 text-[11px] font-semibold text-slate-300 leading-tight transition-colors cursor-pointer text-center"
                      >
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        <span>Teaser World (Locked)</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom flat control hint */}
      <div className="text-center text-xs sm:text-sm text-slate-300/90 font-medium pt-3">
        WASD / Arrows Move · Right-Click Drag Orbit · [Shift] Shift-Lock · [E] Drive Car / Taho / TNT / PPT / NPC · [F]/[1] Car Sniper · [B] Emotes · [L] Headlights
      </div>

      {/* Fake Robux Purchase Confirmation Modal */}
      {robuxModalOpen && (
        <div
          data-testid="robux-purchase-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#1e2228] border-2 border-amber-400/75 p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-amber-400" />
                <h3 className="font-display text-lg font-bold text-white">
                  Unlock World 2 Access Pass
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close purchase modal"
                onClick={() => setRobuxModalOpen(false)}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-900 border border-white/10 p-4 space-y-2">
              <p className="text-sm font-bold text-emerald-300">
                World 2: &ldquo;In this world, the Philippines had proper flood control.&rdquo;
              </p>
              <p className="text-xs text-slate-300">
                Agarang pagbukas sa Barangay Bacao (Aralin 7) kung may bug o nais mo nang mag-present agad sa klase!
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs font-bold">
                <span className="text-slate-400">Visual Balance:</span>
                <span className="font-mono-num text-amber-300">{fakeRobux} R$</span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-400">Pass Price (Fake R$):</span>
                <span className="font-mono-num text-amber-400">-{WORLD2_ROBUX_PRICE} R$</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  robloxAudio.playClick();
                  setRobuxModalOpen(false);
                }}
                className="flex-1 rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-3 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-robux-buy-btn"
                onClick={() => {
                  robloxAudio.playVictoryFanfare();
                  onBuyWorld2WithRobux();
                  setRobuxModalOpen(false);
                  setLockedNotice(null);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#00b06f] hover:bg-[#00c97e] px-4 py-3 text-xs sm:text-sm font-extrabold text-white shadow-lg cursor-pointer"
              >
                <Unlock className="h-4 w-4" />
                <span>Buy for {WORLD2_ROBUX_PRICE} R$</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};
