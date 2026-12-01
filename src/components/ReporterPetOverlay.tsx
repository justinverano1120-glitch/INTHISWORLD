import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SlideReporterProfile } from '../data/reporterMapping';
import {
  REPORTER_RELAPSE_LINES,
  REPORTER_TALK_LINES,
  SHIMEJI_EXPLODE_DURATION_SEC,
  SHIMEJI_REASSEMBLE_DURATION_SEC,
  accumulateShakeEnergy,
  computeJumpArcPoint,
  createShimejiDebrisParts,
  evaluateShimejiReassemblePart,
  getShimejiPanicLine,
  pickNextReporterBehavior,
  stepElytraFlight,
  stepShimejiDebrisParts,
  stepThrownPet,
  type ReporterBehavior,
  type ShimejiBodyPartId,
  type ShimejiDebrisPart,
} from '../game/powerpointFx';
import { robloxAudio } from '../audio/robloxAudio';

interface ReporterPetOverlayProps {
  reporter: SlideReporterProfile;
  spawnOrigin: { x: number; y: number } | null;
  slideKey: string;
}

type PetPhase =
  | 'spawn_wait'
  | 'pop_jump'
  | 'grounded'
  | 'dragged'
  | 'thrown'
  | 'exploded'
  | 'reassembling';

interface ConfettiShard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  rot: number;
}

const DEBRIS_PART_ORDER: readonly ShimejiBodyPartId[] = [
  'torso',
  'head',
  'leftArm',
  'rightArm',
  'leftLeg',
  'rightLeg',
];

const SHARD_COLORS = ['#facc15', '#ef4444', '#38bdf8', '#22c55e', '#ec4899', '#a855f7'];

