import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BUILDINGS,
  LANDMARK_TELEPORTS,
  type EmoteId,
} from './data/aralin7Data';
import { robloxAudio } from './audio/robloxAudio';
import {
  ENERGIZER_WALLS,
  findMatchingLockedWallIndex,
  findNextLockedWallIndex,
} from './game/energizerLogic';
import {
  computeDayNightState,
  DEFAULT_CAR_SPEED_MULTIPLIER,
  DEFAULT_DAY_START_PROGRESS,
  DEFAULT_WALK_SPEED_MULTIPLIER,
  generateAvatarAppearance,
  getAdminRole,
  parseAdminChatCommand,
  sanitizeUsername,
  type AdminRole,
  type AvatarAppearance,
  type DayNightState,
  type InteractableTarget,
} from './game/logic';
import {
  PeerMultiplayerClient,
  type RemotePlayerState,
} from './multiplayer/PeerMultiplayer';
import {
  BarangayWorld,
  type AdminPowerConfig,
  type CameraViewMode,
  type CutsceneTriggerInfo,
  type ExplorePromptProjection,
  type ProjectedBubble,
  type ProjectedNpcAnchor,
  type ProjectedPlayerTag,
  type ProjectedWorldCallout,
} from './three/BarangayWorld';
import { EnergizerWorld, type EnergizerEmoteBubble } from './three/EnergizerWorld';
import { LauncherOverlay, WORLD2_ROBUX_PRICE } from './components/LauncherOverlay';
import { StoryIntroOverlay } from './components/StoryIntroOverlay';
import { UsernameLoginModal } from './components/UsernameLoginModal';
import { EyelidCutsceneOverlay } from './components/EyelidCutsceneOverlay';
import { SettingsModal, type AppSettings } from './components/SettingsModal';
import { RobloxHud } from './components/RobloxHud';
import { EnergizerWorldHud } from './components/EnergizerWorldHud';
import { World2UnlockCutsceneOverlay } from './components/World2UnlockCutsceneOverlay';
import { PowerPointModal } from './components/PowerPointModal';
import { FullCodexModal } from './components/FullCodexModal';
import { EmotesModal } from './components/EmotesModal';
import {
  AdminPanelModal,
  KickedBannedModal,
} from './components/AdminPanelModal';
import { SniperScopeOverlay } from './components/SniperScopeOverlay';
import { MobileControlsOverlay } from './components/MobileControlsOverlay';
import { MatchstickGameModal } from './components/MatchstickGameModal';

