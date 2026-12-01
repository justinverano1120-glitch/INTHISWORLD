import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  Flame,
  Lock,
  LogOut,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ENERGIZER_WALLS } from '../game/energizerLogic';
import { EMOTE_LIST, type EmoteId } from '../data/aralin7Data';
import { robloxAudio } from '../audio/robloxAudio';
import type { EnergizerEmoteBubble } from '../three/EnergizerWorld';
import { MobileControlsOverlay } from './MobileControlsOverlay';

interface EnergizerWorldHudProps {
  username: string;
  unlockedWalls: boolean[];
  nearestLockedWallIdx: number;
  finishReached: boolean;
  soundEnabled: boolean;
  activeEmote: EmoteId | null;
  paraBubble: EnergizerEmoteBubble | null;
  onToggleSound: () => void;
  onOpenEmotes: () => void;
  onOpenMatchstickGame: () => void;
  onStopEmote: () => void;
  onLeaveWorld: () => void;
  onSubmitGuess: (guess: string) => {
    matched: boolean;
    wallIndex: number;
    answer?: string;
  };
  onWrongGuess?: () => void;
  onMobileMove: (forward: number, right: number) => void;
  onMobileJump: () => void;
}

export const EnergizerWorldHud: React.FC<EnergizerWorldHudProps> = ({
  username,
  unlockedWalls,
  nearestLockedWallIdx,
  finishReached,
  soundEnabled,
  activeEmote,
  paraBubble,
  onToggleSound,
  onOpenEmotes,
  onOpenMatchstickGame,
  onStopEmote,
  onLeaveWorld,
  onSubmitGuess,
  onWrongGuess,
  onMobileMove,
  onMobileJump,
}) => {
  const [guessInput, setGuessInput] = useState('');
  const [shakeTick, setShakeTick] = useState(0);
  const [wrongAudioName, setWrongAudioName] = useState<string | null>(() =>
    robloxAudio.getWrongGuessAudioName()
  );
  const wrongMp3InputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
    key: number;
  } | null>(null);

  const unlockedCount = unlockedWalls.filter(Boolean).length;
  const allUnlocked = unlockedCount === ENERGIZER_WALLS.length;
  const currentWall =
    nearestLockedWallIdx >= 0 ? ENERGIZER_WALLS[nearestLockedWallIdx] : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = guessInput.trim();
    if (!raw) return;
    const res = onSubmitGuess(raw);
    if (res.matched) {
      setGuessInput('');
      setFeedback({
        ok: true,
        text: `Tama! Wall #${res.wallIndex + 1} (${res.answer}) ay bumukas!`,
        key: Date.now(),
      });
    } else {
      robloxAudio.playWrongGuessSound();
      onWrongGuess?.();
      setShakeTick((n) => n + 1);
      setFeedback({
        ok: false,
        text: '❌ AHH, MUNTIKAN NA! Subukan ulit!',
        key: Date.now(),
      });
    }
  };

  const handleWrongMp3Selected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const loadedName = robloxAudio.setWrongGuessCustomAudio(file);
    setWrongAudioName(loadedName);
    robloxAudio.playClick(1.15);
    e.target.value = '';
  };

  return (
    <div
      data-testid="energizer-hud"
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 select-none"
    >
      {/* Top Bar + Current Wall Banner */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Top-left Roblox Strip */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="energizer-leave-btn"
              onClick={() => {
                robloxAudio.playClick();
                onLeaveWorld();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600/95 hover:bg-red-500 border border-red-300/35 px-3 py-1.5 text-xs font-extrabold text-white shadow-lg cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Leave World</span>
            </button>

            <div className="inline-flex items-center gap-2 rounded-xl bg-[#191b1d]/92 border border-white/15 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>WORLD 1: Guess the Thing</span>
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono-num text-[11px] text-emerald-300">
                {unlockedCount}/{ENERGIZER_WALLS.length}
              </span>
            </div>

            <div className="hidden sm:inline-flex items-center rounded-xl bg-[#191b1d]/85 border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 shadow">
              {username}
            </div>

            <button
              type="button"
              data-testid="open-emotes-btn"
              onClick={() => {
                robloxAudio.playClick();
                onOpenEmotes();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/95 hover:bg-amber-400 border border-amber-200/40 px-3 py-1.5 text-xs font-extrabold text-slate-950 shadow-lg cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Emotes [B]</span>
            </button>

            <button
              type="button"
              data-testid="open-matchstick-game-btn"
              onClick={() => {
                robloxAudio.playPop();
                onOpenMatchstickGame();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#191b1d]/92 hover:bg-[#2a2d31] border border-amber-400/50 px-3 py-1.5 text-xs font-extrabold text-amber-300 shadow-lg cursor-pointer"
            >
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              <span>Matchstick</span>
            </button>

            <input
              ref={wrongMp3InputRef}
              type="file"
              accept="audio/*"
              data-testid="load-wrong-mp3-input"
              onChange={handleWrongMp3Selected}
              className="hidden"
            />
            <button
              type="button"
              data-testid="load-wrong-mp3-btn"
              title={
                wrongAudioName
                  ? `Custom wrong audio active: ${wrongAudioName} (click to swap)`
                  : 'Built-in "Ahh, muntikan na!" MP3 active automatically (click to swap custom MP3)'
              }
              onClick={() => {
                robloxAudio.playClick();
                wrongMp3InputRef.current?.click();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#191b1d]/92 hover:bg-[#2a2d31] border border-orange-400/50 px-2.5 py-1.5 text-[11px] font-extrabold text-orange-200 shadow-lg cursor-pointer"
            >
              <span>{wrongAudioName ? '🔊 Custom Wrong MP3' : '🔊 Muntikan Na ✓'}</span>
              {wrongAudioName && (
                <span className="max-w-[90px] truncate rounded bg-orange-500/25 px-1.5 py-0.5 text-[10px] text-orange-100">
                  {wrongAudioName}
                </span>
              )}
            </button>

            {activeEmote !== null && (
              <button
                type="button"
                data-testid="active-emote-badge"
                onClick={() => {
                  robloxAudio.playClick();
                  onStopEmote();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#191b1d]/95 hover:bg-red-900/90 border border-amber-400/60 px-3 py-1.5 text-xs font-bold text-amber-200 shadow-lg cursor-pointer"
              >
                <span>
                  {EMOTE_LIST.find((e) => e.id === activeEmote)?.name ?? activeEmote}
                </span>
                <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] text-white">
                  Click to Stop
                </span>
              </button>
            )}
          </div>

          {/* Top-right Wall Progress Pills + Audio */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <div className="hidden md:flex items-center gap-0.5 rounded-xl bg-[#191b1d]/90 border border-white/15 px-2 py-1.5 shadow-lg">
              {ENERGIZER_WALLS.map((w, idx) => {
                const isOpen = Boolean(unlockedWalls[idx]);
                const isActive = idx === nearestLockedWallIdx;
                return (
                  <span
                    key={w.id}
                    title={`Wall #${w.id}: ${isOpen ? w.answer : 'Locked'}`}
                    className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-extrabold font-mono-num transition-colors ${
                      isOpen
                        ? 'bg-emerald-500 text-slate-950'
                        : isActive
                          ? 'bg-amber-400 text-slate-950 ring-2 ring-white'
                          : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isOpen ? '✓' : w.id}
                  </span>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                robloxAudio.playClick();
                onToggleSound();
              }}
              aria-label={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#191b1d]/90 hover:bg-[#2a2d31] border border-white/15 text-white shadow-lg cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>
          </div>
        </div>

        {/* Active Clue / Finish Prompt */}
        <div className="mx-auto max-w-xl">
          {allUnlocked || finishReached ? (
            <div className="inline-flex items-center gap-2 rounded-xl bg-amber-400 text-slate-950 border-2 border-white px-4 py-2 text-xs sm:text-sm font-extrabold shadow-xl animate-bounce">
              <Flag className="h-4 w-4" />
              <span>
                Lahat ng {ENERGIZER_WALLS.length} pader ay bukas na! Tumapak sa Golden Bounce Pad o Portal sa dulo!
              </span>
            </div>
          ) : currentWall ? (
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#191b1d]/92 border border-amber-400/50 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-xl">
              <Lock className="h-4 w-4 text-amber-400 shrink-0" />
              <span>
                <span className="text-amber-300">Wall #{currentWall.id}:</span>{' '}
                {currentWall.hint}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Bottom Answer Input Bar */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {feedback && (
          <div
            key={feedback.key}
            data-testid="energizer-feedback"
            className={`mb-24 sm:mb-0 inline-flex items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs sm:text-sm font-black shadow-xl ${
              feedback.ok
                ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                : 'bg-gradient-to-r from-red-700 via-orange-600 to-red-700 border-amber-200 text-white animate-pulse'
            }`}
          >
            {feedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
            <span>{feedback.text}</span>
          </div>
        )}

        <form
          key={`shake-${shakeTick}`}
          onSubmit={handleSubmit}
          data-testid="energizer-answer-form"
          className={`pointer-events-auto flex w-full max-w-lg items-center gap-2 rounded-2xl bg-[#191b1d]/95 border-2 p-2 shadow-2xl ${
            shakeTick > 0
              ? 'energizer-shake border-orange-400/90'
              : 'border-white/20'
          }`}
        >
          <input
            type="text"
            data-testid="energizer-answer-input"
            value={guessInput}
            onChange={(e) => setGuessInput(e.target.value)}
            placeholder={
              currentWall
                ? `I-type ang sagot para sa Wall #${currentWall.id}...`
                : 'Bukas na lahat! Pumunta sa Golden Finish Portal!'
            }
            className="flex-1 bg-transparent px-3 py-2 text-sm sm:text-base font-bold text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            data-testid="energizer-answer-submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00b06f] hover:bg-[#00c97e] active:scale-95 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow cursor-pointer shrink-0"
          >
            <Send className="h-4 w-4" />
            <span>Hulaan</span>
          </button>
        </form>

        <p className="hidden sm:block text-[11px] font-semibold text-white/90 drop-shadow">
          WASD / Arrows Walk · Space Jump · Drag Mouse Orbit · I-type ang hula sa ibaba upang bumukas ang bawat pader!
        </p>
      </div>

      {/* Emote Speech & Comic Bubble above avatar in World 1 */}
      {paraBubble?.visible && (
        <div
          data-testid={
            paraBubble.variant === 'para'
              ? 'world1-para-bubble'
              : `world1-${paraBubble.variant}-bubble`
          }
          style={{
            left: `${paraBubble.x}px`,
            top: `${paraBubble.y}px`,
            transform: 'translate(-50%, -100%)',
          }}
          className={`pointer-events-none fixed z-30 max-w-[260px] text-center rounded-2xl border-2 px-3.5 py-1.5 text-xs sm:text-sm font-black shadow-xl ${
            paraBubble.variant === 'boom'
              ? 'border-amber-200 bg-gradient-to-r from-orange-600 via-amber-500 to-yellow-400 text-slate-950 animate-pulse'
              : paraBubble.variant === 'wrong'
                ? 'border-orange-300 bg-gradient-to-r from-red-600 to-orange-500 text-white'
                : paraBubble.variant === 'huss'
                  ? 'border-orange-500 bg-white text-slate-950'
                  : paraBubble.variant === 'indeum'
                    ? 'border-sky-400 bg-indigo-950/95 text-sky-100'
                    : 'border-slate-900 bg-white text-slate-950'
          }`}
        >
          {paraBubble.text}
        </div>
      )}

      {/* Mobile Touch Controls for World 1 */}
      <MobileControlsOverlay
        visible={!finishReached}
        flyMode={false}
        isDrivingCar={false}
        tricycleMode={null}
        rifleEquipped={false}
        isScoped={false}
        hasNearbyPrompt={false}
        onMove={onMobileMove}
        onFlyVertical={() => {}}
        onJump={onMobileJump}
        onInteract={() => {}}
        onToggleLights={() => {}}
        onToggleScope={() => {}}
        onFireSniper={() => {}}
      />
    </div>
  );
};
