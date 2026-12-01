import React from 'react';
import {
  Bird,
  BookOpen,
  Car,
  Compass,
  Crosshair,
  Crown,
  Flame,
  Home,
  Lightbulb,
  LogOut,
  Map as MapIcon,
  Megaphone,
  MessageSquare,
  MonitorPlay,
  Moon,
  Plane,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  BUILDINGS,
  EMOTE_LIST,
  NAMED_NPCS,
  POWERPOINT_DECKS,
  STARTER_HOUSE,
  type EmoteId,
} from '../data/aralin7Data';
import type { AdminRole, DayNightState, InteractableTarget } from '../game/logic';
import type {
  CameraViewMode,
  ExplorePromptProjection,
  ProjectedBubble,
  ProjectedNpcAnchor,
  ProjectedPlayerTag,
  ProjectedWorldCallout,
} from '../three/BarangayWorld';
import { robloxAudio } from '../audio/robloxAudio';
import {
  ActiveNpcHeadBubble,
  PersistentNpcPowerPointBubble,
} from './NpcHeadBubble';

interface RobloxHudProps {
  viewMode: CameraViewMode;
  activeBuildingId: number;
  insideBuildingId: number | null;
  visitedBuildings: number[];
  isometricBubbles: ProjectedBubble[];
  explorePrompt: ExplorePromptProjection | null;
  npcAnchors: ProjectedNpcAnchor[];
  remoteTags: ProjectedPlayerTag[];
  worldCallouts: ProjectedWorldCallout[];
  activeNpcId: string | null;
  talkedNpcIds: string[];
  isDrivingCar: boolean;
  tricycleMode: 'auto' | 'drive' | null;
  headlightsOn: boolean;
  rifleEquipped: boolean;
  isScoped: boolean;
  birdsHit: number;
  attackerActive: boolean;
  attackersDefeated: number;
  tahoBoostSec: number;
  activeEmote: EmoteId | null;
  dayNight: DayNightState;
  username: string;
  adminRole: AdminRole;
  flyMode: boolean;
  playerCount: number;
  announcement: { message: string; sender: string } | null;
  chatOpen: boolean;
  soundEnabled: boolean;
  shiftLock: boolean;
  fov: number;
  hudHidden: boolean;
  onToggleHudHidden: () => void;
  onToggleChat: () => void;
  onToggleSound: () => void;
  onToggleShiftLock: () => void;
  onToggleHeadlights: () => void;
  onToggleRifle: () => void;
  onSpawnAttacker: () => void;
  onOpenEmotes: () => void;
  onStopEmote: () => void;
  onToggleAdmin: () => void;
  onOpenSettings: () => void;
  onSwitchToIsometric: () => void;
  onStartExplore: () => void;
  onSelectBuildingBubble: (buildingId: number) => void;
  onOpenCodex: () => void;
  onInteractTarget: (target: InteractableTarget) => void;
  onOpenDeckDirect: (deckId: string) => void;
  onNpcTypingChange: (typing: boolean) => void;
  onNpcDone: (npcId: string) => void;
  onOpenNpcPowerPoint: (npcId: string) => void;
  onExitCar: () => void;
  onHonkCar: () => void;
  onOpenMatchstickGame: () => void;
  onToggleTricycleMode: () => void;
  onExitTricycle: () => void;
  onLeaveWorld: () => void;
}

