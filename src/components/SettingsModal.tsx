import React from 'react';
import {
  Clock,
  Eye,
  LogOut,
  Minus,
  Moon,
  Music,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { robloxAudio } from '../audio/robloxAudio';
import { clampFov, type DayNightState } from '../game/logic';

export interface AppSettings {
  fov: number;
  cameraSensitivity: number;
  soundEnabled: boolean;
  highGraphics: boolean;
  freezeTime: boolean;
}

interface SettingsModalProps {
  settings: AppSettings;
  dayNight?: DayNightState;
  doroboAudioName?: string | null;
  onUploadDoroboAudio?: (file: File) => void;
  onClearDoroboAudio?: () => void;
  onToggleDayNight?: () => void;
  onLeaveWorld?: () => void;
  onReturnToLauncher?: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  dayNight,
  doroboAudioName,
  onUploadDoroboAudio,
  onClearDoroboAudio,
  onToggleDayNight,
  onLeaveWorld,
  onReturnToLauncher,
  onUpdateSettings,
  onClose,
}) => {
  const handleSetFov = (raw: number) => {
    const clamped = clampFov(raw);
    onUpdateSettings({ ...settings, fov: clamped });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Roblox Game Settings"
      data-testid="settings-modal"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto codex-scroll rounded-2xl bg-[#232527] border border-white/15 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h3 className="font-display text-xl font-bold">
            Roblox Camera &amp; Game Settings
          </h3>
          <div className="flex items-center gap-2">
            {onLeaveWorld && (
              <button
                type="button"
                data-testid="settings-leave-world-btn"
                onClick={() => {
                  robloxAudio.playClick();
                  onLeaveWorld();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 border border-red-300/30 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>🚪 Leave World</span>
              </button>
            )}
            {!onLeaveWorld && onReturnToLauncher && (
              <button
                type="button"
                onClick={() => {
                  robloxAudio.playClick();
                  onReturnToLauncher();
                }}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Story Menu
              </button>
            )}
            <button
              type="button"
              aria-label="Close Settings"
              onClick={() => {
                robloxAudio.playClick();
                onClose();
              }}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 p-2 text-slate-200 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {/* Interactive Field of View (FOV) Control: 60° to 100°, default 75° */}
          <div className="rounded-xl bg-slate-900/90 border border-emerald-500/35 p-4">
            <div className="flex items-center justify-between gap-2 text-sm font-semibold">
              <label
                htmlFor="camera-fov-slider"
                className="flex items-center gap-2 text-white"
              >
                <Eye className="h-4 w-4 text-emerald-400" />
                <span>Field of View (FOV)</span>
              </label>
              <div className="flex items-center gap-2">
                <span
                  data-testid="fov-value"
                  className="font-mono-num text-sm font-bold text-emerald-400"
                >
                  {settings.fov}°
                </span>
                <button
                  type="button"
                  title="Reset FOV to 75°"
                  onClick={() => {
                    robloxAudio.playClick();
                    handleSetFov(75);
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-800 hover:bg-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-300 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>75°</span>
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Decrease FOV"
                data-testid="fov-decrease"
                onClick={() => {
                  robloxAudio.playClick(0.92);
                  handleSetFov(settings.fov - 5);
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-white cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>

              <input
                id="camera-fov-slider"
                data-testid="fov-slider"
                type="range"
                min={60}
                max={100}
                step={1}
                value={settings.fov}
                onChange={(e) => handleSetFov(parseInt(e.target.value, 10))}
                className="w-full accent-[#00b06f] cursor-pointer"
              />

              <button
                type="button"
                aria-label="Increase FOV"
                data-testid="fov-increase"
                onClick={() => {
                  robloxAudio.playClick(1.08);
                  handleSetFov(settings.fov + 5);
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-white cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-1.5 flex justify-between text-[11px] text-slate-400 font-mono-num">
              <span>60° (Narrow)</span>
              <span>75° (Default)</span>
              <span>100° (Wide)</span>
            </div>
          </div>

          {/* 10-Minute Day/Night Cycle Controls */}
          <div className="rounded-xl bg-slate-900/85 border border-sky-500/30 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {dayNight?.isNight ? (
                  <Moon className="h-5 w-5 text-indigo-300" />
                ) : (
                  <Sun className="h-5 w-5 text-amber-400" />
                )}
                <div>
                  <p className="text-sm font-semibold text-white">
                    Oras ng Isla (10-Minute Day/Night)
                  </p>
                  <p className="text-xs text-slate-400">
                    {dayNight
                      ? `${dayNight.clockLabel} · ${dayNight.phaseLabel}`
                      : '5 min Araw · 5 min Gabi'}
                  </p>
                </div>
              </div>
              {onToggleDayNight && (
                <button
                  type="button"
                  data-testid="toggle-day-night-btn"
                  onClick={() => {
                    robloxAudio.playClick();
                    onToggleDayNight();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer shrink-0"
                >
                  {dayNight?.isNight ? (
                    <>
                      <Sun className="h-3.5 w-3.5" />
                      <span>Switch to Day</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5" />
                      <span>Switch to Night</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-300" />
                <div>
                  <p className="text-xs font-semibold text-white">Freeze Time</p>
                  <p className="text-[11px] text-slate-400">
                    Ihinto pansamantala ang pag-ikot ng araw at buwan
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="freeze-time-btn"
                onClick={() => {
                  robloxAudio.playClick();
                  onUpdateSettings({
                    ...settings,
                    freezeTime: !settings.freezeTime,
                  });
                }}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer ${
                  settings.freezeTime
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-700 text-slate-200'
                }`}
              >
                {settings.freezeTime ? 'FROZEN' : 'LIVE'}
              </button>
            </div>
          </div>

          {/* Camera Orbit Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-sm font-semibold">
              <label htmlFor="cam-sens">Camera Orbit Sensitivity</label>
              <span className="font-mono-num text-emerald-400">
                {settings.cameraSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              id="cam-sens"
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={settings.cameraSensitivity}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  cameraSensitivity: parseFloat(e.target.value),
                })
              }
              className="mt-2 w-full accent-[#00b06f] cursor-pointer"
            />
          </div>

          {/* Sound SFX Toggle */}
          <div className="flex items-center justify-between rounded-xl bg-slate-900/80 border border-white/10 p-3.5">
            <div className="flex items-center gap-3">
              {settings.soundEnabled ? (
                <Volume2 className="h-5 w-5 text-emerald-400" />
              ) : (
                <VolumeX className="h-5 w-5 text-slate-400" />
              )}
              <div>
                <p className="text-sm font-semibold">Roblox Sound Effects (SFX)</p>
                <p className="text-xs text-slate-400">
                  Click, jump, sniper, taho, TNT, at &ldquo;Oof!&rdquo; audio cues
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !settings.soundEnabled;
                onUpdateSettings({ ...settings, soundEnabled: next });
              }}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer ${
                settings.soundEnabled
                  ? 'bg-[#00b06f] text-white'
                  : 'bg-slate-700 text-slate-300'
              }`}
            >
              {settings.soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Custom MP3 Upload for Dorobo Dance */}
          {onUploadDoroboAudio && (
            <div className="rounded-xl bg-slate-900/80 border border-amber-500/30 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Music className="h-5 w-5 text-amber-400 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-white">Dorobo Dance MP3 Audio</p>
                    <p
                      data-testid="settings-dorobo-audio-label"
                      className="text-xs text-emerald-300 truncate max-w-[260px]"
                    >
                      {doroboAudioName
                        ? `Uploaded: ${doroboAudioName}`
                        : 'Built-in Dorobo Dance MP3 (Auto-Ready)'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {doroboAudioName && onClearDoroboAudio && (
                    <button
                      type="button"
                      aria-label="Remove custom Dorobo MP3"
                      onClick={() => {
                        robloxAudio.playClick();
                        onClearDoroboAudio();
                      }}
                      className="rounded-lg bg-slate-800 hover:bg-red-900/60 p-1.5 text-slate-300 hover:text-red-200 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload MP3</span>
                    <input
                      type="file"
                      accept="audio/*"
                      data-testid="settings-dorobo-mp3-input"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          robloxAudio.playPop();
                          onUploadDoroboAudio(file);
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Graphics Quality */}
          <div className="flex items-center justify-between rounded-xl bg-slate-900/80 border border-white/10 p-3.5">
            <div>
              <p className="text-sm font-semibold">Graphics Quality</p>
              <p className="text-xs text-slate-400">
                Dynamic soft shadows at mataas na pixel ratio
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => {
                  robloxAudio.playClick();
                  onUpdateSettings({ ...settings, highGraphics: true });
                }}
                className={`rounded-md px-3 py-1 text-xs font-bold cursor-pointer ${
                  settings.highGraphics
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300'
                }`}
              >
                High
              </button>
              <button
                type="button"
                onClick={() => {
                  robloxAudio.playClick();
                  onUpdateSettings({ ...settings, highGraphics: false });
                }}
                className={`rounded-md px-3 py-1 text-xs font-bold cursor-pointer ${
                  !settings.highGraphics
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300'
                }`}
              >
                Fast
              </button>
            </div>
          </div>

          {/* Controls Guide */}
          <div className="rounded-xl bg-slate-900/80 border border-white/10 p-4 text-xs text-slate-300 space-y-1.5">
            <p className="font-bold text-white text-sm mb-2">
              Gabay sa Kontrol (Roblox Controls)
            </p>
            <p>
              • <strong className="text-white">WASD / Arrow Keys:</strong> Maglakad o magmaneho ayon sa direksiyon ng camera
            </p>
            <p>
              • <strong className="text-white">Right-Click + Drag / Scroll:</strong> I-ikot ang 3D camera nang 360° at i-zoom
            </p>
            <p>
              • <strong className="text-white">[Shift] / Spacebar:</strong> Shift-Lock camera / Jump
            </p>
            <p>
              • <strong className="text-white">[E] Key:</strong> Drive Car / Sakay sa Tricycle / Buy Taho / Detonate TNT / Open PPT / Talk NPC
            </p>
            <p>
              • <strong className="text-white">[F] (malapit sa car hood) / [1]:</strong> I-open ang Hood at i-equip ang Sniper Rifle
            </p>
            <p>
              • <strong className="text-white">[Q] / Right-Click (kapag may Sniper) + Left-Click:</strong> Scope Zoom at barilin ang mga ibon
            </p>
            <p>
              • <strong className="text-white">[L] / [B]:</strong> Car Headlights / Emotes (Para Po! Tricycle &amp; Dorobo Dance)
            </p>
            <p>
              • <strong className="text-white">[H] &amp; [2]–[4] / Hotbar:</strong> Mabilisang teleport sa Bahay Ko at 4 Walk-In Buildings
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
