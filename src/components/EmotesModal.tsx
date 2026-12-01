import React from 'react';
import { Music, Sparkles, Square, Trash2, Upload, X } from 'lucide-react';
import { EMOTE_LIST, type EmoteId } from '../data/aralin7Data';
import { robloxAudio } from '../audio/robloxAudio';

interface EmotesModalProps {
  activeEmote: EmoteId | null;
  doroboAudioName: string | null;
  onUploadDoroboAudio: (file: File) => void;
  onClearDoroboAudio: () => void;
  onSelectEmote: (emote: EmoteId | null) => void;
  onClose: () => void;
}

export const EmotesModal: React.FC<EmotesModalProps> = ({
  activeEmote,
  doroboAudioName,
  onUploadDoroboAudio,
  onClearDoroboAudio,
  onSelectEmote,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Roblox Emotes Menu"
      data-testid="emotes-modal"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto codex-scroll rounded-2xl bg-[#1f2227] border border-white/15 p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" />
            <h3 className="font-display text-lg font-bold">
              Roblox Emotes Menu [B]
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close Emotes Menu"
            onClick={() => {
              robloxAudio.playClick();
              onClose();
            }}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 space-y-2">
          {EMOTE_LIST.map((emote) => {
            const isActive = activeEmote === emote.id;
            return (
              <button
                key={emote.id}
                type="button"
                data-testid={`emote-btn-${emote.id}`}
                onClick={() => {
                  robloxAudio.playPop();
                  onSelectEmote(isActive ? null : emote.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-amber-500/20 border-amber-400 text-white'
                    : 'bg-slate-900/90 hover:bg-slate-800 border-white/10 text-slate-100'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-sm font-bold">{emote.name}</p>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        emote.id === 'dorobo'
                          ? 'bg-amber-400 text-slate-950'
                          : emote.id === 'worm'
                            ? 'bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950'
                            : emote.id === 'huss'
                              ? 'bg-gradient-to-r from-orange-500 to-amber-300 text-slate-950'
                              : emote.id === 'indeum'
                                ? 'bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950'
                                : emote.id === 'para'
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {emote.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {emote.tagalogSubtitle}
                  </p>
                </div>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold shrink-0 ${
                    isActive
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-[#00b06f] text-white'
                  }`}
                >
                  {isActive ? 'Playing' : 'Play'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom MP3 Music Upload for Dorobo Dance */}
        <div className="mt-4 rounded-xl bg-slate-900/90 border border-amber-500/30 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Music className="h-4 w-4 text-amber-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-white">Dorobo Dance Music Track</p>
                <p
                  data-testid="dorobo-audio-label"
                  className="text-[11px] text-emerald-300 truncate max-w-[230px]"
                >
                  {doroboAudioName ? `Custom Track: ${doroboAudioName}` : 'Built-in Dorobo Dance MP3 (Ready)'}
                </p>
              </div>
            </div>
            {doroboAudioName && (
              <button
                type="button"
                aria-label="Clear custom Dorobo audio"
                data-testid="clear-dorobo-audio-btn"
                onClick={() => {
                  robloxAudio.playClick();
                  onClearDoroboAudio();
                }}
                className="rounded-lg bg-slate-800 hover:bg-red-900/60 p-1.5 text-slate-300 hover:text-red-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <label className="mt-2.5 flex items-center justify-center gap-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 px-3 py-2 text-xs font-bold text-amber-200 cursor-pointer transition-colors">
            <Upload className="h-3.5 w-3.5" />
            <span>🎵 Upload Dorobo Dance MP3</span>
            <input
              type="file"
              accept="audio/*"
              data-testid="dorobo-mp3-input"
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

        {activeEmote !== null && (
          <button
            type="button"
            data-testid="stop-emote-btn"
            onClick={() => {
              robloxAudio.playClick();
              onSelectEmote(null);
              onClose();
            }}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
          >
            <Square className="h-3.5 w-3.5 fill-white" />
            <span>Stop Emote</span>
          </button>
        )}
      </div>
    </div>
  );
};