export const RobloxHud: React.FC<RobloxHudProps> = React.memo(({
  viewMode,
  activeBuildingId,
  insideBuildingId,
  visitedBuildings,
  isometricBubbles,
  explorePrompt,
  npcAnchors,
  remoteTags,
  worldCallouts,
  activeNpcId,
  talkedNpcIds,
  isDrivingCar,
  tricycleMode,
  headlightsOn,
  rifleEquipped,
  isScoped,
  birdsHit,
  attackerActive,
  attackersDefeated,
  tahoBoostSec,
  activeEmote,
  dayNight,
  username,
  adminRole,
  flyMode,
  playerCount,
  announcement,
  chatOpen,
  soundEnabled,
  shiftLock,
  fov,
  hudHidden,
  onToggleHudHidden,
  onToggleChat,
  onToggleSound,
  onToggleShiftLock,
  onToggleHeadlights,
  onToggleRifle,
  onSpawnAttacker,
  onOpenEmotes,
  onStopEmote,
  onToggleAdmin,
  onOpenSettings,
  onSwitchToIsometric,
  onStartExplore,
  onSelectBuildingBubble,
  onOpenCodex,
  onInteractTarget,
  onOpenDeckDirect,
  onNpcTypingChange,
  onNpcDone,
  onOpenNpcPowerPoint,
  onExitCar,
  onHonkCar,
  onOpenMatchstickGame,
  onToggleTricycleMode,
  onExitTricycle,
  onLeaveWorld,
}) => {
  const isAdmin = adminRole !== null;
  const isMai = adminRole === 'mai';

  const currentBuilding =
    insideBuildingId === 0
      ? STARTER_HOUSE
      : BUILDINGS.find((b) => b.id === (insideBuildingId ?? activeBuildingId)) ||
        BUILDINGS[0];

  const insideDecks =
    insideBuildingId !== null && insideBuildingId > 0
      ? Object.values(POWERPOINT_DECKS).filter(
          (d) => d.buildingId === insideBuildingId
        )
      : [];

  const activeEmoteLabel =
    EMOTE_LIST.find((e) => e.id === activeEmote)?.name ?? null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* 1. Floating 3D-Projected House Topic Nametags (Isometric Aerial Entry View — Houses 1–4) */}
      {viewMode === 'isometric' &&
        isometricBubbles.map((b) => {
          if (!b.visible) return null;
          const building = BUILDINGS.find((item) => item.id === b.buildingId);
          if (!building) return null;
          const isVisited = visitedBuildings.includes(building.id);

          return (
            <button
              key={building.id}
              type="button"
              data-testid={`iso-bubble-${building.id}`}
              aria-label={`${building.houseOrderLabel}: ${building.shortLabel} - ${building.lessonTitle}`}
              onClick={() => {
                robloxAudio.playPop();
                onSelectBuildingBubble(building.id);
              }}
              style={{
                left: `${b.x}px`,
                top: `${b.y}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="pointer-events-auto absolute z-20 group flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div
                className={`flex flex-col items-start gap-0.5 rounded-xl px-2.5 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.42)] border-2 transition-transform group-hover:scale-105 ${
                  isVisited
                    ? 'bg-emerald-50/95 border-emerald-500 text-slate-900'
                    : 'bg-white/95 border-slate-200 text-slate-900'
                }`}
              >
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className="inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm"
                    style={{ backgroundColor: building.accentHex }}
                  >
                    {building.houseOrderLabel}
                  </span>
                  <span className="text-[11px] font-extrabold leading-tight text-slate-900">
                    {building.shortLabel}
                  </span>
                  {isVisited && (
                    <span className="text-[10px] font-extrabold text-emerald-700">✓</span>
                  )}
                </div>
                <p className="max-w-[215px] text-left text-[10px] font-semibold leading-snug text-slate-600">
                  {building.lessonTitle}
                </p>
              </div>
              <div className="h-0 w-0 border-x-[7px] border-t-[9px] border-x-transparent border-t-white drop-shadow" />
            </button>
          );
        })}

      {/* 2A. Head-Anchored NPC Speech Bubbles, Persistent PowerPoint Bubbles & Nametags */}
      {viewMode === 'explore' &&
        npcAnchors.map((anchor) => {
          if (!anchor.visible) return null;

          if (activeNpcId === anchor.npcId) {
            return (
              <ActiveNpcHeadBubble
                key={anchor.npcId}
                npcId={anchor.npcId}
                x={anchor.x}
                y={anchor.y}
                onTypingChange={onNpcTypingChange}
                onDone={onNpcDone}
              />
            );
          }

          if (talkedNpcIds.includes(anchor.npcId)) {
            return (
              <PersistentNpcPowerPointBubble
                key={anchor.npcId}
                npcId={anchor.npcId}
                name={anchor.name}
                x={anchor.x}
                y={anchor.y}
                onOpenPowerPoint={onOpenNpcPowerPoint}
              />
            );
          }

          return (
            <div
              key={anchor.npcId}
              data-testid={`nametag-${anchor.npcId}`}
              style={{
                left: `${anchor.x}px`,
                top: `${anchor.y}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="pointer-events-none absolute z-10 flex flex-col items-center"
            >
              <div className="rounded-lg bg-[#191b1d]/90 border border-white/30 px-2.5 py-1 text-center shadow-lg">
                <p className="font-display text-xs font-bold text-white leading-tight whitespace-nowrap">
                  {anchor.name}
                </p>
                <p className="text-[10px] font-medium text-emerald-300 leading-tight whitespace-nowrap">
                  {anchor.role}
                </p>
              </div>
            </div>
          );
        })}

      {/* 2B. Floating Remote Player Usernames & Dual-Styled [ADMIN] Badges */}
      {viewMode === 'explore' &&
        remoteTags.map((tag) => {
          if (!tag.visible) return null;
          const tagIsMai = tag.adminRole === 'mai';
          return (
            <div
              key={tag.id}
              style={{
                left: `${tag.x}px`,
                top: `${tag.y}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className={`pointer-events-none absolute z-10 flex items-center gap-1 rounded-md bg-[#191b1d]/90 px-2 py-0.5 shadow-lg border ${
                tagIsMai
                  ? 'border-pink-400/70'
                  : tag.isAdmin
                    ? 'border-amber-400/70'
                    : 'border-white/30'
              }`}
            >
              {tag.isAdmin && (
                <span
                  className={`rounded px-1 py-0.2 text-[9px] font-extrabold text-slate-950 ${
                    tagIsMai
                      ? 'bg-gradient-to-r from-pink-400 via-rose-300 to-amber-300'
                      : 'bg-amber-400'
                  }`}
                >
                  ADMIN
                </span>
              )}
              <span
                className={`font-display text-[11px] font-bold whitespace-nowrap ${
                  tagIsMai
                    ? 'text-pink-200'
                    : tag.isAdmin
                      ? 'text-amber-300'
                      : 'text-white'
                }`}
              >
                {tag.username}
              </span>
            </div>
          );
        })}

      {/* 2C. Floating World Callouts (Para Po!, Talking/Annoyed/Angry Pedestrians, Magtataho, TNT, Attacker Alert) */}
      {viewMode === 'explore' &&
        worldCallouts.map((c) => {
          if (!c.visible) return null;
          if (
            c.id.includes('para-bubble') ||
            c.id.includes('huss-bubble') ||
            c.id.includes('boom-bubble') ||
            c.id.includes('indeum-bubble')
          ) {
            const isBoom = c.id.includes('boom-bubble');
            const isHuss = c.id.includes('huss-bubble');
            const isIndeum = c.id.includes('indeum-bubble');
            return (
              <div
                key={c.id}
                data-testid={
                  isBoom
                    ? 'boom-speech-bubble'
                    : isHuss
                      ? 'huss-speech-bubble'
                      : isIndeum
                        ? 'indeum-speech-bubble'
                        : 'para-po-speech-bubble'
                }
                style={{
                  left: `${c.x}px`,
                  top: `${c.y}px`,
                  transform: 'translate(-50%, -100%)',
                }}
                className="pointer-events-none absolute z-20 flex flex-col items-center"
              >
                <div
                  className={`rounded-2xl border-2 px-3.5 py-1.5 font-display text-xs font-extrabold shadow-xl max-w-[250px] text-center ${
                    isBoom
                      ? 'bg-gradient-to-r from-orange-600 via-amber-500 to-yellow-400 border-amber-200 text-slate-950 animate-pulse'
                      : isHuss
                        ? 'bg-white border-orange-500 text-slate-950'
                        : isIndeum
                          ? 'bg-indigo-950/95 border-sky-400 text-sky-100'
                          : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  {c.text}
                </div>
                <div
                  className={`h-0 w-0 border-x-[7px] border-t-[9px] border-x-transparent drop-shadow ${
                    isBoom
                      ? 'border-t-amber-400'
                      : isIndeum
                        ? 'border-t-indigo-950'
                        : 'border-t-white'
                  }`}
                />
              </div>
            );
          }
          if (c.id.startsWith('ped-casual-') || c.id.startsWith('ped-annoyed-')) {
            const isAnnoyed = c.id.startsWith('ped-annoyed-');
            return (
              <div
                key={c.id}
                data-testid="ped-speech-bubble"
                style={{
                  left: `${c.x}px`,
                  top: `${c.y}px`,
                  transform: 'translate(-50%, -100%)',
                }}
                className="pointer-events-none absolute z-10 flex flex-col items-center"
              >
                <div
                  className={`rounded-2xl px-3 py-1.5 text-xs font-bold shadow-xl border-2 whitespace-nowrap ${
                    isAnnoyed
                      ? 'bg-amber-50 border-amber-400 text-slate-950'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  {c.text}
                </div>
                <div
                  className={`h-0 w-0 border-x-[6px] border-t-[8px] border-x-transparent drop-shadow ${
                    isAnnoyed ? 'border-t-amber-50' : 'border-t-white'
                  }`}
                />
              </div>
            );
          }
          const isDanger =
            c.id === 'tnt-fuse' ||
            c.id === 'attacker-alert' ||
            c.id.startsWith('ped-attacker-');
          return (
            <div
              key={c.id}
              data-testid={c.id.startsWith('ped-attacker-') ? 'ped-attacker-bubble' : undefined}
              style={{
                left: `${c.x}px`,
                top: `${c.y}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className={`pointer-events-none absolute z-10 rounded-xl px-3 py-1.5 text-xs font-bold shadow-lg border whitespace-nowrap ${
                isDanger
                  ? 'bg-red-950/95 border-red-400 text-amber-200'
                  : 'bg-amber-50/95 border-amber-500 text-slate-900'
              }`}
            >
              {c.text}
            </div>
          );
        })}

      {/* 2D. [E] ProximityPrompt over nearest Car, Tricycle, Magtataho, TNT, PPT Screen, or Named NPC */}
      {viewMode === 'explore' &&
        !isDrivingCar &&
        tricycleMode === null &&
        activeNpcId === null &&
        explorePrompt &&
        explorePrompt.visible && (
          <button
            type="button"
            data-testid="proximity-prompt"
            onClick={() => {
              robloxAudio.playPop();
              onInteractTarget(explorePrompt.target);
            }}
            style={{
              left: `${explorePrompt.x}px`,
              top: `${explorePrompt.y}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-auto absolute z-20 flex items-center gap-2.5 rounded-xl bg-[#191b1d]/95 hover:bg-[#232527] border-2 border-white/85 px-3.5 py-2 text-white shadow-2xl cursor-pointer transition-transform hover:scale-105"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white font-display text-sm font-bold text-slate-900">
              E
            </span>
            <span className="text-xs font-bold whitespace-nowrap">
              {explorePrompt.target.promptText}
            </span>
          </button>
        )}

      {/* 2E. Authentic Roblox Shift-Lock Center Reticle (when not scoped) */}
      {viewMode === 'explore' && shiftLock && !isScoped && (
        <div
          data-testid="shift-lock-reticle"
          className="pointer-events-none fixed inset-0 flex items-center justify-center z-10"
        >
          <svg
            viewBox="0 0 44 44"
            className="h-9 w-9 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]"
            aria-hidden="true"
          >
            {/* Outer dark outline + white Roblox Shift-Lock split ring */}
            <circle
              cx="22"
              cy="22"
              r="11.5"
              fill="none"
              stroke="rgba(15,23,42,0.75)"
              strokeWidth="4.2"
              strokeDasharray="13 5"
              strokeDashoffset="3"
            />
            <circle
              cx="22"
              cy="22"
              r="11.5"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.1"
              strokeDasharray="13 5"
              strokeDashoffset="3"
            />
            {/* Top padlock shackle accent */}
            <path
              d="M19 9.5 V7.8 A3 3 0 0 1 25 7.8 V9.5"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Crisp center aiming dot */}
            <circle cx="22" cy="22" r="2.7" fill="#0f172a" />
            <circle cx="22" cy="22" r="1.8" fill="#38bdf8" />
          </svg>
        </div>
      )}

      {/* 2F. Global Server Announcement Banner (Positioned cleanly above hotbar so Admin Bar never covers it) */}
      {announcement && (
        <div
          data-testid="server-announcement-banner"
          className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-4"
        >
          <div className="flex items-center gap-2.5 rounded-xl bg-[#191b1d]/95 border-2 border-amber-400 px-5 py-2.5 text-white shadow-2xl">
            <Megaphone className="h-4 w-4 text-amber-400 shrink-0" />
            <p className="text-sm font-bold">
              <span className="text-amber-300">[{announcement.sender}]:</span>{' '}
              {announcement.message}
            </p>
          </div>
        </div>
      )}

      {/* 3. TOP BAR: Roblox Logo Toggle + Top-Left & Top-Right HUD Controls */}
      <div className="flex flex-wrap items-center justify-between gap-1 px-2 py-1.5 max-w-full">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 min-w-0 max-w-full py-0.5">
          <button
            type="button"
            data-testid="toggle-hud-btn"
            aria-label={hudHidden ? 'Show Roblox HUD' : 'Hide Roblox HUD'}
            title={hudHidden ? 'Ipakita ang HUD Bars' : 'Itago ang HUD Bars'}
            onClick={() => {
              robloxAudio.playClick();
              onToggleHudHidden();
            }}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-white shadow-lg cursor-pointer transition-colors ${
              hudHidden
                ? 'bg-[#191b1d]/75 hover:bg-[#191b1d]/95 border-emerald-400/60 ring-1 ring-emerald-400/40'
                : 'bg-[#191b1d]/92 hover:bg-[#2a2d31] border-white/15'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white" aria-hidden="true">
              <path d="M5.2 2.5L21.5 6.8L18.8 21.5L2.5 17.2L5.2 2.5ZM9.7 9.4L8.9 13.8L13.3 14.9L14.2 10.5L9.7 9.4Z" />
            </svg>
          </button>

          {!hudHidden && (
            <>

          <button
            type="button"
            data-testid="leave-world-btn"
            title="Lumabas sa mundo at bumalik sa Start Screen"
            onClick={() => {
              robloxAudio.playClick();
              onLeaveWorld();
            }}
            className="flex h-8 items-center gap-1 rounded-lg bg-red-600/90 hover:bg-red-500 border border-red-300/35 px-2 text-[11px] font-bold text-white shadow-lg cursor-pointer transition-colors whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Leave</span>
          </button>

          <button
            type="button"
            aria-label="Toggle Scholars Chat"
            onClick={() => {
              robloxAudio.playClick();
              onToggleChat();
            }}
            className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold shadow-lg cursor-pointer transition-colors whitespace-nowrap ${
              chatOpen
                ? 'bg-white text-slate-900 border-white'
                : 'bg-[#191b1d]/92 hover:bg-[#2a2d31] border-white/15 text-white'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Eksperto</span>
          </button>

          <button
            type="button"
            onClick={() => {
              robloxAudio.playTeleport();
              if (viewMode === 'explore') {
                onSwitchToIsometric();
              } else {
                onStartExplore();
              }
            }}
            className="flex h-8 items-center gap-1 rounded-lg bg-[#191b1d]/92 hover:bg-[#2a2d31] border border-white/15 px-2 text-[11px] font-bold text-white shadow-lg cursor-pointer transition-colors whitespace-nowrap"
          >
            {viewMode === 'explore' ? (
              <>
                <MapIcon className="h-3.5 w-3.5 text-sky-400" />
                <span>Map</span>
              </>
            ) : (
              <>
                <Compass className="h-3.5 w-3.5 text-emerald-400" />
                <span>Explore</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="open-codex"
            onClick={() => {
              robloxAudio.playPop();
              onOpenCodex();
            }}
            className="flex h-8 items-center gap-1 rounded-lg bg-[#00b06f] hover:bg-[#00c47c] px-2 text-[11px] font-bold text-white shadow-lg cursor-pointer transition-colors whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Codex</span>
          </button>

          <button
            type="button"
            data-testid="open-matchstick-game-btn"
            onClick={() => {
              robloxAudio.playPop();
              onOpenMatchstickGame();
            }}
            className="flex h-8 items-center gap-1 rounded-lg bg-[#191b1d]/92 hover:bg-[#2a2d31] border border-amber-400/50 px-2 text-[11px] font-bold text-amber-300 shadow-lg cursor-pointer transition-colors whitespace-nowrap"
          >
            <Flame className="h-3.5 w-3.5 text-orange-400" />
            <span>Matchstick</span>
          </button>

          {viewMode === 'explore' && (
            <>
              <button
                type="button"
                data-testid="shift-lock-btn"
                onClick={() => {
                  robloxAudio.playClick();
                  onToggleShiftLock();
                }}
                className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold shadow-lg cursor-pointer transition-colors whitespace-nowrap ${
                  shiftLock
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-[#191b1d]/92 hover:bg-[#2a2d31] border-white/15 text-slate-200'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>Shift: {shiftLock ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                data-testid="open-emotes-btn"
                onClick={() => {
                  robloxAudio.playClick();
                  onOpenEmotes();
                }}
                className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold shadow-lg cursor-pointer transition-colors whitespace-nowrap ${
                  activeEmote !== null
                    ? 'bg-amber-500 border-amber-300 text-slate-950'
                    : 'bg-[#191b1d]/92 hover:bg-[#2a2d31] border-white/15 text-amber-300'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Emotes [B]</span>
              </button>

              <button
                type="button"
                data-testid="toggle-rifle-btn"
                onClick={() => {
                  robloxAudio.playClick();
                  onToggleRifle();
                }}
                className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold shadow-lg cursor-pointer transition-colors whitespace-nowrap ${
                  rifleEquipped
                    ? 'bg-amber-600 border-amber-300 text-white'
                    : 'bg-[#191b1d]/92 hover:bg-[#2a2d31] border-white/15 text-slate-200'
                }`}
              >
                <Bird className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  Sniper [1] · {birdsHit}
                </span>
              </button>

              <button
                type="button"
                data-testid="spawn-attacker-btn"
                onClick={() => {
                  onSpawnAttacker();
                }}
                className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold shadow-lg cursor-pointer transition-colors whitespace-nowrap ${
                  attackerActive
                    ? 'bg-red-600 border-red-300 text-white animate-pulse'
                    : 'bg-[#191b1d]/92 hover:bg-red-950 border-red-500/40 text-red-300'
                }`}
              >
                <Skull className="h-3.5 w-3.5" />
                <span>
                  {attackerActive
                    ? 'Attacker!'
                    : `Attacker${attackersDefeated > 0 ? ` · ${attackersDefeated}` : ''}`}
                </span>
              </button>
            </>
          )}
            </>
          )}
        </div>

        {!hudHidden && (
        <div className="pointer-events-auto flex items-center gap-1 shrink-0 max-w-full overflow-x-auto no-scrollbar py-0.5">
          {/* Player Identity + Global World Pill */}
          <div
            data-testid="player-identity-badge"
            title="Shared Global Barangay World"
            className="flex h-8 items-center gap-1 rounded-lg bg-[#191b1d]/92 border border-white/15 px-2 text-[11px] font-bold text-white shadow-lg whitespace-nowrap"
          >
            {isAdmin && (
              <span
                data-testid="hud-admin-badge"
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950 ${
                  isMai
                    ? 'bg-gradient-to-r from-pink-400 via-rose-300 to-amber-300'
                    : 'bg-amber-400'
                }`}
              >
                <Crown className="h-2.5 w-2.5" />
                ADMIN
              </span>
            )}
            <span className={`max-w-[100px] truncate ${isMai ? 'text-pink-200' : isAdmin ? 'text-amber-300' : 'text-white'}`}>
              {username}
            </span>
            <span className="text-slate-400">·</span>
            <span className="inline-flex items-center gap-1 text-sky-300 font-mono-num">
              <Users className="h-3 w-3" />
              {playerCount}
            </span>
          </div>

          {isAdmin && (
            <button
              type="button"
              data-testid="open-admin-btn"
              onClick={() => {
                robloxAudio.playPop();
                onToggleAdmin();
              }}
              className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-extrabold text-slate-950 shadow-lg cursor-pointer whitespace-nowrap ${
                isMai
                  ? 'bg-gradient-to-r from-pink-400 via-rose-300 to-amber-300 hover:brightness-105'
                  : 'bg-amber-400 hover:bg-amber-300'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin [P]</span>
            </button>
          )}

          {flyMode && (
            <div className="flex h-8 items-center gap-1 rounded-lg bg-sky-500 px-2 text-[11px] font-extrabold text-slate-950 shadow-lg whitespace-nowrap">
              <Plane className="h-3.5 w-3.5" />
              <span>Fly</span>
            </div>
          )}

          {/* Day / Night Clock Pill */}
          <div
            data-testid="day-night-hud"
            className="flex h-8 items-center gap-1 rounded-lg bg-[#191b1d]/92 border border-white/15 px-2 text-[11px] font-bold text-white shadow-lg whitespace-nowrap"
          >
            {dayNight.isNight ? (
              <Moon className="h-3.5 w-3.5 text-indigo-300" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span className="font-mono-num">{dayNight.clockLabel}</span>
            <span className="hidden 2xl:inline text-[11px] text-slate-300">
              · {dayNight.phaseLabel}
            </span>
          </div>

          {viewMode === 'explore' && isDrivingCar && (
            <>
              <button
                type="button"
                data-testid="honk-car-btn"
                onClick={onHonkCar}
                className="flex h-8 items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 border border-amber-200/40 px-2 text-[11px] font-extrabold text-slate-950 shadow-lg cursor-pointer whitespace-nowrap"
              >
                <Megaphone className="h-3.5 w-3.5" />
                <span>Horn [H]</span>
              </button>

              <button
                type="button"
                data-testid="toggle-headlights-btn"
                onClick={() => {
                  robloxAudio.playClick();
                  onToggleHeadlights();
                }}
                className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold shadow-lg cursor-pointer whitespace-nowrap ${
                  headlightsOn
                    ? 'bg-amber-400 border-amber-200 text-slate-950'
                    : 'bg-[#191b1d]/92 border-white/15 text-slate-200'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Lights [L]</span>
              </button>

              <button
                type="button"
                data-testid="exit-car-btn"
                onClick={onExitCar}
                className="flex h-8 items-center gap-1 rounded-lg bg-red-600 hover:bg-red-500 border border-red-300/40 px-2 text-[11px] font-bold text-white shadow-lg cursor-pointer whitespace-nowrap"
              >
                <Car className="h-3.5 w-3.5" />
                <span>Exit [E]</span>
              </button>
            </>
          )}

          {viewMode === 'explore' && tricycleMode !== null && (
            <>
              <button
                type="button"
                data-testid="tricycle-mode-btn"
                onClick={() => {
                  robloxAudio.playClick();
                  onToggleTricycleMode();
                }}
                className="flex h-8 items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-300/40 px-2.5 text-[11px] font-bold text-white shadow-lg cursor-pointer whitespace-nowrap"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>{tricycleMode === 'auto' ? 'Auto Tour (Drive?)' : 'Manual WASD (Auto?)'}</span>
              </button>

              <button
                type="button"
                data-testid="exit-tricycle-btn"
                onClick={onExitTricycle}
                className="flex h-8 items-center gap-1 rounded-lg bg-red-600 hover:bg-red-500 border border-red-300/40 px-2.5 text-[11px] font-bold text-white shadow-lg cursor-pointer whitespace-nowrap"
              >
                <Car className="h-3.5 w-3.5" />
                <span>Baba [E]</span>
              </button>
            </>
          )}

          {viewMode === 'explore' &&
            !isDrivingCar &&
            tricycleMode === null &&
            insideBuildingId !== null && (
              <div className="flex h-8 items-center gap-1 rounded-lg bg-[#191b1d]/92 border border-white/15 px-2 text-[11px] font-bold text-white shadow-lg whitespace-nowrap">
                <span
                  className="inline-block h-2 w-2 rounded-sm"
                  style={{ backgroundColor: currentBuilding.accentHex }}
                />
                <span>{currentBuilding.shortLabel}</span>
              </div>
            )}

          {viewMode === 'explore' &&
            insideDecks.map((deck) => (
              <button
                key={deck.id}
                type="button"
                data-testid={`quick-ppt-${deck.id}`}
                onClick={() => {
                  robloxAudio.playPop();
                  onOpenDeckDirect(deck.id);
                }}
                className="flex h-8 items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-500 px-2 text-[11px] font-bold text-white shadow-lg cursor-pointer whitespace-nowrap"
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                <span>{deck.screenCode}</span>
              </button>
            ))}

          <button
            type="button"
            data-testid="hud-settings-btn"
            onClick={() => {
              robloxAudio.playClick();
              onOpenSettings();
            }}
            className="flex h-8 items-center gap-1 rounded-lg bg-[#191b1d]/92 hover:bg-[#2a2d31] border border-white/15 px-2 text-[11px] font-bold text-white shadow-lg cursor-pointer whitespace-nowrap"
          >
            <Settings className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-mono-num">FOV {fov}°</span>
          </button>

          <button
            type="button"
            aria-label={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
            onClick={onToggleSound}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#191b1d]/92 hover:bg-[#2a2d31] border border-white/15 text-white shadow-lg cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            )}
          </button>
        </div>
        )}
      </div>

      {/* Collapsible Named Scholars Directory Drawer + Active Status Badges */}
      {!hudHidden ? (
      <div className="flex items-start justify-between px-3">
        {chatOpen ? (
          <div className="pointer-events-auto mb-auto w-80 max-w-[90vw] rounded-xl bg-[#191b1d]/95 border border-white/15 p-3 text-xs text-slate-200 shadow-2xl">
            <p className="font-bold text-emerald-400 mb-2">
              Mga Eksperto at May-Akda sa Aralin 7
            </p>
            <div className="space-y-1.5 max-h-48 overflow-y-auto codex-scroll pr-1">
              {NAMED_NPCS.map((npc) => (
                <button
                  key={npc.id}
                  type="button"
                  onClick={() => {
                    robloxAudio.playPop();
                    onSelectBuildingBubble(npc.buildingId);
                  }}
                  className="w-full text-left rounded-lg bg-slate-800/80 hover:bg-slate-700/90 px-2.5 py-2 transition-colors cursor-pointer"
                >
                  <p className="font-bold text-white">
                    {npc.name}{' '}
                    <span className="text-emerald-400">(Gusali {npc.buildingId})</span>
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5">{npc.role}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div />
        )}

        <div className="flex flex-col items-end gap-1.5">
          {tahoBoostSec > 0 && (
            <div
              data-testid="taho-boost-badge"
              className="pointer-events-none flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 shadow-lg"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Taho Speed Boost 1.55x · {tahoBoostSec}s</span>
            </div>
          )}

          {activeEmoteLabel && (
            <button
              type="button"
              data-testid="active-emote-badge"
              onClick={() => {
                robloxAudio.playClick();
                onStopEmote();
              }}
              className="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 border border-indigo-300/50 px-3 py-1.5 text-xs font-bold text-white shadow-lg cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{activeEmoteLabel} · Click to Stop</span>
            </button>
          )}
        </div>
      </div>
      ) : (
        <div />
      )}

      {/* 4. BOTTOM ROBLOX INVENTORY HOTBAR ([H] Bahay Ko + 4 Walk-In Buildings) */}
      {!hudHidden ? (
      <div className="flex flex-col items-center gap-1.5 p-2 sm:p-3">
        {viewMode === 'explore' && isDrivingCar ? (
          <div className="rounded-lg bg-red-950/95 border border-red-400/50 px-3 sm:px-4 py-1 text-[11px] sm:text-xs font-bold text-white shadow-lg text-center">
            Nagmamaneho ng Kotse · WASD / Joystick · [L] Lights · [E] Exit
          </div>
        ) : viewMode === 'explore' && tricycleMode !== null ? (
          <div className="rounded-lg bg-emerald-950/95 border border-emerald-400/50 px-3 sm:px-4 py-1 text-[11px] sm:text-xs font-bold text-white shadow-lg text-center">
            Nakasakay sa Tricycle · {tricycleMode === 'auto' ? 'Auto Tour sa Kalsada' : 'Drive'} · [E] Baba
          </div>
        ) : viewMode === 'isometric' ? (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              data-testid="spawn-world2-btn"
              onClick={() => {
                robloxAudio.playPop();
                onStartExplore();
              }}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-300 px-4 py-1.5 text-xs font-extrabold text-slate-950 shadow-lg cursor-pointer transition-transform hover:scale-105"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Explore Barangay Bacao ▶</span>
            </button>
            <div className="rounded-lg bg-[#191b1d]/90 border border-white/15 px-3.5 py-1.5 text-xs font-medium text-slate-200 shadow text-center">
              I-click ang <strong className="text-white">House Nametag</strong> (First–Fourth House) o pindutin ang <strong className="text-emerald-300">Explore</strong>.
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-[#191b1d]/85 border border-white/10 px-3.5 py-1 text-[11px] font-medium text-slate-200 shadow hidden sm:block">
            WASD Move · Right-Click Orbit · [E] Drive / Tricycle / Taho / TNT / PPT / NPC · [F]/[1] Car Sniper · [B] Emotes · [L] Lights
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 rounded-2xl bg-[#191b1d]/92 border border-white/15 p-1.5 sm:p-2 shadow-2xl max-w-full overflow-x-auto no-scrollbar">
          <button
            type="button"
            data-testid="hotbar-building-0"
            onClick={() => {
              robloxAudio.playClick();
              onSelectBuildingBubble(0);
            }}
            className={`relative flex items-center gap-2 rounded-xl px-3 py-2 text-left transition-all cursor-pointer shrink-0 ${
              viewMode === 'explore' && insideBuildingId === 0
                ? 'bg-white text-slate-900 shadow-md'
                : 'bg-[#2a2d31] hover:bg-[#383c42] text-white'
            }`}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-red-600 text-xs font-bold text-white shrink-0">
              <Home className="h-3.5 w-3.5" />
            </span>
            <div className="hidden md:block">
              <p className="text-xs font-bold leading-tight whitespace-nowrap">
                Bahay Ko
              </p>
              <p className="text-[10px] leading-tight text-slate-400">
                Key [H] · Car
              </p>
            </div>
          </button>

          {BUILDINGS.map((b) => {
            const isActive =
              viewMode === 'explore' &&
              (insideBuildingId === b.id ||
                (insideBuildingId === null && activeBuildingId === b.id));
            const isVisited = visitedBuildings.includes(b.id);
            return (
              <button
                key={b.id}
                type="button"
                data-testid={`hotbar-building-${b.id}`}
                onClick={() => {
                  robloxAudio.playClick();
                  onSelectBuildingBubble(b.id);
                }}
                className={`relative flex items-center gap-2 rounded-xl px-3 py-2 text-left transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-md'
                    : 'bg-[#2a2d31] hover:bg-[#383c42] text-white'
                }`}
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: b.accentHex }}
                >
                  {b.id}
                </span>
                <div className="hidden md:block">
                  <p
                    className={`text-xs font-bold leading-tight whitespace-nowrap ${
                      isActive ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {b.shortLabel}
                  </p>
                  <p
                    className={`text-[10px] leading-tight ${
                      isActive ? 'text-slate-600' : 'text-slate-400'
                    }`}
                  >
                    {isVisited ? 'Nabisita na' : b.id === 1 ? 'Click' : `Key [${b.id}]`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      ) : (
        <div />
      )}
    </div>
  );
});