export const ReporterPetOverlay: React.FC<ReporterPetOverlayProps> = ({
  reporter,
  spawnOrigin,
  slideKey,
}) => {
  const [phase, setPhase] = useState<PetPhase>('spawn_wait');
  const [behavior, setBehavior] = useState<ReporterBehavior>('walk');
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [bonkStarsVisible, setBonkStarsVisible] = useState(false);
  const [sparklePuff, setSparklePuff] = useState<{ x: number; y: number } | null>(null);
  const [showShakeMeter, setShowShakeMeter] = useState(false);
  const [shakeTier, setShakeTier] = useState<0 | 1 | 2>(0);
  const [hasShards, setHasShards] = useState(false);
  const [kaboomPos, setKaboomPos] = useState<{ x: number; y: number } | null>(null);
  const [reassembleAnchor, setReassembleAnchor] = useState<{ x: number; y: number } | null>(null);
  const [ironFlashPos, setIronFlashPos] = useState<{ x: number; y: number } | null>(null);
  const [selfieFlashVisible, setSelfieFlashVisible] = useState(false);

  // Direct DOM/SVG refs for zero-React-render 60fps animation
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const actorRef = useRef<HTMLDivElement | null>(null);
  const bodyWrapRef = useRef<HTMLDivElement | null>(null);
  const leftLegRef = useRef<SVGRectElement | null>(null);
  const rightLegRef = useRef<SVGRectElement | null>(null);
  const leftArmRef = useRef<SVGRectElement | null>(null);
  const rightArmRef = useRef<SVGRectElement | null>(null);
  const dogTailRef = useRef<SVGRectElement | null>(null);
  const shakeFillRef = useRef<HTMLDivElement | null>(null);
  const shardElsRef = useRef<Array<HTMLDivElement | null>>([]);
  const debrisElsRef = useRef<Partial<Record<ShimejiBodyPartId, HTMLDivElement | null>>>({});
  const debrisThrusterElsRef = useRef<Partial<Record<ShimejiBodyPartId, HTMLDivElement | null>>>({});
  const ironFlashTimerRef = useRef<number | null>(null);

  const stateRef = useRef({
    phase: 'spawn_wait' as PetPhase,
    phaseTimer: 0,
    behavior: 'walk' as ReporterBehavior,
    behaviorTimer: 4.0,
    x: spawnOrigin?.x ?? 980,
    y: spawnOrigin?.y ?? 290,
    vx: 95,
    vy: 0,
    facing: 1 as 1 | -1,
    jumpStartX: spawnOrigin?.x ?? 980,
    jumpStartY: spawnOrigin?.y ?? 290,
    jumpEndX: Math.max(120, (spawnOrigin?.x ?? 980) - 40),
    jumpEndY: typeof window !== 'undefined' ? window.innerHeight - 86 : 680,
    elytraSubPhase: 'ascend' as 'ascend' | 'bonk_fall',
    bonkTimer: 0,
    bonkVisibleUi: false,
    climbWallSide: -1 as -1 | 1,
    climbDir: -1 as -1 | 1,
    selfieFlashUi: false,
    // Grab / Throw / Shake-to-Explode
    pointerId: null as number | null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastMoveTime: 0,
    lastReversalTime: 0,
    prevDx: 0,
    prevDy: 0,
    releaseVx: 0,
    releaseVy: 0,
    shakeEnergy: 0,
    shakeMeterUi: false,
    shakeTierUi: 0 as 0 | 1 | 2,
    explodeTimer: 0,
    reassembleTimer: 0,
    reassembleTargetX: 600,
    reassembleTargetY: 400,
    shards: [] as ConfettiShard[],
    debrisParts: [] as ShimejiDebrisPart[],
  });

  const syncActorDom = (tSec: number) => {
    const s = stateRef.current;
    if (overlayRef.current) {
      overlayRef.current.dataset.shakeEnergy = s.shakeEnergy.toFixed(2);
    }

    if (actorRef.current) {
      const jitterX =
        s.phase === 'dragged' && s.shakeEnergy > 0.14
          ? Math.sin(tSec * 68) * s.shakeEnergy * 7
          : 0;
      actorRef.current.style.transform = `translate3d(${(s.x + jitterX).toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }

    if (shakeFillRef.current && s.shakeMeterUi) {
      const pct = Math.min(100, Math.round(s.shakeEnergy * 100));
      shakeFillRef.current.style.width = `${pct}%`;
    }

    if (bodyWrapRef.current) {
      const isDragged = s.phase === 'dragged';
      const isThrown = s.phase === 'thrown';
      const isGrounded = s.phase === 'grounded';
      const b = s.behavior;

      const isDorobo = isGrounded && b === 'dorobo_dance';
      const isEatTaho = isGrounded && b === 'eat_taho';
      const isClimbWall = isGrounded && b === 'climb_wall';
      const isBackflip = isGrounded && b === 'backflip';
      const isSelfie = isGrounded && b === 'selfie';
      const isStudy = isGrounded && b === 'study_book';
      const isSitSwing = isGrounded && b === 'sit_swing';
      const isRelapse = isGrounded && b === 'relapse';
      const isSleeping = isGrounded && b === 'sleep';
      const isTripped = isGrounded && b === 'trip' && s.phaseTimer < 2.2;
      const isPetting = isGrounded && b === 'pet_dog';
      const isElytra = isGrounded && b === 'elytra_bonk';

      const backflipRot = isBackflip ? -Math.min(360, s.phaseTimer * 250) : 0;
      const bodyTilt = isBackflip
        ? backflipRot
        : isClimbWall
          ? -28
          : isThrown
            ? Math.sin(tSec * 18) * 32
            : isDragged
              ? Math.sin(tSec * 24) * 14
              : isTripped
                ? 68
                : isSleeping
                  ? -84
                  : isRelapse
                    ? 14
                    : isDorobo
                      ? Math.sin(tSec * 10) * 14
                      : isElytra
                        ? -14
                        : 0;

      const bounceY =
        isRelapse || isSitSwing
          ? 10
          : isPetting
            ? 4
            : isDorobo
              ? Math.abs(Math.sin(tSec * 12)) * -7
              : 0;

      bodyWrapRef.current.style.transform = `scaleX(${s.facing}) rotate(${bodyTilt.toFixed(1)}deg) translateY(${bounceY.toFixed(1)}px)`;

      const walkSwing =
        isGrounded && b === 'walk'
          ? Math.sin(tSec * 11) * 20
          : isDragged
            ? Math.sin(tSec * 28) * 34
            : 0;

      const waveAngle =
        s.phase === 'spawn_wait' || (isGrounded && b === 'talk')
          ? -125 + Math.sin(tSec * 10) * 28
          : isDorobo
            ? -130 + Math.sin(tSec * 14) * 55
            : isSelfie
              ? -115
              : isDragged
                ? -145 + Math.sin(tSec * 24) * 25
                : 0;

      const lLegRot =
        isRelapse || isSitSwing
          ? -58 + (isSitSwing ? Math.sin(tSec * 7) * 14 : 0)
          : isClimbWall
            ? Math.sin(tSec * 14) * 28
            : walkSwing;

      const rLegRot =
        isRelapse || isSitSwing
          ? -48 - (isSitSwing ? Math.sin(tSec * 7) * 14 : 0)
          : isClimbWall
            ? -Math.sin(tSec * 14) * 28
            : -walkSwing;

      const lArmRot = isRelapse
        ? -40
        : isDorobo
          ? 110 + Math.cos(tSec * 14) * 50
          : isStudy || isEatTaho
            ? -55
            : isClimbWall
              ? -135 + Math.sin(tSec * 14) * 35
              : isDragged
                ? 140 - Math.sin(tSec * 24) * 25
                : -walkSwing;

      const rArmRot = isPetting
        ? -48 + Math.sin(tSec * 14) * 14
        : isClimbWall
          ? -135 - Math.sin(tSec * 14) * 35
          : isEatTaho
            ? -68 + Math.sin(tSec * 8) * 18
            : waveAngle || (isRelapse ? -35 : walkSwing);

      if (leftLegRef.current) {
        leftLegRef.current.setAttribute('transform', `rotate(${lLegRot.toFixed(1)} 37 68)`);
      }
      if (rightLegRef.current) {
        rightLegRef.current.setAttribute('transform', `rotate(${rLegRot.toFixed(1)} 58 68)`);
      }
      if (leftArmRef.current) {
        leftArmRef.current.setAttribute('transform', `rotate(${lArmRot.toFixed(1)} 20 40)`);
      }
      if (rightArmRef.current) {
        rightArmRef.current.setAttribute('transform', `rotate(${rArmRot.toFixed(1)} 75 40)`);
      }
      if (dogTailRef.current && isPetting) {
        dogTailRef.current.setAttribute(
          'transform',
          `rotate(${(Math.sin(tSec * 18) * 22).toFixed(1)} 9 20)`
        );
      }

      const nextSelfieFlash = isSelfie && Math.sin(tSec * 5.2) > 0.86;
      if (nextSelfieFlash !== s.selfieFlashUi) {
        s.selfieFlashUi = nextSelfieFlash;
        setSelfieFlashVisible(nextSelfieFlash);
      }
    }
  };

  const syncShardsDom = () => {
    const shards = stateRef.current.shards;
    for (let i = 0; i < shards.length; i++) {
      const el = shardElsRef.current[i];
      if (!el) continue;
      const p = shards[i];
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${p.rot.toFixed(1)}deg)`;
    }
  };

  const syncDebrisDom = (thrusters?: Record<string, number>) => {
    const parts = stateRef.current.debrisParts;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const el = debrisElsRef.current[p.id];
      if (el) {
        el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${p.rot.toFixed(1)}deg)`;
      }
      const thEl = debrisThrusterElsRef.current[p.id];
      if (thEl) {
        const val = thrusters ? (thrusters[p.id] ?? 0) : 0;
        thEl.style.opacity = val > 0.08 ? String(Math.min(0.95, val * 1.1).toFixed(2)) : '0';
      }
    }
  };

  const syncShakeUiThresholds = (energy: number) => {
    const s = stateRef.current;
    const meterVisible = s.phase === 'dragged' && energy > 0.05;
    if (meterVisible !== s.shakeMeterUi) {
      s.shakeMeterUi = meterVisible;
      setShowShakeMeter(meterVisible);
    }
    const nextTier: 0 | 1 | 2 = energy > 0.7 ? 2 : energy > 0.35 ? 1 : 0;
    if (nextTier !== s.shakeTierUi) {
      s.shakeTierUi = nextTier;
      setShakeTier(nextTier);
    }
  };

  useEffect(() => {
    if (ironFlashTimerRef.current !== null) {
      window.clearTimeout(ironFlashTimerRef.current);
      ironFlashTimerRef.current = null;
    }
    const startX = spawnOrigin?.x ?? Math.max(240, window.innerWidth * 0.78);
    const startY = spawnOrigin?.y ?? Math.max(210, window.innerHeight * 0.44);
    const floorY = Math.max(300, window.innerHeight - 82);
    const s = stateRef.current;
    s.phase = 'spawn_wait';
    s.phaseTimer = 0;
    s.behavior = 'walk';
    s.behaviorTimer = 3.5;
    s.x = startX;
    s.y = startY;
    s.vx = 105;
    s.vy = 0;
    s.facing = -1;
    s.jumpStartX = startX;
    s.jumpStartY = startY;
    s.jumpEndX = Math.max(90, Math.min(window.innerWidth - 90, startX - 55));
    s.jumpEndY = floorY;
    s.elytraSubPhase = 'ascend';
    s.bonkTimer = 0;
    s.bonkVisibleUi = false;
    s.selfieFlashUi = false;
    s.pointerId = null;
    s.shakeEnergy = 0;
    s.shakeMeterUi = false;
    s.shakeTierUi = 0;
    s.explodeTimer = 0;
    s.reassembleTimer = 0;
    s.shards = [];
    s.debrisParts = [];

    setPhase('spawn_wait');
    setBehavior('walk');
    setBubbleText(null);
    setBonkStarsVisible(false);
    setSparklePuff(null);
    setShowShakeMeter(false);
    setShakeTier(0);
    setHasShards(false);
    setKaboomPos(null);
    setReassembleAnchor(null);
    setIronFlashPos(null);
    setSelfieFlashVisible(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideKey, reporter.id]);

  useEffect(() => {
    if (!spawnOrigin) return;
    const s = stateRef.current;
    if (s.phase === 'spawn_wait') {
      s.x = spawnOrigin.x;
      s.y = spawnOrigin.y;
      s.jumpStartX = spawnOrigin.x;
      s.jumpStartY = spawnOrigin.y;
      syncActorDom((performance.now() % 100000) / 1000);
    }
  }, [spawnOrigin]);

  useLayoutEffect(() => {
    syncActorDom((performance.now() % 100000) / 1000);
    if (hasShards) syncShardsDom();
    if (phase === 'exploded' || phase === 'reassembling') syncDebrisDom();
  }, [phase, behavior, hasShards]);

  const triggerShimejiExplosion = () => {
    const s = stateRef.current;
    s.phase = 'exploded';
    s.pointerId = null;
    s.explodeTimer = SHIMEJI_EXPLODE_DURATION_SEC;
    s.reassembleTimer = 0;
    s.shakeEnergy = 0;
    s.shakeMeterUi = false;
    s.shakeTierUi = 0;
    s.vx = 0;
    s.vy = 0;
    s.facing = 1;
    const centerY = s.y - 39;
    s.debrisParts = createShimejiDebrisParts(s.x, centerY);

    const created: ConfettiShard[] = [];
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 250 + Math.random() * 480;
      created.push({
        id: i,
        x: s.x,
        y: centerY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 160,
        color: SHARD_COLORS[i % SHARD_COLORS.length],
        size: 8 + Math.round(Math.random() * 7),
        rot: Math.random() * 360,
      });
    }
    s.shards = created;
    setHasShards(true);
    setKaboomPos({ x: s.x, y: centerY - 24 });
    setReassembleAnchor(null);
    setShowShakeMeter(false);
    setShakeTier(0);
    setPhase('exploded');
    setBubbleText(null);
    robloxAudio.playExplosion(0.8);
    robloxAudio.playOof();
  };

  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();

    const assignBehavior = (next: ReporterBehavior) => {
      const s = stateRef.current;
      s.behavior = next;
      s.phaseTimer = 0;
      if (s.selfieFlashUi) {
        s.selfieFlashUi = false;
        setSelfieFlashVisible(false);
      }
      setBehavior(next);

      if (next === 'walk') {
        const speed = Math.random() > 0.45 ? 185 : 108;
        s.vx = (Math.random() > 0.5 ? 1 : -1) * speed;
        s.facing = s.vx >= 0 ? 1 : -1;
        s.behaviorTimer = 3.2 + Math.random() * 1.4;
        setBubbleText(null);
      } else if (next === 'talk') {
        s.behaviorTimer = 3.1;
        const line =
          REPORTER_TALK_LINES[
            Math.floor(Math.random() * REPORTER_TALK_LINES.length)
          ];
        setBubbleText(line);
      } else if (next === 'sleep') {
        s.behaviorTimer = 3.6;
        setBubbleText('Zzz...');
      } else if (next === 'pet_dog') {
        s.behaviorTimer = 4.0;
        setBubbleText('Good boy! ♥');
        robloxAudio.playPop();
      } else if (next === 'trip') {
        s.behaviorTimer = 2.5;
        setBubbleText('Oof!');
        robloxAudio.playOof();
      } else if (next === 'relapse') {
        s.behaviorTimer = 4.2;
        const sadLine =
          REPORTER_RELAPSE_LINES[
            Math.floor(Math.random() * REPORTER_RELAPSE_LINES.length)
          ];
        setBubbleText(sadLine);
      } else if (next === 'elytra_bonk') {
        s.elytraSubPhase = 'ascend';
        const dir = s.x < window.innerWidth * 0.5 ? 1 : -1;
        s.facing = dir;
        s.vx = dir * 180;
        s.vy = -420;
        s.behaviorTimer = 4.6;
        setBubbleText('Elytra! ✈️');
        robloxAudio.playJump();
      } else if (next === 'dorobo_dance') {
        s.behaviorTimer = 4.0;
        setBubbleText('Dorobo Dance! 🎵');
        robloxAudio.playPop();
      } else if (next === 'eat_taho') {
        s.behaviorTimer = 3.8;
        setBubbleText('Mainit na Taho! 😋');
        robloxAudio.playTahoBell();
      } else if (next === 'climb_wall') {
        s.climbWallSide = s.x < window.innerWidth * 0.5 ? -1 : 1;
        s.facing = s.climbWallSide === -1 ? 1 : -1;
        s.climbDir = -1;
        s.behaviorTimer = 4.6;
        setBubbleText('Spider-Student! 🧗');
      } else if (next === 'backflip') {
        s.behaviorTimer = 1.9;
        setBubbleText('360° Flip! 🤸');
        robloxAudio.playJump();
      } else if (next === 'selfie') {
        s.behaviorTimer = 3.4;
        setBubbleText('Selfie muna! 📸');
        robloxAudio.playClick(1.3);
      } else if (next === 'study_book') {
        s.behaviorTimer = 3.8;
        setBubbleText('Review Aralin 7! 📖');
      } else if (next === 'sit_swing') {
        s.behaviorTimer = 3.8;
        setBubbleText('Chill lang! 😌');
      }
    };

    const frame = (now: number) => {
      const rawDt = Math.min(0.25, Math.max(0.004, (now - lastMs) / 1000));
      const dt = Math.min(0.05, rawDt);
      lastMs = now;
      const tSec = (now % 100000) / 1000;
      const s = stateRef.current;
      const floorY = Math.max(280, window.innerHeight - 82);
      const minX = 56;
      const maxX = Math.max(120, window.innerWidth - 56);
      const ceilingY = 66;

      s.phaseTimer += dt;
      if (s.bonkTimer > 0) {
        s.bonkTimer = Math.max(0, s.bonkTimer - dt);
        if (s.bonkTimer === 0 && s.bonkVisibleUi) {
          s.bonkVisibleUi = false;
          setBonkStarsVisible(false);
        }
      }

      if (s.shards.length > 0) {
        for (let i = 0; i < s.shards.length; i++) {
          const p = s.shards[i];
          p.vy += 980 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += 320 * dt;
        }
        syncShardsDom();
      }

      if (s.phase === 'spawn_wait') {
        if (s.phaseTimer >= 1.0) {
          s.phase = 'pop_jump';
          s.phaseTimer = 0;
          s.jumpStartX = s.x;
          s.jumpStartY = s.y;
          s.jumpEndX = Math.max(minX + 30, Math.min(maxX - 30, s.x - 65));
          s.jumpEndY = floorY;
          setPhase('pop_jump');
          setSparklePuff({ x: s.x, y: s.y });
          robloxAudio.playJump();
        }
      } else if (s.phase === 'pop_jump') {
        const t = Math.min(1, s.phaseTimer / 0.64);
        const pt = computeJumpArcPoint(
          s.jumpStartX,
          s.jumpStartY,
          s.jumpEndX,
          s.jumpEndY,
          t,
          125
        );
        s.x = pt.x;
        s.y = pt.y;
        if (t >= 1) {
          s.phase = 'grounded';
          s.phaseTimer = 0;
          s.y = floorY;
          s.vx = Math.random() > 0.5 ? 112 : -112;
          s.facing = s.vx >= 0 ? 1 : -1;
          setPhase('grounded');
          assignBehavior('walk');
          setSparklePuff({ x: s.x, y: s.y });
        }
      } else if (s.phase === 'dragged') {
        if (now - s.lastReversalTime > 380 && s.shakeEnergy > 0) {
          s.shakeEnergy = Math.max(0, s.shakeEnergy - dt * 0.32);
          syncShakeUiThresholds(s.shakeEnergy);
          const nextLine = getShimejiPanicLine(s.shakeEnergy);
          setBubbleText((prev) => (prev === nextLine ? prev : nextLine));
        }
      } else if (s.phase === 'thrown') {
        const step = stepThrownPet(
          s.x,
          s.y,
          s.vx,
          s.vy,
          minX,
          maxX,
          ceilingY,
          floorY,
          dt
        );
        s.x = step.x;
        s.y = step.y;
        s.vx = step.vx;
        s.vy = step.vy;
        if (step.vx !== 0) {
          s.facing = step.vx >= 0 ? 1 : -1;
        }
        if (step.bouncedEdge) {
          robloxAudio.playPop();
        }
        if (step.landed) {
          s.phase = 'grounded';
          s.phaseTimer = 0;
          s.y = floorY;
          setPhase('grounded');
          assignBehavior('talk');
          setBubbleText('Whoa!! Safe landing! 😅');
          s.behaviorTimer = 2.0;
        }
      } else if (s.phase === 'exploded') {
        s.explodeTimer -= rawDt;
        const debrisFloor = Math.max(240, window.innerHeight - 56);
        s.debrisParts = stepShimejiDebrisParts(
          s.debrisParts,
          28,
          Math.max(100, window.innerWidth - 28),
          56,
          debrisFloor,
          dt
        );
        syncDebrisDom();
        if (s.explodeTimer < SHIMEJI_EXPLODE_DURATION_SEC - 1.1) {
          setKaboomPos((prev) => (prev === null ? null : null));
        }
        if (s.explodeTimer <= 0) {
          s.shards = [];
          setHasShards(false);
          setKaboomPos(null);
          const targetCx = Math.max(120, Math.min(window.innerWidth - 120, s.x));
          const targetCy = Math.max(170, Math.min(floorY - 95, window.innerHeight * 0.56));
          s.reassembleTargetX = targetCx;
          s.reassembleTargetY = targetCy;
          s.reassembleTimer = 0;
          s.debrisParts = s.debrisParts.map((p) => ({
            ...p,
            startX: p.x,
            startY: p.y,
            startRot: p.rot,
          }));
          s.phase = 'reassembling';
          setReassembleAnchor({ x: targetCx, y: targetCy });
          setPhase('reassembling');
          robloxAudio.playPop();
        }
      } else if (s.phase === 'reassembling') {
        s.reassembleTimer += rawDt;
        const progress = Math.min(1, s.reassembleTimer / SHIMEJI_REASSEMBLE_DURATION_SEC);
        const thrusterMap: Record<string, number> = {};
        for (let i = 0; i < s.debrisParts.length; i++) {
          const p = s.debrisParts[i];
          const ev = evaluateShimejiReassemblePart(
            p,
            s.reassembleTargetX,
            s.reassembleTargetY,
            progress
          );
          p.x = ev.x;
          p.y = ev.y;
          p.rot = ev.rot;
          thrusterMap[p.id] = ev.thruster;
        }
        syncDebrisDom(thrusterMap);
        if (progress >= 1) {
          s.debrisParts = [];
          setReassembleAnchor(null);
          s.x = s.reassembleTargetX;
          s.y = s.reassembleTargetY + 39;
          s.vx = 0;
          s.vy = 45;
          s.facing = 1;
          s.phase = 'thrown';
          setPhase('thrown');
          setIronFlashPos({ x: s.x, y: s.y - 39 });
          if (ironFlashTimerRef.current !== null) {
            window.clearTimeout(ironFlashTimerRef.current);
          }
          ironFlashTimerRef.current = window.setTimeout(() => {
            setIronFlashPos(null);
            ironFlashTimerRef.current = null;
          }, 650);
          setBubbleText('Iron Shimeji ready! 🦾😎');
          robloxAudio.playWallUnlock();
        }
      } else {
        // Grounded / Active Shimeji Cycle across all 14 behaviors!
        s.behaviorTimer -= dt;

        if (s.behavior === 'walk') {
          s.x += s.vx * dt;
          if (s.x <= minX) {
            s.x = minX;
            s.vx = Math.abs(s.vx);
            s.facing = 1;
          } else if (s.x >= maxX) {
            s.x = maxX;
            s.vx = -Math.abs(s.vx);
            s.facing = -1;
          }
          s.y = floorY;
        } else if (s.behavior === 'relapse') {
          const targetCorner = s.x < window.innerWidth * 0.5 ? minX + 16 : maxX - 16;
          const dx = targetCorner - s.x;
          if (Math.abs(dx) > 6) {
            const step = Math.sign(dx) * 145 * dt;
            s.x += step;
            s.facing = dx >= 0 ? 1 : -1;
          }
          s.y = floorY;
        } else if (s.behavior === 'climb_wall') {
          const targetWallX = s.climbWallSide === -1 ? minX - 18 : maxX + 18;
          const dx = targetWallX - s.x;
          if (Math.abs(dx) > 8) {
            s.x += Math.sign(dx) * 240 * dt;
            s.facing = dx >= 0 ? 1 : -1;
            s.y = floorY;
          } else {
            s.x = targetWallX;
            s.facing = s.climbWallSide === -1 ? 1 : -1;
            s.y += s.climbDir * 115 * dt;
            if (s.y <= ceilingY + 120) {
              s.y = ceilingY + 120;
              s.climbDir = 1;
            } else if (s.y >= floorY) {
              s.y = floorY;
              s.climbDir = -1;
            }
          }
        } else if (s.behavior === 'backflip') {
          const t = Math.min(1, s.phaseTimer / 1.45);
          const lift = 4 * 125 * t * (1 - t);
          s.y = floorY - lift;
        } else if (s.behavior === 'elytra_bonk') {
          if (s.elytraSubPhase === 'ascend') {
            const res = stepElytraFlight(
              s.x,
              s.y,
              s.vx,
              s.vy,
              ceilingY,
              floorY,
              dt
            );
            s.x = Math.max(minX, Math.min(maxX, res.x));
            s.y = res.y;
            if (res.bonked) {
              s.elytraSubPhase = 'bonk_fall';
              s.vx = res.vx;
              s.vy = res.vy;
              s.bonkTimer = 1.6;
              if (!s.bonkVisibleUi) {
                s.bonkVisibleUi = true;
                setBonkStarsVisible(true);
              }
              setBubbleText('BONK!');
              robloxAudio.playOof();
            }
          } else {
            s.vy = Math.min(340, s.vy + 220 * dt);
            const res = stepElytraFlight(
              s.x,
              s.y,
              s.vx,
              s.vy,
              ceilingY,
              floorY,
              dt
            );
            s.x = Math.max(minX, Math.min(maxX, res.x));
            s.y = res.y;
            if (res.landed) {
              s.y = floorY;
              s.vx = 0;
              s.vy = 0;
              s.behaviorTimer = Math.min(s.behaviorTimer, 0.35);
            }
          }
        } else {
          s.y = floorY;
        }

        if (s.behaviorTimer <= 0) {
          const next = pickNextReporterBehavior(s.behavior);
          assignBehavior(next);
        }
      }

      syncActorDom(tSec);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      if (ironFlashTimerRef.current !== null) {
        window.clearTimeout(ironFlashTimerRef.current);
        ironFlashTimerRef.current = null;
      }
    };
  }, [slideKey, reporter.id]);

  // Global Pointer Grab / Drag / Shake / Throw Handlers
  const processPointerMove = (clientX: number, clientY: number) => {
    const s = stateRef.current;
    if (s.phase !== 'dragged') return;
    const now = performance.now();
    const dt = Math.max(0.008, Math.min(0.06, (now - s.lastMoveTime) / 1000));
    const dx = clientX - s.lastPointerX;
    const dy = clientY - s.lastPointerY;
    s.lastPointerX = clientX;
    s.lastPointerY = clientY;
    s.lastMoveTime = now;

    s.x = Math.max(40, Math.min(window.innerWidth - 40, clientX + s.dragOffsetX));
    s.y = Math.max(66, Math.min(window.innerHeight - 20, clientY + s.dragOffsetY));
    const instVx = Math.max(-1350, Math.min(1350, dx / dt));
    const instVy = Math.max(-1350, Math.min(1350, dy / dt));
    s.releaseVx = s.releaseVx * 0.35 + instVx * 0.65;
    s.releaseVy = s.releaseVy * 0.35 + instVy * 0.65;
    if (Math.abs(dx) > 2) {
      s.facing = dx > 0 ? 1 : -1;
    }

    const dtSinceReversal = Math.max(0.008, (now - s.lastReversalTime) / 1000);
    const shakeRes = accumulateShakeEnergy(
      s.shakeEnergy,
      dx,
      dy,
      s.prevDx,
      s.prevDy,
      dt,
      dtSinceReversal
    );
    s.shakeEnergy = shakeRes.energy;
    if (shakeRes.reversed) {
      s.lastReversalTime = now;
    }
    if (Math.hypot(dx, dy) >= 7) {
      s.prevDx = dx;
      s.prevDy = dy;
    }

    syncShakeUiThresholds(s.shakeEnergy);
    syncActorDom((now % 100000) / 1000);
    const nextLine = getShimejiPanicLine(s.shakeEnergy);
    setBubbleText((prev) => (prev === nextLine ? prev : nextLine));

    if (shakeRes.exploded) {
      triggerShimejiExplosion();
    }
  };

  const finishPointerDrag = () => {
    const s = stateRef.current;
    if (s.phase !== 'dragged') return;
    const ageMs = performance.now() - s.lastMoveTime;
    const staleDecay = ageMs > 120 ? 0.15 : 1;
    s.pointerId = null;
    s.phase = 'thrown';
    s.vx = s.releaseVx * staleDecay;
    s.vy = Math.min(350, s.releaseVy * staleDecay);
    s.shakeEnergy = 0;
    s.shakeMeterUi = false;
    s.shakeTierUi = 0;
    setShowShakeMeter(false);
    setShakeTier(0);
    setPhase('thrown');
    setBubbleText('WEEEEE!! 💨');
    robloxAudio.playJump();
  };

  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    };
  }, []);

  const handlePetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    if (s.phase === 'exploded' || s.phase === 'reassembling') return;
    e.stopPropagation();
    e.preventDefault();
    dragCleanupRef.current?.();
    const pointerId = e.pointerId;
    s.pointerId = pointerId;
    s.phase = 'dragged';
    s.dragOffsetX = s.x - e.clientX;
    s.dragOffsetY = s.y - e.clientY;
    s.lastPointerX = e.clientX;
    s.lastPointerY = e.clientY;
    const nowMs = performance.now();
    s.lastMoveTime = nowMs;
    s.lastReversalTime = nowMs;
    s.prevDx = 0;
    s.prevDy = 0;
    s.releaseVx = 0;
    s.releaseVy = 0;
    s.shakeEnergy = 0;
    s.shakeMeterUi = false;
    s.shakeTierUi = 0;
    setPhase('dragged');
    setShowShakeMeter(false);
    setShakeTier(0);
    setBubbleText('Hoy!! Bitawan mo ko! 😲');
    robloxAudio.playPop();

    const onWinMove = (ev: PointerEvent) => {
      if (stateRef.current.pointerId === ev.pointerId) {
        processPointerMove(ev.clientX, ev.clientY);
      }
    };
    const onWinUp = (ev: PointerEvent) => {
      if (stateRef.current.pointerId === ev.pointerId) {
        dragCleanupRef.current?.();
        dragCleanupRef.current = null;
        finishPointerDrag();
      }
    };
    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinUp);
    dragCleanupRef.current = () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinUp);
    };
  };

  // Discrete state booleans (zero per-frame allocations)
  const isDragged = phase === 'dragged';
  const isExploded = phase === 'exploded';
  const isReassembling = phase === 'reassembling';
  const isDisassembled = isExploded || isReassembling;
  const isDorobo = phase === 'grounded' && behavior === 'dorobo_dance';
  const isEatTaho = phase === 'grounded' && behavior === 'eat_taho';
  const isSelfie = phase === 'grounded' && behavior === 'selfie';
  const isStudy = phase === 'grounded' && behavior === 'study_book';
  const isSitSwing = phase === 'grounded' && behavior === 'sit_swing';
  const isRelapse = phase === 'grounded' && behavior === 'relapse';
  const isSleeping = phase === 'grounded' && behavior === 'sleep';
  const isTripped = phase === 'grounded' && behavior === 'trip';
  const isPetting = phase === 'grounded' && behavior === 'pet_dog';
  const isElytra = phase === 'grounded' && behavior === 'elytra_bonk';

  const renderDebrisPartSvg = (partId: ShimejiBodyPartId, isFlyingBack: boolean) => {
    if (partId === 'torso') {
      return (
        <svg viewBox="0 0 46 40" className="h-[29px] w-[34px]">
          <rect x="3" y="3" width="40" height="34" rx="5" fill={reporter.shirtColor} />
          <rect x="13" y="12" width="20" height="12" rx="3" fill={reporter.accentColor} />
          {isFlyingBack && (
            <circle cx="23" cy="18" r="5" fill="#67e8f9" stroke="#fef08a" strokeWidth="2" />
          )}
        </svg>
      );
    }
    if (partId === 'head') {
      return (
        <svg viewBox="22 2 52 38" className="h-[28px] w-[38px]">
          <rect x="30" y="10" width="36" height="26" rx="7" fill={reporter.skinColor} />
          {reporter.gender === 'girl' ? (
            <>
              <path
                d="M27 28 L27 14 Q48 1 69 14 L69 32 L63 32 L63 18 L33 18 L33 32 Z"
                fill={reporter.hairColor}
              />
              {reporter.hairStyle === 'ponytail' && (
                <circle cx="24" cy="18" r="7" fill={reporter.hairColor} />
              )}
              <circle cx="64" cy="13" r="3.5" fill={reporter.accentColor} />
            </>
          ) : reporter.hairStyle === 'cap' ? (
            <>
              <path d="M29 18 Q48 4 67 18 Z" fill={reporter.accentColor} />
              <rect x="46" y="13" width="26" height="5" rx="2" fill={reporter.accentColor} />
            </>
          ) : (
            <path
              d="M29 19 L33 7 L43 11 L49 5 L56 11 L65 8 L67 19 Z"
              fill={reporter.hairColor}
            />
          )}
          {isFlyingBack ? (
            <>
              <circle cx="41" cy="22" r="2.6" fill="#38bdf8" />
              <circle cx="55" cy="22" r="2.6" fill="#38bdf8" />
              <path d="M42 29 Q48 32 54 29" stroke="#0f172a" strokeWidth="2" fill="none" />
            </>
          ) : (
            <>
              <text x="37" y="25" fontSize="9" fontWeight="bold" fill="#0f172a">X</text>
              <text x="51" y="25" fontSize="9" fontWeight="bold" fill="#0f172a">X</text>
              <ellipse cx="48" cy="30" rx="4" ry="2.8" fill="#0f172a" />
            </>
          )}
        </svg>
      );
    }
    if (partId === 'leftArm' || partId === 'rightArm') {
      return (
        <svg viewBox="0 0 18 32" className="h-[24px] w-[14px]">
          <rect x="2" y="2" width="13" height="28" rx="4" fill={reporter.skinColor} />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 20 32" className="h-[24px] w-[15px]">
        <rect x="2" y="2" width="15" height="28" rx="3" fill={reporter.pantsColor} />
      </svg>
    );
  };

  return (
    <div
      ref={overlayRef}
      data-testid="reporter-pet-overlay"
      data-phase={phase}
      data-behavior={phase === 'grounded' ? behavior : phase}
      data-shake-energy="0.00"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {/* Explosion Confetti Shards (GPU translate3d via refs) */}
      {hasShards &&
        stateRef.current.shards.map((shard, idx) => (
          <div
            key={shard.id}
            ref={(el) => {
              shardElsRef.current[idx] = el;
            }}
            style={{
              left: 0,
              top: 0,
              width: `${shard.size}px`,
              height: `${shard.size}px`,
              backgroundColor: shard.color,
              transform: `translate3d(${shard.x}px, ${shard.y}px, 0) translate(-50%, -50%) rotate(${shard.rot}deg)`,
              willChange: 'transform',
            }}
            className="absolute rounded-sm shadow"
          />
        ))}

      {/* Iron Man Reassembly Target Core Ring & Status */}
      {isReassembling && reassembleAnchor && (
        <>
          <div
            style={{ left: `${reassembleAnchor.x}px`, top: `${reassembleAnchor.y}px` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 h-24 w-24 rounded-full border-2 border-cyan-300/80 bg-amber-400/15 shadow-[0_0_24px_rgba(56,189,248,0.55)] animate-ping"
          />
          <div
            data-testid="shimeji-ironman-banner"
            style={{ left: `${reassembleAnchor.x}px`, top: `${reassembleAnchor.y - 68}px` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-xl bg-gradient-to-r from-red-600 via-amber-500 to-cyan-500 border-2 border-yellow-200 px-3 py-1 text-xs font-extrabold text-white shadow-xl whitespace-nowrap"
          >
            🦾 REASSEMBLING...
          </div>
        </>
      )}

      {/* Golden Iron Man Snap Flash on Completion */}
      {ironFlashPos && (
        <div
          style={{ left: `${ironFlashPos.x}px`, top: `${ironFlashPos.y}px` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 h-28 w-28 rounded-full bg-gradient-to-r from-amber-300/80 to-cyan-300/80 animate-ping"
        />
      )}

      {/* Disassembled 6 Roblox Body Parts (GPU translate3d via refs) */}
      {isDisassembled &&
        DEBRIS_PART_ORDER.map((partId) => (
          <div
            key={partId}
            ref={(el) => {
              debrisElsRef.current[partId] = el;
            }}
            data-testid={`shimeji-debris-part-${partId}`}
            style={{
              left: 0,
              top: 0,
              willChange: 'transform',
            }}
            className="absolute flex items-center justify-center"
          >
            <div
              ref={(el) => {
                debrisThrusterElsRef.current[partId] = el;
              }}
              style={{ opacity: 0 }}
              className="pointer-events-none absolute -inset-2 rounded-full bg-gradient-to-tr from-cyan-400/70 via-amber-300/60 to-transparent"
            />
            {renderDebrisPartSvg(partId, isReassembling)}
          </div>
        ))}

      {/* BOOOMMM!! Comedic Burst */}
      {kaboomPos && (
        <div
          data-testid="shimeji-kaboom-burst"
          style={{ left: `${kaboomPos.x}px`, top: `${kaboomPos.y}px` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-gradient-to-r from-red-600 via-orange-500 to-yellow-400 border-2 border-white px-4 py-2 font-display text-lg font-extrabold text-white shadow-2xl animate-bounce"
        >
          💥 BOOOMMM!!
        </div>
      )}

      {/* Sparkle Jump / Landing Puff */}
      {sparklePuff && !isDisassembled && (
        <div
          style={{ left: `${sparklePuff.x}px`, top: `${sparklePuff.y - 24}px` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex gap-1 animate-ping opacity-75"
        >
          <span className="h-3 w-3 rounded-full bg-amber-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-white" />
        </div>
      )}

      {/* Interactive Grabbable Reporter Character Anchor (GPU translate3d via refs) */}
      {!isDisassembled && (
        <div
          ref={actorRef}
          data-testid="reporter-pet-actor"
          onPointerDown={handlePetPointerDown}
          title="I-drag, ihagis, o i-shake nang 6 segundo para sumabog!"
          style={{
            left: 0,
            top: 0,
            transform: `translate3d(${stateRef.current.x}px, ${stateRef.current.y}px, 0) translate(-50%, -100%)`,
            willChange: 'transform',
          }}
          className="pointer-events-auto absolute flex flex-col items-center cursor-grab active:cursor-grabbing touch-none select-none"
        >
          {/* Shake-to-Explode Warning Meter (~6 seconds of shaking) */}
          {isDragged && showShakeMeter && (
            <div
              data-testid="shimeji-shake-meter"
              className="mb-1 w-24 rounded-full bg-slate-950/90 border border-white/30 p-0.5 shadow"
            >
              <div
                ref={shakeFillRef}
                style={{ width: `${Math.min(100, Math.round(stateRef.current.shakeEnergy * 100))}%` }}
                className={`h-1.5 rounded-full ${
                  shakeTier === 2 ? 'bg-red-500' : shakeTier === 1 ? 'bg-orange-400' : 'bg-amber-300'
                }`}
              />
            </div>
          )}

          {/* Sad Raincloud during "Relapse" */}
          {isRelapse && (
            <div className="mb-1 flex flex-col items-center animate-bounce">
              <div className="rounded-full bg-slate-500/90 px-2.5 py-0.5 text-[11px] font-bold text-sky-200 shadow">
                ☁️ 💧💧
              </div>
            </div>
          )}

          {/* Musical notes during Dorobo Dance */}
          {isDorobo && (
            <div className="mb-0.5 text-xs font-extrabold text-amber-300 animate-bounce">
              🎵 🎶
            </div>
          )}

          {/* Spinning Head-Bonk Stars */}
          {bonkStarsVisible && (
            <div className="mb-1 flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-extrabold text-slate-950 shadow-lg animate-pulse">
              <span>★ BONK! ★</span>
            </div>
          )}

          {/* Speech / Action Bubble */}
          {bubbleText && !bonkStarsVisible && (
            <div className="mb-1 rounded-xl bg-white border-2 border-slate-300 px-2.5 py-1 text-[11px] font-extrabold text-slate-900 shadow-lg whitespace-nowrap">
              {bubbleText}
            </div>
          )}

          {/* Floating [Reporter Name] Tag */}
          <div
            data-testid="reporter-pet-nametag"
            className="mb-1 rounded-md bg-[#191b1d]/92 border border-white/30 px-2 py-0.5 text-[10px] font-bold text-white shadow whitespace-nowrap"
          >
            <span
              className="inline-block h-1.5 w-1.5 rounded-full mr-1"
              style={{ backgroundColor: reporter.accentColor }}
            />
            {reporter.name}
          </div>

          {/* Character + Props */}
          <div className="relative flex items-end">
            {selfieFlashVisible && (
              <div className="pointer-events-none absolute -top-4 -right-4 h-12 w-12 rounded-full bg-white/90 animate-ping" />
            )}
            <div
              ref={bodyWrapRef}
              style={{
                transform: `scaleX(${stateRef.current.facing}) rotate(0deg) translateY(0px)`,
                transformOrigin: '50% 60%',
              }}
            >
              <svg viewBox="0 0 96 108" className="h-[78px] w-[70px]">
                {/* Dark-Purple Elytra Wings */}
                {isElytra && (
                  <g>
                    <polygon
                      points="26,44 2,74 18,86 38,56"
                      fill="#4c1d95"
                      stroke="#c084fc"
                      strokeWidth="2"
                    />
                    <polygon
                      points="70,44 94,74 78,86 58,56"
                      fill="#5b21b6"
                      stroke="#c084fc"
                      strokeWidth="2"
                    />
                  </g>
                )}

                {/* Legs */}
                <rect
                  ref={leftLegRef}
                  x="30"
                  y="68"
                  width="15"
                  height={isRelapse || isSitSwing ? 18 : 28}
                  rx="3"
                  fill={reporter.pantsColor}
                />
                <rect
                  ref={rightLegRef}
                  x="51"
                  y="68"
                  width="15"
                  height={isRelapse || isSitSwing ? 18 : 28}
                  rx="3"
                  fill={reporter.pantsColor}
                />

                {/* Left Arm */}
                <rect
                  ref={leftArmRef}
                  x="14"
                  y="38"
                  width="13"
                  height="28"
                  rx="4"
                  fill={reporter.skinColor}
                />

                {/* Torso */}
                <rect
                  x="28"
                  y="36"
                  width="40"
                  height="34"
                  rx="5"
                  fill={reporter.shirtColor}
                />
                <rect
                  x="38"
                  y="45"
                  width="20"
                  height="12"
                  rx="3"
                  fill={reporter.accentColor}
                />

                {/* Open Book Prop for study_book */}
                {isStudy && (
                  <g transform="translate(56, 46)">
                    <rect x="0" y="0" width="22" height="16" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
                    <line x1="11" y1="2" x2="11" y2="14" stroke="#64748b" strokeWidth="1.5" />
                  </g>
                )}

                {/* Taho Cup Prop for eat_taho */}
                {isEatTaho && (
                  <g transform="translate(72, 42)">
                    <polygon points="0,0 14,0 12,17 2,17" fill="#fef3c7" stroke="#92400e" strokeWidth="1.5" />
                    <rect x="0" y="0" width="14" height="4" fill="#78350f" />
                  </g>
                )}

                {/* Right Arm */}
                <rect
                  ref={rightArmRef}
                  x="69"
                  y="38"
                  width="13"
                  height="28"
                  rx="4"
                  fill={reporter.skinColor}
                />

                {/* Smartphone Prop for selfie */}
                {isSelfie && (
                  <rect x="81" y="14" width="8" height="14" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
                )}

                {/* Head */}
                <g transform={isRelapse ? 'translate(0, 4) rotate(12 48 22)' : ''}>
                  <rect
                    x="30"
                    y="10"
                    width="36"
                    height="26"
                    rx="7"
                    fill={shakeTier === 2 ? '#fca5a5' : reporter.skinColor}
                  />
                  {reporter.gender === 'girl' ? (
                    <>
                      <path
                        d="M27 28 L27 14 Q48 1 69 14 L69 32 L63 32 L63 18 L33 18 L33 32 Z"
                        fill={reporter.hairColor}
                      />
                      {reporter.hairStyle === 'ponytail' && (
                        <circle cx="24" cy="18" r="7" fill={reporter.hairColor} />
                      )}
                      <circle cx="64" cy="13" r="3.5" fill={reporter.accentColor} />
                    </>
                  ) : reporter.hairStyle === 'cap' ? (
                    <>
                      <path d="M29 18 Q48 4 67 18 Z" fill={reporter.accentColor} />
                      <rect x="46" y="13" width="26" height="5" rx="2" fill={reporter.accentColor} />
                    </>
                  ) : (
                    <path
                      d="M29 19 L33 7 L43 11 L49 5 L56 11 L65 8 L67 19 Z"
                      fill={reporter.hairColor}
                    />
                  )}

                  {/* Eyes & Expression */}
                  {isDragged && shakeTier >= 1 ? (
                    <>
                      <text x="37" y="25" fontSize="9" fontWeight="bold" fill="#0f172a">X</text>
                      <text x="51" y="25" fontSize="9" fontWeight="bold" fill="#0f172a">X</text>
                    </>
                  ) : isSleeping || isRelapse ? (
                    <>
                      <path d="M38 23 Q41 25 44 23" stroke="#0f172a" strokeWidth="2" fill="none" />
                      <path d="M52 23 Q55 25 58 23" stroke="#0f172a" strokeWidth="2" fill="none" />
                    </>
                  ) : (
                    <>
                      <circle cx="41" cy="22" r="2.2" fill="#0f172a" />
                      <circle cx="55" cy="22" r="2.2" fill="#0f172a" />
                    </>
                  )}
                  {isRelapse || isTripped ? (
                    <path d="M43 31 Q48 27 53 31" stroke="#0f172a" strokeWidth="2" fill="none" />
                  ) : isDragged ? (
                    <ellipse cx="48" cy="29" rx="4" ry="3" fill="#0f172a" />
                  ) : (
                    <path d="M42 28 Q48 33 54 28" stroke="#0f172a" strokeWidth="2" fill="none" />
                  )}
                </g>
              </svg>
            </div>

            {/* Cute Blocky Roblox Dog when petting */}
            {isPetting && (
              <div className="ml-1 flex flex-col items-center animate-bounce">
                <span className="text-xs text-rose-400 font-bold mb-0.5">♥ ♥</span>
                <svg viewBox="0 0 56 44" className="h-10 w-12">
                  <rect x="10" y="18" width="28" height="14" rx="3" fill="#d97706" />
                  <rect
                    ref={dogTailRef}
                    x="6"
                    y="14"
                    width="6"
                    height="10"
                    rx="2"
                    fill="#b45309"
                  />
                  <rect x="12" y="30" width="6" height="10" rx="2" fill="#92400e" />
                  <rect x="30" y="30" width="6" height="10" rx="2" fill="#92400e" />
                  <rect x="30" y="8" width="18" height="16" rx="4" fill="#f59e0b" />
                  <rect x="31" y="7" width="5" height="8" rx="2" fill="#78350f" />
                  <rect x="44" y="16" width="8" height="6" rx="2" fill="#fde68a" />
                  <circle cx="41" cy="14" r="1.8" fill="#0f172a" />
                  <circle cx="50" cy="17" r="1.8" fill="#0f172a" />
                </svg>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
