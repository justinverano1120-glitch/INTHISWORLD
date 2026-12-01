import React, { useState } from 'react';
import {
  Ban,
  Car,
  Crown,
  Flame,
  Ghost,
  MapPin,
  Maximize2,
  Megaphone,
  Plane,
  ShieldAlert,
  Skull,
  Terminal,
  UserMinus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  BUILDINGS,
  LANDMARK_TELEPORTS,
  STARTER_HOUSE,
} from '../data/aralin7Data';
import type { AdminRole } from '../game/logic';
import type { RemotePlayerState } from '../multiplayer/PeerMultiplayer';
import type { AdminPowerConfig } from '../three/BarangayWorld';
import { robloxAudio } from '../audio/robloxAudio';

interface AdminPanelModalProps {
  adminUsername: string;
  adminRole: AdminRole;
  connectionMode: 'offline' | 'connecting' | 'host' | 'client';
  powers: AdminPowerConfig;
  remotePlayers: RemotePlayerState[];
  onUpdatePowers: (next: Partial<AdminPowerConfig>) => void;
  onExecuteCommand: (rawCmd: string) => void;
  onTeleportBuilding: (buildingId: number) => void;
  onTeleportLandmark: (x: number, y: number, z: number, yaw?: number) => void;
  onTeleportToPeer: (peerId: string) => void;
  onTriggerVolcano: () => void;
  onTriggerAttacker: () => void;
  onAnnounce: (msg: string) => void;
  onSmitePlayer: (peerId: string) => void;
  onKickPlayer: (peerId: string, targetUsername: string) => void;
  onBanPlayer: (peerId: string, targetUsername: string) => void;
  onClose: () => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  adminUsername,
  adminRole,
  connectionMode,
  powers,
  remotePlayers,
  onUpdatePowers,
  onExecuteCommand,
  onTeleportBuilding,
  onTeleportLandmark,
  onTeleportToPeer,
  onTriggerVolcano,
  onTriggerAttacker,
  onAnnounce,
  onSmitePlayer,
  onKickPlayer,
  onBanPlayer,
  onClose,
}) => {
  const [cmdInput, setCmdInput] = useState('');
  const [announceInput, setAnnounceInput] = useState('');
  const isMai = adminRole === 'mai';

  const handleCmdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = cmdInput.trim();
    if (!val) return;
    onExecuteCommand(val.startsWith(';') ? val : `;${val}`);
    setCmdInput('');
    robloxAudio.playPop();
  };

  const handleAnnounceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = announceInput.trim();
    if (!val) return;
    onAnnounce(val);
    setAnnounceInput('');
    robloxAudio.playPop();
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-12 z-40 flex justify-center px-3"
      data-testid="admin-panel-modal"
      role="region"
      aria-label="Roblox HD Admin Bar"
    >
      <div
        className={`pointer-events-auto w-full max-w-5xl rounded-2xl bg-[#181b21]/96 border-2 p-3.5 text-white shadow-2xl ${
          isMai ? 'border-pink-400/75' : 'border-amber-400/75'
        }`}
      >
        {/* Header & Chat Command Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl text-slate-950 shadow ${
                isMai
                  ? 'bg-gradient-to-br from-pink-400 via-rose-300 to-amber-300'
                  : 'bg-amber-400'
              }`}
            >
              <Crown className="h-4 w-4" />
            </span>
            <div>
              <p
                className={`font-display text-sm font-bold leading-tight ${
                  isMai ? 'text-pink-300' : 'text-amber-300'
                }`}
              >
                HD Admin Bar — [ADMIN] {adminUsername}
              </p>
              <p className="text-[11px] text-slate-400">
                Global World · Mode:{' '}
                <span className="uppercase font-bold text-emerald-400">
                  {connectionMode}
                </span>
              </p>
            </div>
          </div>

          <form onSubmit={handleCmdSubmit} className="flex flex-1 min-w-[240px] max-w-md items-center gap-1.5">
            <div className="relative flex-1">
              <Terminal className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-amber-300" />
              <input
                type="text"
                data-testid="admin-command-input"
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                placeholder=";fly, ;speed 0.5, ;carspeed 1, ;giant, ;noclip..."
                className="w-full rounded-lg bg-slate-900 border border-white/15 focus:border-amber-400 focus:outline-none pl-8 pr-3 py-1.5 text-xs font-mono-num text-white placeholder:text-slate-500"
              />
            </div>
            <button
              type="submit"
              data-testid="admin-command-run"
              className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-extrabold text-slate-950 cursor-pointer shrink-0"
            >
              Run ;
            </button>
          </form>

          <button
            type="button"
            aria-label="Close Admin Bar"
            onClick={() => {
              robloxAudio.playClick();
              onClose();
            }}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Power Toggles Row */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
          {/* Fly Mode */}
          <button
            type="button"
            data-testid="admin-fly-btn"
            onClick={() => {
              robloxAudio.playClick();
              onUpdatePowers({ flyMode: !powers.flyMode });
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold cursor-pointer border ${
              powers.flyMode
                ? 'bg-sky-500 border-sky-300 text-slate-950'
                : 'bg-slate-800 border-white/10 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Plane className="h-3.5 w-3.5" />
            <span>Fly [G]: {powers.flyMode ? 'ON' : 'OFF'}</span>
          </button>

          {/* Walk Speed Presets */}
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-white/10 p-1"
            aria-label="Walk Speed Controls"
          >
            <Zap className="h-3.5 w-3.5 text-amber-400 ml-1" />
            <span className="text-[10px] font-bold uppercase text-slate-400 pr-0.5">
              Walk:
            </span>
            {[0.25, 0.5, 1, 2.5, 5].map((spd) => (
              <button
                key={spd}
                type="button"
                data-testid={`admin-speed-${spd}`}
                onClick={() => {
                  robloxAudio.playClick();
                  onUpdatePowers({ speedMultiplier: spd });
                }}
                className={`rounded px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  Math.abs(powers.speedMultiplier - spd) < 0.05
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* Car Speed Presets */}
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-white/10 p-1"
            aria-label="Car Speed Controls"
          >
            <Car className="h-3.5 w-3.5 text-sky-400 ml-1" />
            <span className="text-[10px] font-bold uppercase text-slate-400 pr-0.5">
              Car:
            </span>
            {[0.25, 0.5, 1, 2, 3].map((spd) => (
              <button
                key={spd}
                type="button"
                data-testid={`admin-carspeed-${spd}`}
                onClick={() => {
                  robloxAudio.playClick();
                  onUpdatePowers({ carSpeedMultiplier: spd });
                }}
                className={`rounded px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  Math.abs(powers.carSpeedMultiplier - spd) < 0.05
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* Super Jump */}
          <button
            type="button"
            data-testid="admin-jump-btn"
            onClick={() => {
              robloxAudio.playClick();
              onUpdatePowers({ jumpMultiplier: powers.jumpMultiplier > 1 ? 1 : 2 });
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold cursor-pointer border ${
              powers.jumpMultiplier > 1
                ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                : 'bg-slate-800 border-white/10 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <span>Jump {powers.jumpMultiplier > 1 ? '2x' : '1x'}</span>
          </button>

          {/* Noclip */}
          <button
            type="button"
            data-testid="admin-noclip-btn"
            onClick={() => {
              robloxAudio.playClick();
              onUpdatePowers({ noclip: !powers.noclip });
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold cursor-pointer border ${
              powers.noclip
                ? 'bg-violet-500 border-violet-300 text-white'
                : 'bg-slate-800 border-white/10 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Ghost className="h-3.5 w-3.5" />
            <span>Noclip: {powers.noclip ? 'ON' : 'OFF'}</span>
          </button>

          {/* Avatar Size Changer */}
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-white/10 p-1">
            <Maximize2 className="h-3.5 w-3.5 text-pink-400 ml-1" />
            {[
              { label: 'Mini 0.5x', scale: 0.5 },
              { label: 'Normal 1x', scale: 1 },
              { label: 'Giant 3x', scale: 3 },
            ].map((item) => (
              <button
                key={item.scale}
                type="button"
                data-testid={`admin-size-${item.scale}`}
                onClick={() => {
                  robloxAudio.playPop();
                  onUpdatePowers({ avatarScale: item.scale });
                }}
                className={`rounded px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  Math.abs(powers.avatarScale - item.scale) < 0.05
                    ? 'bg-pink-500 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* World Triggers */}
          <button
            type="button"
            data-testid="admin-erupt-btn"
            onClick={() => {
              onTriggerVolcano();
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-orange-600 hover:bg-orange-500 px-2.5 py-1.5 font-bold text-white cursor-pointer"
          >
            <Flame className="h-3.5 w-3.5" />
            <span>Erupt Volcano</span>
          </button>

          <button
            type="button"
            data-testid="admin-attacker-btn"
            onClick={() => {
              onTriggerAttacker();
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-500 px-2.5 py-1.5 font-bold text-white cursor-pointer"
          >
            <Skull className="h-3.5 w-3.5" />
            <span>Spawn Attacker</span>
          </button>
        </div>

        {/* Teleports & Server Announcement */}
        <div className="mt-2.5 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-2.5">
          {/* Instant Teleports */}
          <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
              <MapPin className="h-3 w-3 text-emerald-400" />
              <span>Instant Teleports (Buildings &amp; Landmarks)</span>
            </p>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => onTeleportBuilding(0)}
                className="rounded-md bg-slate-800 hover:bg-slate-700 px-2 py-1 text-[11px] font-bold text-red-300 cursor-pointer"
              >
                {STARTER_HOUSE.shortLabel}
              </button>
              {BUILDINGS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onTeleportBuilding(b.id)}
                  className="rounded-md bg-slate-800 hover:bg-slate-700 px-2 py-1 text-[11px] font-bold text-sky-300 cursor-pointer"
                >
                  [{b.id}] {b.shortLabel}
                </button>
              ))}
              {LANDMARK_TELEPORTS.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => onTeleportLandmark(lm.x, lm.y, lm.z, lm.yaw)}
                  className="rounded-md bg-slate-800 hover:bg-slate-700 px-2 py-1 text-[11px] font-bold text-emerald-300 cursor-pointer"
                >
                  {lm.label}
                </button>
              ))}
            </div>
          </div>

          {/* Server Announcement + Players Moderation */}
          <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2 space-y-2">
            <form onSubmit={handleAnnounceSubmit} className="flex items-center gap-1.5">
              <Megaphone className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <input
                type="text"
                data-testid="admin-announce-input"
                value={announceInput}
                onChange={(e) => setAnnounceInput(e.target.value)}
                placeholder="Server announcement..."
                className="flex-1 rounded-md bg-slate-950 border border-white/15 px-2.5 py-1 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-amber-400 hover:bg-amber-300 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 cursor-pointer"
              >
                Send
              </button>
            </form>

            <div className="max-h-24 overflow-y-auto codex-scroll">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                <Users className="h-3 w-3 text-sky-400" />
                <span>Players ({remotePlayers.length})</span>
              </p>
              {remotePlayers.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  Walang ibang player pa. Gamitin ang Command Bar o Teleports!
                </p>
              ) : (
                <div className="space-y-1">
                  {remotePlayers.map((p) => (
                    <div
                      key={p.peerId}
                      className="flex items-center justify-between gap-1.5 rounded bg-slate-950/90 px-2 py-1 text-[11px]"
                    >
                      <span className="font-bold text-white truncate max-w-[90px]">
                        {p.username}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTeleportToPeer(p.peerId)}
                          className="rounded bg-sky-600 hover:bg-sky-500 px-1.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                        >
                          TP
                        </button>
                        <button
                          type="button"
                          onClick={() => onSmitePlayer(p.peerId)}
                          className="rounded bg-orange-600 hover:bg-orange-500 px-1.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                        >
                          Smite
                        </button>
                        <button
                          type="button"
                          onClick={() => onKickPlayer(p.peerId, p.username)}
                          className="inline-flex items-center gap-0.5 rounded bg-amber-500 hover:bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 cursor-pointer"
                        >
                          <UserMinus className="h-2.5 w-2.5" />
                          Kick
                        </button>
                        <button
                          type="button"
                          onClick={() => onBanPlayer(p.peerId, p.username)}
                          className="inline-flex items-center gap-0.5 rounded bg-red-600 hover:bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                        >
                          <Ban className="h-2.5 w-2.5" />
                          Ban
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface KickedBannedModalProps {
  kind: 'kick' | 'ban';
  reason: string;
  onReturnToLogin: () => void;
}

export const KickedBannedModal: React.FC<KickedBannedModalProps> = ({
  kind,
  reason,
  onReturnToLogin,
}) => (
  <div
    data-testid="kicked-banned-modal"
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 text-white"
  >
    <div className="w-full max-w-md rounded-2xl bg-[#1f2227] border-2 border-red-500/70 p-6 text-center shadow-2xl space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-600/20 text-red-400">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h3 className="font-display text-2xl font-bold text-red-400">
        {kind === 'ban' ? 'Banned from World' : 'Kicked from World'}
      </h3>
      <p className="text-sm text-slate-200">{reason}</p>
      <button
        type="button"
        onClick={onReturnToLogin}
        className="w-full rounded-xl bg-red-600 hover:bg-red-500 px-5 py-3 text-sm font-bold text-white cursor-pointer"
      >
        Bumalik sa Login
      </button>
    </div>
  </div>
);