type StageStep = 'title' | 'carousel' | 'story-intro' | 'login' | 'playing';
type WorldTarget = 'world1' | 'world2';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<BarangayWorld | null>(null);
  const energizerWorldRef = useRef<EnergizerWorld | null>(null);
  const peerClientRef = useRef<PeerMultiplayerClient | null>(null);
  const announceTimerRef = useRef<number | null>(null);
  const pendingWakeUpCutsceneRef = useRef<boolean>(false);

  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const isAutostart = searchParams?.get('autostart') === '1';
  const queryWorld = searchParams?.get('world') === 'world1' ? 'world1' : 'world2';
  const queryUsername = sanitizeUsername(searchParams?.get('username') || '');

  const initialUsername = queryUsername || (isAutostart ? 'Guest' : '');
  const initialAdminRole = getAdminRole(initialUsername);

  const [stage, setStage] = useState<StageStep>(
    isAutostart ? 'playing' : 'title'
  );
  const [worldTarget, setWorldTarget] = useState<WorldTarget>(
    isAutostart ? queryWorld : 'world1'
  );
  const [activeWorld, setActiveWorld] = useState<WorldTarget>(
    isAutostart ? queryWorld : 'world1'
  );
  const [world2Unlocked, setWorld2Unlocked] = useState<boolean>(
    isAutostart && queryWorld === 'world2'
  );
  const [fakeRobux, setFakeRobux] = useState<number>(999);

  const [world1WallsUnlocked, setWorld1WallsUnlocked] = useState<boolean[]>(() =>
    Array(ENERGIZER_WALLS.length).fill(false)
  );
  const [world1NearestWallIdx, setWorld1NearestWallIdx] = useState<number>(0);
  const [world1FinishCutsceneOpen, setWorld1FinishCutsceneOpen] = useState<boolean>(false);

  const [username, setUsername] = useState<string>(initialUsername || 'Guest');
  const [adminRole, setAdminRole] = useState<AdminRole>(initialAdminRole);
  const [playerAppearance, setPlayerAppearance] = useState<AvatarAppearance>(() =>
    generateAvatarAppearance(initialUsername || 'Guest', 0)
  );
  const isAdmin = adminRole !== null;

  const [viewMode, setViewMode] = useState<CameraViewMode>('isometric');
  const [activeBuildingId, setActiveBuildingId] = useState<number>(1);
  const [insideBuildingId, setInsideBuildingId] = useState<number | null>(null);
  const [visitedBuildings, setVisitedBuildings] = useState<number[]>([]);
  const [isometricBubbles, setIsometricBubbles] = useState<ProjectedBubble[]>([]);
  const [explorePrompt, setExplorePrompt] =
    useState<ExplorePromptProjection | null>(null);
  const [npcAnchors, setNpcAnchors] = useState<ProjectedNpcAnchor[]>([]);
  const [remoteTags, setRemoteTags] = useState<ProjectedPlayerTag[]>([]);
  const [worldCallouts, setWorldCallouts] = useState<ProjectedWorldCallout[]>([]);
  const [chatOpen, setChatOpen] = useState(false);

  const [activePowerPointDeckId, setActivePowerPointDeckId] = useState<
    string | null
  >(null);
  const [activePowerPointNpcId, setActivePowerPointNpcId] = useState<
    string | null
  >(null);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [talkedNpcIds, setTalkedNpcIds] = useState<string[]>([]);
  const [activeCutscene, setActiveCutscene] =
    useState<CutsceneTriggerInfo | null>(null);
  const [codexOpen, setCodexOpen] = useState(false);
  const [matchstickOpen, setMatchstickOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [adminPowers, setAdminPowers] = useState<AdminPowerConfig>({
    flyMode: false,
    speedMultiplier: DEFAULT_WALK_SPEED_MULTIPLIER,
    carSpeedMultiplier: DEFAULT_CAR_SPEED_MULTIPLIER,
    jumpMultiplier: 1,
    noclip: false,
    avatarScale: 1,
  });
  const [announcement, setAnnouncement] = useState<{
    message: string;
    sender: string;
  } | null>(null);

  const [shiftLock, setShiftLock] = useState(false);
  const [isDrivingCar, setIsDrivingCar] = useState(false);
  const [tricycleMode, setTricycleMode] = useState<'auto' | 'drive' | null>(null);
  const [headlightsOn, setHeadlightsOn] = useState(false);
  const [rifleEquipped, setRifleEquipped] = useState(false);
  const [isScoped, setIsScoped] = useState(false);
  const [birdsHit, setBirdsHit] = useState(0);
  const [attackerActive, setAttackerActive] = useState(false);
  const [attackersDefeated, setAttackersDefeated] = useState(0);
  const [tahoBoostSec, setTahoBoostSec] = useState(0);
  const [activeEmote, setActiveEmote] = useState<EmoteId | null>(null);
  const [world1ParaBubble, setWorld1ParaBubble] =
    useState<EnergizerEmoteBubble | null>(null);
  const [doroboAudioName, setDoroboAudioName] = useState<string | null>(() =>
    robloxAudio.getDoroboAudioName()
  );
  const [dayNight, setDayNight] = useState<DayNightState>(() =>
    computeDayNightState(DEFAULT_DAY_START_PROGRESS)
  );

  // Multiplayer PeerJS State
  const [connectionMode, setConnectionMode] = useState<
    'offline' | 'connecting' | 'host' | 'client'
  >('offline');
  const [peerCount, setPeerCount] = useState(0);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [kickedOrBanned, setKickedOrBanned] = useState<{
    kind: 'kick' | 'ban';
    reason: string;
  } | null>(null);

  const [settings, setSettings] = useState<AppSettings>({
    fov: 75,
    cameraSensitivity: 1.0,
    soundEnabled: true,
    highGraphics: true,
    freezeTime: false,
  });

  const showAnnouncementBanner = useCallback(
    (message: string, sender: string) => {
      if (announceTimerRef.current) {
        window.clearTimeout(announceTimerRef.current);
      }
      setAnnouncement({ message, sender });
      announceTimerRef.current = window.setTimeout(() => {
        setAnnouncement(null);
      }, 6500);
    },
    []
  );

  // Sync body dataset state for testability
  useEffect(() => {
    document.body.dataset.state = stage === 'playing' ? 'playing' : stage;
    document.body.dataset.view =
      stage === 'playing'
        ? activeWorld === 'world1'
          ? 'world1'
          : viewMode
        : stage;
    document.body.dataset.world = stage === 'playing' ? activeWorld : 'menu';
    document.body.dataset.admin = isAdmin ? 'true' : 'false';
  }, [stage, activeWorld, viewMode, isAdmin]);

  // Keep modal lock state & render-pause synced (Admin Bar stays non-blocking)
  useEffect(() => {
    const anyWorld2Modal =
      stage !== 'playing' ||
      activeWorld !== 'world2' ||
      activePowerPointDeckId !== null ||
      activePowerPointNpcId !== null ||
      activeNpcId !== null ||
      activeCutscene !== null ||
      codexOpen ||
      matchstickOpen ||
      settingsOpen ||
      emotesOpen ||
      kickedOrBanned !== null;
    worldRef.current?.setModalOpen(anyWorld2Modal);

    const heavyOverlayOpen =
      activePowerPointDeckId !== null ||
      activePowerPointNpcId !== null ||
      codexOpen ||
      matchstickOpen;
    worldRef.current?.setRenderPaused(heavyOverlayOpen);

    energizerWorldRef.current?.setModalOpen(
      stage !== 'playing' ||
        activeWorld !== 'world1' ||
        world1FinishCutsceneOpen ||
        matchstickOpen ||
        settingsOpen ||
        emotesOpen
    );
  }, [
    stage,
    activeWorld,
    activePowerPointDeckId,
    activePowerPointNpcId,
    activeNpcId,
    activeCutscene,
    codexOpen,
    matchstickOpen,
    settingsOpen,
    emotesOpen,
    kickedOrBanned,
    world1FinishCutsceneOpen,
  ]);

  const handleOpenInteractable = useCallback((target: InteractableTarget) => {
    if (target.kind === 'car') {
      worldRef.current?.enterCar();
    } else if (target.kind === 'tricycle') {
      worldRef.current?.enterTricycle();
    } else if (target.kind === 'magtataho' || target.kind === 'tnt') {
      worldRef.current?.handleInteractSelection(target);
    } else if (target.kind === 'powerpoint' && target.deckId) {
      robloxAudio.stopIntroVoiceover();
      worldRef.current?.focusOnPowerPointScreen(target.deckId);
      setActivePowerPointNpcId(null);
      setActivePowerPointDeckId(target.deckId);
    } else if (target.kind === 'npc' && target.npcId) {
      robloxAudio.stopIntroVoiceover();
      worldRef.current?.focusOnNpc(target.npcId);
      setActiveNpcId(target.npcId);
    }
  }, []);

  const handleClosePowerPoint = useCallback(() => {
    setActivePowerPointDeckId(null);
    setActivePowerPointNpcId(null);
    worldRef.current?.clearPowerPointScreenZoom();
  }, []);

  const handleCloseCutscene = useCallback(() => {
    setActiveCutscene(null);
    worldRef.current?.endCutscene();
  }, []);

  const handleNpcDone = useCallback((npcId: string) => {
    setActiveNpcId(null);
    setTalkedNpcIds((prev) => (prev.includes(npcId) ? prev : [...prev, npcId]));
    worldRef.current?.clearNpcFocus();
  }, []);

  const handleNpcTypingChange = useCallback(
    (typing: boolean) => {
      if (activeNpcId) {
        worldRef.current?.setNpcTalking(typing ? activeNpcId : null);
      } else {
        worldRef.current?.setNpcTalking(null);
      }
    },
    [activeNpcId]
  );

  // Refs for stable callback dispatch & session snapshot inside Three.js mount effect
  const lastClockRef = useRef<string>('');
  const lastPhaseRef = useRef<string>('');
  const lastNightRef = useRef<boolean>(false);
  const lastTahoSecRef = useRef<number>(-1);
  const handleOpenInteractableRef = useRef(handleOpenInteractable);
  handleOpenInteractableRef.current = handleOpenInteractable;
  const showAnnouncementRef = useRef(showAnnouncementBanner);
  showAnnouncementRef.current = showAnnouncementBanner;

  const sessionMetaRef = useRef({
    username,
    adminRole,
    playerAppearance,
    settings,
  });
  sessionMetaRef.current = {
    username,
    adminRole,
    playerAppearance,
    settings,
  };

  // Lazy Mount ONLY the active 3D World during 'playing' (Zero WebGL overhead on menus!)
  useEffect(() => {
    if (stage !== 'playing') {
      return;
    }

    const container = canvasMountRef.current;
    if (!container) {
      return;
    }

    const meta = sessionMetaRef.current;

    if (activeWorld === 'world1') {
      const world1 = new EnergizerWorld(container, {
        onWallProximityChange: (wallIdx) => {
          setWorld1NearestWallIdx(wallIdx);
        },
        onEmoteChange: (emote) => {
          setActiveEmote(emote);
        },
        onParaBubbleChange: (proj) => {
          setWorld1ParaBubble(proj);
        },
        onCrossFinishLine: () => {
          setEmotesOpen(false);
          setActiveEmote(null);
          setWorld1ParaBubble(null);
          robloxAudio.stopAllEmoteAudio();
          setWorld2Unlocked(true);
          setWorld1FinishCutsceneOpen(true);
          robloxAudio.playVictoryFanfare();
          robloxAudio.playInThisWorldTitleVoice(
            'In this world, the Philippines had proper flood control.'
          );
        },
      });
      world1.setLocalAppearance(meta.playerAppearance, meta.adminRole);
      world1.setFov(meta.settings.fov);
      world1.setCameraSensitivity(meta.settings.cameraSensitivity);
      energizerWorldRef.current = world1;

      return () => {
        setActiveEmote(null);
        setWorld1ParaBubble(null);
        world1.dispose();
        energizerWorldRef.current = null;
      };
    }

    // World 2: Barangay Bacao (Main Report) + Multiplayer
    const peerClient = new PeerMultiplayerClient({
      onStatusChange: (status) => {
        setConnectionMode(status.mode);
        setPeerCount(status.peerCount);
      },
      onRemotePlayersChange: (players) => {
        setRemotePlayers(players);
        worldRef.current?.updateRemotePlayers(players);
      },
      onRemoteTracer: (tracer) => {
        worldRef.current?.spawnTracerBeam(
          tracer.sx,
          tracer.sy,
          tracer.sz,
          tracer.ex,
          tracer.ey,
          tracer.ez
        );
      },
      onAnnouncement: (senderUsername, msg) => {
        showAnnouncementRef.current(msg, senderUsername);
      },
      onSmiteReceived: () => {
        worldRef.current?.applyAdminSmiteFling();
      },
      onClockSync: (progress, freeze) => {
        worldRef.current?.setSyncedClockState(progress, freeze);
        setSettings((prev) => ({ ...prev, freezeTime: freeze }));
      },
      onWorldEvent: (event) => {
        if (event === 'erupt') worldRef.current?.triggerVolcanoEruption();
        else if (event === 'attacker') worldRef.current?.spawnAttackerNow();
      },
      onKickedOrBanned: (kind, reason) => {
        setKickedOrBanned({ kind, reason });
      },
    });
    peerClientRef.current = peerClient;

    const world = new BarangayWorld(container, {
      onProjectIsometricBubbles: (bubbles) => {
        setIsometricBubbles(bubbles);
      },
      onProjectExploreOverlay: (prompt, anchors, tags, callouts, insideId) => {
        setExplorePrompt(prompt);
        setNpcAnchors((prev) => (prev.length === 0 && anchors.length === 0 ? prev : anchors));
        setRemoteTags((prev) => (prev.length === 0 && tags.length === 0 ? prev : tags));
        setWorldCallouts((prev) => (prev.length === 0 && callouts.length === 0 ? prev : callouts));
        setInsideBuildingId((prev) => (prev === insideId ? prev : insideId));
      },
      onBuildingChange: (buildingId) => {
        setActiveBuildingId(buildingId);
        setViewMode('explore');
        if (buildingId > 0) {
          setVisitedBuildings((prev) =>
            prev.includes(buildingId) ? prev : [...prev, buildingId]
          );
        }
      },
      onStartCutscene: (info) => {
        setActiveCutscene(info);
      },
      onEndCutscene: () => {
        setActiveCutscene(null);
      },
      onInteract: (target) => {
        handleOpenInteractableRef.current(target);
      },
      onShiftLockChange: (locked) => {
        setShiftLock(locked);
      },
      onDrivingChange: (driving) => {
        setIsDrivingCar(driving);
      },
      onTricycleModeChange: (mode) => {
        setTricycleMode(mode);
      },
      onDayNightUpdate: (dn) => {
        if (
          dn.clockLabel !== lastClockRef.current ||
          dn.isNight !== lastNightRef.current ||
          dn.phaseLabel !== lastPhaseRef.current
        ) {
          lastClockRef.current = dn.clockLabel;
          lastNightRef.current = dn.isNight;
          lastPhaseRef.current = dn.phaseLabel;
          setDayNight(dn);
        }
      },
      onHeadlightsChange: (on) => {
        setHeadlightsOn(on);
      },
      onWeaponStateChange: (equipped, scoped, birds) => {
        setRifleEquipped(equipped);
        setIsScoped(scoped);
        setBirdsHit(birds);
      },
      onTahoBoostChange: (sec) => {
        const ceilSec = Math.ceil(sec);
        if (ceilSec !== lastTahoSecRef.current) {
          lastTahoSecRef.current = ceilSec;
          setTahoBoostSec(ceilSec);
        }
      },
      onEmoteChange: (emote) => {
        setActiveEmote(emote);
      },
      onFlyModeChange: (flying) => {
        setAdminPowers((prev) => ({ ...prev, flyMode: flying }));
      },
      onAttackerStateChange: (active, defeatedCount) => {
        setAttackerActive(active);
        setAttackersDefeated(defeatedCount);
      },
      onClockSyncedEmit: (progress, freeze) => {
        peerClient.syncClock(progress, freeze);
      },
      onLocalPlayerBroadcast: (state) => {
        peerClient.sendLocalState(state);
      },
      onLocalTracerFired: (tracer) => {
        peerClient.sendTracer(tracer);
      },
    });

    worldRef.current = world;
    world.setModalOpen(false);
    world.setLocalAppearance(meta.playerAppearance, meta.adminRole);
    world.setFov(meta.settings.fov);
    world.setCameraSensitivity(meta.settings.cameraSensitivity);
    world.setGraphicsQuality(meta.settings.highGraphics);
    world.setFreezeTime(meta.settings.freezeTime);
    peerClient.connect(meta.username || 'Guest', meta.playerAppearance);

    if (pendingWakeUpCutsceneRef.current) {
      pendingWakeUpCutsceneRef.current = false;
      world.startWakeUpCutscene();
    }

    return () => {
      if (announceTimerRef.current) window.clearTimeout(announceTimerRef.current);
      peerClient.disconnect();
      peerClientRef.current = null;
      world.dispose();
      worldRef.current = null;
    };
  }, [stage, activeWorld]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (stage === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        robloxAudio.playPop();
        setStage('carousel');
        return;
      }

      if (e.code === 'Escape') {
        if (adminOpen) {
          setAdminOpen(false);
          return;
        }
        if (emotesOpen) {
          setEmotesOpen(false);
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (activePowerPointDeckId !== null || activePowerPointNpcId !== null) {
          handleClosePowerPoint();
          return;
        }
        if (activeNpcId !== null) {
          handleNpcDone(activeNpcId);
          return;
        }
        if (activeCutscene !== null) {
          handleCloseCutscene();
          return;
        }
        if (codexOpen) {
          setCodexOpen(false);
          return;
        }
        if (matchstickOpen) {
          setMatchstickOpen(false);
          return;
        }
        if (chatOpen) {
          setChatOpen(false);
          return;
        }
      }

      if (
        e.code === 'KeyM' &&
        stage === 'playing' &&
        activePowerPointDeckId === null &&
        activePowerPointNpcId === null
      ) {
        setSettings((prev) => {
          const next = !prev.soundEnabled;
          robloxAudio.muted = !next;
          return { ...prev, soundEnabled: next };
        });
      }

      if (stage === 'playing' && e.code === 'KeyB' && !e.repeat) {
        if (
          (activeWorld === 'world1' && !world1FinishCutsceneOpen && !settingsOpen) ||
          (activeWorld === 'world2' &&
            activePowerPointDeckId === null &&
            activePowerPointNpcId === null &&
            activeNpcId === null &&
            activeCutscene === null &&
            !codexOpen &&
            !settingsOpen)
        ) {
          e.preventDefault();
          robloxAudio.playClick();
          setEmotesOpen((v) => !v);
          return;
        }
      }

      if (stage === 'playing' && activeWorld === 'world2' && e.code === 'KeyP' && !e.repeat && isAdmin) {
        if (
          activePowerPointDeckId === null &&
          activePowerPointNpcId === null &&
          activeNpcId === null &&
          activeCutscene === null &&
          !codexOpen &&
          !settingsOpen &&
          !emotesOpen
        ) {
          e.preventDefault();
          robloxAudio.playPop();
          setAdminOpen((v) => !v);
          return;
        }
      }

      if (
        stage === 'playing' &&
        activeWorld === 'world2' &&
        activePowerPointDeckId === null &&
        activePowerPointNpcId === null &&
        activeNpcId === null &&
        activeCutscene === null &&
        !codexOpen &&
        !settingsOpen &&
        !emotesOpen
      ) {
        if (e.code === 'KeyH') {
          if (isDrivingCar) return;
          setActiveBuildingId(0);
          setViewMode('explore');
          worldRef.current?.teleportToBuilding(0);
          return;
        }
        // [2]-[4] teleport directly to Buildings 2-4 ([1] is reserved for Car Hood Sniper Rifle)
        const num = parseInt(e.key, 10);
        if (num >= 2 && num <= BUILDINGS.length) {
          setActiveBuildingId(num);
          setViewMode('explore');
          worldRef.current?.teleportToBuilding(num);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    stage,
    activeWorld,
    isAdmin,
    adminOpen,
    emotesOpen,
    settingsOpen,
    matchstickOpen,
    isDrivingCar,
    activePowerPointDeckId,
    activePowerPointNpcId,
    activeNpcId,
    activeCutscene,
    codexOpen,
    chatOpen,
    world1FinishCutsceneOpen,
    handleClosePowerPoint,
    handleCloseCutscene,
    handleNpcDone,
  ]);

  const handlePlayWorldFromCarousel = (worldId: 'energizer' | 'flood-control') => {
    setWorldTarget(worldId === 'energizer' ? 'world1' : 'world2');
    setStage('story-intro');
  };

  const handleBuyWorld2WithRobux = () => {
    setFakeRobux((prev) =>
      prev >= WORLD2_ROBUX_PRICE ? prev - WORLD2_ROBUX_PRICE : prev
    );
    setWorld2Unlocked(true);
  };

  const handleProceedToLogin = () => {
    setStage('login');
  };

  const handleJoinWorld = ({
    username: chosenName,
    appearance,
    adminRole: role,
  }: {
    username: string;
    appearance: AvatarAppearance;
    adminRole: AdminRole;
  }) => {
    setUsername(chosenName);
    setAdminRole(role);
    setPlayerAppearance(appearance);
    setAdminPowers({
      flyMode: false,
      speedMultiplier: DEFAULT_WALK_SPEED_MULTIPLIER,
      carSpeedMultiplier: DEFAULT_CAR_SPEED_MULTIPLIER,
      jumpMultiplier: 1,
      noclip: false,
      avatarScale: 1,
    });
    setAdminOpen(false);
    setKickedOrBanned(null);

    if (worldTarget === 'world1') {
      setWorld1WallsUnlocked(Array(ENERGIZER_WALLS.length).fill(false));
      setWorld1NearestWallIdx(0);
      setWorld1FinishCutsceneOpen(false);
      setActiveWorld('world1');
      setStage('playing');
    } else {
      pendingWakeUpCutsceneRef.current = false;
      lastClockRef.current = '';
      lastNightRef.current = false;
      lastPhaseRef.current = '';
      setDayNight(computeDayNightState(DEFAULT_DAY_START_PROGRESS));
      setViewMode('isometric');
      setActiveBuildingId(1);
      setActiveWorld('world2');
      setStage('playing');
    }
  };

  const handleSubmitWorld1Guess = (
    guess: string
  ): { matched: boolean; wallIndex: number; answer?: string } => {
    const matchedIdx = findMatchingLockedWallIndex(world1WallsUnlocked, guess);
    if (matchedIdx < 0) {
      return { matched: false, wallIndex: -1 };
    }
    const nextUnlocked = world1WallsUnlocked.map((val, i) =>
      i === matchedIdx ? true : val
    );
    setWorld1WallsUnlocked(nextUnlocked);
    energizerWorldRef.current?.unlockWall(matchedIdx);
    const nextLocked = findNextLockedWallIndex(nextUnlocked);
    if (nextLocked >= 0) {
      setWorld1NearestWallIdx(nextLocked);
    }
    return {
      matched: true,
      wallIndex: matchedIdx,
      answer: ENERGIZER_WALLS[matchedIdx]?.answer,
    };
  };

  const handleEnterWorld2FromCutscene = () => {
    setWorld1FinishCutsceneOpen(false);
    setWorld2Unlocked(true);
    pendingWakeUpCutsceneRef.current = false;
    lastClockRef.current = '';
    lastNightRef.current = false;
    lastPhaseRef.current = '';
    setDayNight(computeDayNightState(DEFAULT_DAY_START_PROGRESS));
    setViewMode('isometric');
    setActiveBuildingId(1);
    setActiveWorld('world2');
  };

  const handleUpdateAdminPowers = (next: Partial<AdminPowerConfig>) => {
    setAdminPowers((prev) => ({ ...prev, ...next }));
    worldRef.current?.setAdminPowerState(next);
  };

  const handleTriggerVolcano = () => {
    worldRef.current?.triggerVolcanoEruption();
    peerClientRef.current?.sendWorldEvent('erupt');
  };

  const handleSpawnAttacker = () => {
    worldRef.current?.spawnAttackerNow();
    peerClientRef.current?.sendWorldEvent('attacker');
  };

  const handleAnnounce = (msg: string) => {
    showAnnouncementBanner(msg, username);
    peerClientRef.current?.sendAnnouncement(msg);
  };

  const handleExecuteAdminCommand = (rawCmd: string) => {
    const parsed = parseAdminChatCommand(rawCmd);
    if (!parsed) return;
    if (parsed.type === 'fly') handleUpdateAdminPowers({ flyMode: parsed.enabled });
    else if (parsed.type === 'speed')
      handleUpdateAdminPowers({ speedMultiplier: parsed.multiplier });
    else if (parsed.type === 'carspeed')
      handleUpdateAdminPowers({ carSpeedMultiplier: parsed.multiplier });
    else if (parsed.type === 'jump')
      handleUpdateAdminPowers({ jumpMultiplier: parsed.multiplier });
    else if (parsed.type === 'size')
      handleUpdateAdminPowers({ avatarScale: parsed.scale });
    else if (parsed.type === 'noclip')
      handleUpdateAdminPowers({ noclip: parsed.enabled });
    else if (parsed.type === 'announce') handleAnnounce(parsed.message);
    else if (parsed.type === 'erupt') handleTriggerVolcano();
    else if (parsed.type === 'attacker') handleSpawnAttacker();
    else if (parsed.type === 'tp') {
      const q = parsed.target.toLowerCase();
      if (q === 'home' || q === 'bahay' || q === '0') {
        handleSelectBuildingBubble(0);
        return;
      }
      const num = parseInt(q, 10);
      if (num >= 1 && num <= BUILDINGS.length) {
        handleSelectBuildingBubble(num);
        return;
      }
      const lm = LANDMARK_TELEPORTS.find(
        (l) => l.id.includes(q) || l.label.toLowerCase().includes(q)
      );
      if (lm) {
        worldRef.current?.teleportToPoint(lm.x, lm.y, lm.z, lm.yaw);
        return;
      }
      const peer = remotePlayers.find((p) =>
        p.username.toLowerCase().includes(q)
      );
      if (peer) worldRef.current?.teleportToPeer(peer.peerId);
    }
  };

  const handleSelectBuildingBubble = (buildingId: number) => {
    setActiveBuildingId(buildingId);
    setViewMode('explore');
    worldRef.current?.teleportToBuilding(buildingId);
  };

  const handleStartExploreWorld2 = () => {
    setActiveBuildingId(0);
    setViewMode('explore');
    worldRef.current?.startWakeUpCutscene();
  };

  const handleSwitchToIsometric = () => {
    setViewMode('isometric');
    setExplorePrompt(null);
    setNpcAnchors([]);
    setRemoteTags([]);
    setWorldCallouts([]);
    setInsideBuildingId(null);
    setActiveNpcId(null);
    worldRef.current?.clearNpcFocus();
    worldRef.current?.setViewMode('isometric', false);
  };

  const handleOpenDeckDirect = (deckId: string) => {
    robloxAudio.stopIntroVoiceover();
    worldRef.current?.focusOnPowerPointScreen(deckId);
    setActivePowerPointNpcId(null);
    setActivePowerPointDeckId(deckId);
  };

  const handleOpenNpcPowerPoint = (npcId: string) => {
    robloxAudio.stopIntroVoiceover();
    setActiveNpcId(null);
    worldRef.current?.clearNpcFocus();
    setActivePowerPointDeckId(null);
    setActivePowerPointNpcId(npcId);
  };

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    robloxAudio.muted = !next.soundEnabled;
    worldRef.current?.setFov(next.fov);
    worldRef.current?.setCameraSensitivity(next.cameraSensitivity);
    worldRef.current?.setGraphicsQuality(next.highGraphics);
    worldRef.current?.setFreezeTime(next.freezeTime);
    energizerWorldRef.current?.setFov(next.fov);
    energizerWorldRef.current?.setCameraSensitivity(next.cameraSensitivity);
  };

  const handleUploadDoroboAudio = (file: File) => {
    const name = robloxAudio.setDoroboCustomAudio(file);
    setDoroboAudioName(name);
  };

  const handleClearDoroboAudio = () => {
    robloxAudio.clearDoroboCustomAudio();
    setDoroboAudioName(null);
  };

  const handleLeaveWorld = useCallback(() => {
    robloxAudio.stopAllEmoteAudio();
    robloxAudio.stopIntroVoiceover();
    worldRef.current?.leaveWorldReset();
    peerClientRef.current?.disconnect();
    setConnectionMode('offline');
    setPeerCount(0);
    setRemotePlayers([]);
    setSettingsOpen(false);
    setEmotesOpen(false);
    setAdminOpen(false);
    setCodexOpen(false);
    setChatOpen(false);
    setActivePowerPointDeckId(null);
    setActivePowerPointNpcId(null);
    setActiveNpcId(null);
    setActiveCutscene(null);
    setActiveEmote(null);
    setWorld1ParaBubble(null);
    setHudHidden(false);
    setKickedOrBanned(null);
    setExplorePrompt(null);
    setWorldCallouts([]);
    setWorld1FinishCutsceneOpen(false);
    setStage('title');
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-gradient-to-b from-[#68a3eb] to-[#3f75c4]">
      {/* Isolated WebGL Canvas Container — Only populated during active 3D play */}
      <div
        ref={canvasMountRef}
        data-testid="roblox-3d-viewport"
        className="absolute inset-0 h-full w-full"
      />

      {/* Stage 1A/1B: "In This World..." Roblox Story Launcher */}
      {(stage === 'title' || stage === 'carousel') && (
        <LauncherOverlay
          step={stage}
          world2Unlocked={world2Unlocked}
          fakeRobux={fakeRobux}
          onProceedToCarousel={() => setStage('carousel')}
          onPlayWorld={handlePlayWorldFromCarousel}
          onBuyWorld2WithRobux={handleBuyWorld2WithRobux}
          onOpenMatchstickGame={() => setMatchstickOpen(true)}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {/* Stage 1C: Dramatic "IN THIS WORLD..." Story Intro Screen */}
      {stage === 'story-intro' && (
        <StoryIntroOverlay
          worldTarget={worldTarget}
          onEnterWorld={handleProceedToLogin}
          onBack={() => setStage('carousel')}
        />
      )}

      {/* Stage 1D: Username & Avatar Preview Login (Zero Admin Hints) */}
      {stage === 'login' && (
        <UsernameLoginModal
          initialUsername={username === 'Guest' ? '' : username}
          worldTarget={worldTarget}
          onBack={() => setStage('story-intro')}
          onJoinWorld={handleJoinWorld}
        />
      )}

      {/* WORLD 1: Classroom Energizer 10-Wall Guessing Challenge */}
      {stage === 'playing' && activeWorld === 'world1' && (
        <>
          <EnergizerWorldHud
            username={username}
            unlockedWalls={world1WallsUnlocked}
            nearestLockedWallIdx={world1NearestWallIdx}
            finishReached={world1FinishCutsceneOpen}
            soundEnabled={settings.soundEnabled}
            activeEmote={activeEmote}
            paraBubble={world1ParaBubble}
            onToggleSound={() =>
              handleUpdateSettings({
                ...settings,
                soundEnabled: !settings.soundEnabled,
              })
            }
            onOpenEmotes={() => setEmotesOpen(true)}
            onOpenMatchstickGame={() => setMatchstickOpen(true)}
            onStopEmote={() => energizerWorldRef.current?.setEmote(null)}
            onLeaveWorld={handleLeaveWorld}
            onSubmitGuess={handleSubmitWorld1Guess}
            onWrongGuess={() =>
              energizerWorldRef.current?.triggerWrongGuessReaction()
            }
            onMobileMove={(fwd, right) =>
              energizerWorldRef.current?.setMobileMoveInput(fwd, right)
            }
            onMobileJump={() => energizerWorldRef.current?.triggerJump()}
          />

          {world1FinishCutsceneOpen && (
            <World2UnlockCutsceneOverlay
              onEnterWorld2={handleEnterWorld2FromCutscene}
              onReturnToLauncher={() => {
                setWorld1FinishCutsceneOpen(false);
                setWorld2Unlocked(true);
                setStage('carousel');
              }}
            />
          )}
        </>
      )}

      {/* WORLD 2: Authentic Roblox HUD + Barangay Bacao Aralin 7 + Sniper Scope */}
      {stage === 'playing' && activeWorld === 'world2' && (
        <>
          <SniperScopeOverlay
            rifleEquipped={rifleEquipped}
            isScoped={isScoped}
            birdsHit={birdsHit}
            hudHidden={hudHidden}
          />

          <RobloxHud
            viewMode={viewMode}
            activeBuildingId={activeBuildingId}
            insideBuildingId={insideBuildingId}
            visitedBuildings={visitedBuildings}
            isometricBubbles={isometricBubbles}
            explorePrompt={explorePrompt}
            npcAnchors={npcAnchors}
            remoteTags={remoteTags}
            worldCallouts={worldCallouts}
            activeNpcId={activeNpcId}
            talkedNpcIds={talkedNpcIds}
            isDrivingCar={isDrivingCar}
            tricycleMode={tricycleMode}
            headlightsOn={headlightsOn}
            rifleEquipped={rifleEquipped}
            isScoped={isScoped}
            birdsHit={birdsHit}
            attackerActive={attackerActive}
            attackersDefeated={attackersDefeated}
            tahoBoostSec={tahoBoostSec}
            activeEmote={activeEmote}
            dayNight={dayNight}
            username={username}
            adminRole={adminRole}
            flyMode={adminPowers.flyMode}
            playerCount={Math.max(1, peerCount)}
            announcement={announcement}
            chatOpen={chatOpen}
            soundEnabled={settings.soundEnabled}
            shiftLock={shiftLock}
            fov={settings.fov}
            hudHidden={hudHidden}
            onToggleHudHidden={() => setHudHidden((v) => !v)}
            onToggleChat={() => setChatOpen((v) => !v)}
            onToggleSound={() =>
              handleUpdateSettings({
                ...settings,
                soundEnabled: !settings.soundEnabled,
              })
            }
            onToggleShiftLock={() => {
              worldRef.current?.setShiftLock(!shiftLock);
            }}
            onToggleHeadlights={() => {
              worldRef.current?.toggleHeadlights();
            }}
            onToggleRifle={() => {
              worldRef.current?.toggleSniperRifle();
            }}
            onSpawnAttacker={handleSpawnAttacker}
            onOpenEmotes={() => setEmotesOpen(true)}
            onStopEmote={() => worldRef.current?.setEmote(null)}
            onToggleAdmin={() => {
              if (isAdmin) setAdminOpen((v) => !v);
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onSwitchToIsometric={handleSwitchToIsometric}
            onStartExplore={handleStartExploreWorld2}
            onSelectBuildingBubble={handleSelectBuildingBubble}
            onOpenCodex={() => setCodexOpen(true)}
            onInteractTarget={handleOpenInteractable}
            onOpenDeckDirect={handleOpenDeckDirect}
            onNpcTypingChange={handleNpcTypingChange}
            onNpcDone={handleNpcDone}
            onOpenNpcPowerPoint={handleOpenNpcPowerPoint}
            onExitCar={() => worldRef.current?.exitCar()}
            onHonkCar={() => worldRef.current?.honkCarHorn()}
            onOpenMatchstickGame={() => setMatchstickOpen(true)}
            onToggleTricycleMode={() => worldRef.current?.toggleTricycleDriveMode()}
            onExitTricycle={() => worldRef.current?.exitTricycle()}
            onLeaveWorld={handleLeaveWorld}
          />
          <MobileControlsOverlay
            visible={
              viewMode === 'explore' &&
              !hudHidden &&
              activePowerPointDeckId === null &&
              activePowerPointNpcId === null &&
              activeNpcId === null &&
              activeCutscene === null &&
              !codexOpen &&
              !matchstickOpen &&
              !settingsOpen &&
              !emotesOpen &&
              kickedOrBanned === null
            }
            flyMode={adminPowers.flyMode}
            isDrivingCar={isDrivingCar}
            tricycleMode={tricycleMode}
            rifleEquipped={rifleEquipped}
            isScoped={isScoped}
            hasNearbyPrompt={Boolean(explorePrompt && explorePrompt.visible)}
            promptLabel={explorePrompt?.target.promptText}
            onMove={(fwd, right) => worldRef.current?.setMobileMoveInput(fwd, right)}
            onFlyVertical={(dir) => worldRef.current?.setMobileFlyVertical(dir)}
            onJump={() => {
              worldRef.current?.triggerJump();
            }}
            onInteract={() => {
              worldRef.current?.triggerInteract();
            }}
            onToggleLights={() => worldRef.current?.toggleHeadlights()}
            onToggleScope={() => worldRef.current?.triggerToggleScope()}
            onFireSniper={() => worldRef.current?.triggerFireSniper()}
          />
        </>
      )}

      {/* Wake-Up & All-4-House Eye-Blink + Side-Angle Walk-In Cutscenes */}
      {stage === 'playing' && activeWorld === 'world2' && activeCutscene !== null && (
        <EyelidCutsceneOverlay
          cutscene={activeCutscene}
          onContinue={handleCloseCutscene}
        />
      )}

      {/* Full-Screen PowerPoint Presentation Viewer (Buildings 1-4 & NPC Dialogue Presentations) */}
      {stage === 'playing' &&
        activeWorld === 'world2' &&
        (activePowerPointDeckId !== null || activePowerPointNpcId !== null) && (
          <PowerPointModal
            deckId={activePowerPointDeckId}
            npcId={activePowerPointNpcId}
            onClose={handleClosePowerPoint}
            onSwitchDeck={(nextId) => {
              worldRef.current?.focusOnPowerPointScreen(nextId);
              setActivePowerPointNpcId(null);
              setActivePowerPointDeckId(nextId);
            }}
          />
        )}

      {/* Read-Only Full Text Codex */}
      {stage === 'playing' && activeWorld === 'world2' && codexOpen && (
        <FullCodexModal
          onClose={() => setCodexOpen(false)}
          onTeleportToBuilding={(buildingId) => {
            handleSelectBuildingBubble(buildingId);
          }}
          onOpenPowerPoint={(deckId) => {
            handleOpenDeckDirect(deckId);
          }}
        />
      )}

      {/* Emotes Menu [B] — Works in both World 1 & World 2! */}
      {stage === 'playing' && emotesOpen && (
        <EmotesModal
          activeEmote={activeEmote}
          doroboAudioName={doroboAudioName}
          onUploadDoroboAudio={handleUploadDoroboAudio}
          onClearDoroboAudio={handleClearDoroboAudio}
          onSelectEmote={(emote) => {
            if (activeWorld === 'world1') {
              energizerWorldRef.current?.setEmote(emote);
            } else {
              worldRef.current?.setEmote(emote);
            }
          }}
          onClose={() => setEmotesOpen(false)}
        />
      )}

      {/* Secret Dual-Admin Roblox HD-Style Admin Bar [P] ("JTINSULLEN" & "MAI") */}
      {stage === 'playing' && activeWorld === 'world2' && adminOpen && isAdmin && (
        <AdminPanelModal
          adminUsername={username}
          adminRole={adminRole}
          connectionMode={connectionMode}
          powers={adminPowers}
          remotePlayers={remotePlayers}
          onUpdatePowers={handleUpdateAdminPowers}
          onExecuteCommand={handleExecuteAdminCommand}
          onTeleportBuilding={handleSelectBuildingBubble}
          onTeleportLandmark={(x, y, z, yaw) => {
            worldRef.current?.teleportToPoint(x, y, z, yaw);
          }}
          onTeleportToPeer={(peerId) => {
            worldRef.current?.teleportToPeer(peerId);
          }}
          onTriggerVolcano={handleTriggerVolcano}
          onTriggerAttacker={handleSpawnAttacker}
          onAnnounce={handleAnnounce}
          onSmitePlayer={(peerId) => {
            peerClientRef.current?.smitePlayer(peerId);
          }}
          onKickPlayer={(peerId) => {
            peerClientRef.current?.kickPlayer(peerId);
          }}
          onBanPlayer={(peerId, targetName) => {
            peerClientRef.current?.banPlayer(peerId, targetName);
          }}
          onClose={() => setAdminOpen(false)}
        />
      )}

      {/* Kicked / Banned Overlay */}
      {kickedOrBanned !== null && (
        <KickedBannedModal
          kind={kickedOrBanned.kind}
          reason={kickedOrBanned.reason}
          onReturnToLogin={() => {
            peerClientRef.current?.disconnect();
            setKickedOrBanned(null);
            setStage('login');
          }}
        />
      )}

      {/* In-Game Settings Modal (FOV 60°-100°, Day/Night, Freeze Time, MP3, Controls, SFX, Graphics) */}
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          dayNight={dayNight}
          doroboAudioName={doroboAudioName}
          onUploadDoroboAudio={handleUploadDoroboAudio}
          onClearDoroboAudio={handleClearDoroboAudio}
          onToggleDayNight={() => worldRef.current?.toggleDayNight()}
          onLeaveWorld={handleLeaveWorld}
          onReturnToLauncher={() => {
            setSettingsOpen(false);
            setStage('carousel');
          }}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Matchstick Math Puzzle Minigame (2 Curated Levels) */}
      {matchstickOpen && (
        <MatchstickGameModal
          soundEnabled={settings.soundEnabled}
          onToggleSound={() =>
            handleUpdateSettings({
              ...settings,
              soundEnabled: !settings.soundEnabled,
            })
          }
          onClose={() => setMatchstickOpen(false)}
        />
      )}
    </main>
  );
}
