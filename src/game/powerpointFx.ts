export type SlideVfxId =
  | 'eagle'
  | 'sparkles'
  | 'christmas'
  | 'wave'
  | 'confetti'
  | 'lightning'
  | 'fireworks'
  | 'meteor'
  | 'leaves'
  | 'cube3d'
  | 'glitch'
  | 'spotlight';

export const SLIDE_VFX_META: Array<{ id: SlideVfxId; label: string }> = [
  { id: 'eagle', label: 'Philippine Eagle Swoop' },
  { id: 'sparkles', label: 'Golden Sparkle Magic' },
  { id: 'christmas', label: 'Christmas Snow & Lights' },
  { id: 'wave', label: 'Breakwater Ocean Wave' },
  { id: 'confetti', label: 'Roblox Brick Confetti' },
  { id: 'lightning', label: 'Electric Lightning Flash' },
  { id: 'fireworks', label: 'Fiesta Fireworks Burst' },
  { id: 'meteor', label: 'Shooting Star Streak' },
  { id: 'leaves', label: 'Tropical Breeze Leaves' },
  { id: 'cube3d', label: '3D Perspective Flip' },
  { id: 'glitch', label: 'Cyber Pixel Dissolve' },
  { id: 'spotlight', label: 'Golden Curtain Sweep' },
];

export const SLIDE_VFX_IDS: SlideVfxId[] = SLIDE_VFX_META.map((m) => m.id);

export function pickRandomSlideTransition(
  prevId: SlideVfxId | null,
  rng: () => number = Math.random
): SlideVfxId {
  const candidates = prevId
    ? SLIDE_VFX_IDS.filter((id) => id !== prevId)
    : SLIDE_VFX_IDS;
  const idx = Math.min(
    candidates.length - 1,
    Math.max(0, Math.floor(rng() * candidates.length))
  );
  return candidates[idx];
}

export type ReporterBehavior =
  | 'walk'
  | 'talk'
  | 'sleep'
  | 'pet_dog'
  | 'trip'
  | 'relapse'
  | 'elytra_bonk'
  | 'dorobo_dance'
  | 'eat_taho'
  | 'climb_wall'
  | 'backflip'
  | 'selfie'
  | 'study_book'
  | 'sit_swing';

export const ALL_REPORTER_BEHAVIORS: ReporterBehavior[] = [
  'walk',
  'talk',
  'sleep',
  'pet_dog',
  'trip',
  'relapse',
  'elytra_bonk',
  'dorobo_dance',
  'eat_taho',
  'climb_wall',
  'backflip',
  'selfie',
  'study_book',
  'sit_swing',
];

export const NON_RELAPSE_BEHAVIORS: ReporterBehavior[] = ALL_REPORTER_BEHAVIORS.filter(
  (b) => b !== 'relapse'
);

export const REPORTER_TALK_LINES: string[] = [
  'Makinig tayo!',
  "Importante 'to!",
  'Ako na mag-uulat!',
  'Galingan natin sa Aralin 7!',
  'Para sa Barangay Bacao!',
];

export const REPORTER_RELAPSE_LINES: string[] = [
  'Relapse muna...',
  'Ang hirap mag-compute ng badyet...',
  'Sad hours...',
  'Sana pasado sa Filipino...',
];

/**
 * Selects the next Shimeji-style reporter pet animation state across 14 behaviors.
 * Keeps "relapse" (~25% probability) as a frequent comedic signature pose.
 */
export function pickNextReporterBehavior(
  prev: ReporterBehavior | null,
  rng: () => number = Math.random
): ReporterBehavior {
  const r = rng();
  if (r < 0.25 && prev !== 'relapse') {
    return 'relapse';
  }
  const pool = prev
    ? NON_RELAPSE_BEHAVIORS.filter((b) => b !== prev)
    : NON_RELAPSE_BEHAVIORS;
  const normalized = Math.max(
    0,
    Math.min(0.999999, r >= 0.25 ? (r - 0.25) / 0.75 : r / 0.25)
  );
  const idx = Math.floor(normalized * pool.length);
  return pool[idx];
}

/**
 * Computes parabolic jump trajectory from slide spawn card onto bottom floor.
 */
export function computeJumpArcPoint(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  t: number,
  peakHeight: number = 135
): { x: number; y: number } {
  const clampedT = Math.max(0, Math.min(1, t));
  const x = startX + (endX - startX) * clampedT;
  const linearY = startY + (endY - startY) * clampedT;
  const arcLift = 4 * peakHeight * clampedT * (1 - clampedT);
  return {
    x,
    y: linearY - arcLift,
  };
}

/**
 * Advances Elytra upward flight & checks for top-ceiling head BONK collision.
 */
export function stepElytraFlight(
  x: number,
  y: number,
  vx: number,
  vy: number,
  ceilingY: number,
  floorY: number,
  dt: number
): { x: number; y: number; vx: number; vy: number; bonked: boolean; landed: boolean } {
  const nextX = x + vx * dt;
  const nextY = y + vy * dt;
  if (nextY <= ceilingY && vy < 0) {
    return {
      x: nextX,
      y: ceilingY,
      vx: vx * 0.35,
      vy: 140,
      bonked: true,
      landed: false,
    };
  }
  if (nextY >= floorY && vy > 0) {
    return {
      x: nextX,
      y: floorY,
      vx: 0,
      vy: 0,
      bonked: false,
      landed: true,
    };
  }
  return {
    x: nextX,
    y: nextY,
    vx,
    vy,
    bonked: false,
    landed: false,
  };
}

export const SHIMEJI_EXPLODE_DURATION_SEC = 3.0;
export const SHIMEJI_REASSEMBLE_DURATION_SEC = 1.15;

export type ShimejiBodyPartId =
  | 'torso'
  | 'head'
  | 'leftArm'
  | 'rightArm'
  | 'leftLeg'
  | 'rightLeg';

export interface ShimejiDebrisPart {
  id: ShimejiBodyPartId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  startX: number;
  startY: number;
  startRot: number;
  socketX: number;
  socketY: number;
  reassembleDelay: number;
  reassembleSpan: number;
  arcSide: number;
}

/**
 * Returns escalating Taglish panic dialogue across the ~6-second shake ramp.
 */
export function getShimejiPanicLine(energy01: number): string {
  if (energy01 >= 0.82) return 'WAGGGG PLSSS— 💥💥';
  if (energy01 >= 0.58) return 'WAITTT PLSSS!! 😭';
  if (energy01 >= 0.34) return 'NONONO!! Wait lang!! 😰';
  if (energy01 >= 0.12) return 'Stopp!! Huy stopp!! 😵';
  return 'Hoy!! Bitawan mo ko! 😲';
}

/**
 * Accumulates shake energy ONLY on true back-and-forth directional reversals
 * (angle > ~110 deg). Fast normal drags or throws in one direction add ZERO
 * energy, and sustained shaking takes ~6 seconds to reach explosion (>= 1.0).
 */
export function accumulateShakeEnergy(
  currentEnergy: number,
  dx: number,
  dy: number,
  prevDx: number,
  prevDy: number,
  dt: number,
  dtSinceLastReversal: number = dt
): { energy: number; exploded: boolean; reversed: boolean } {
  const mag = Math.hypot(dx, dy);
  const prevMag = Math.hypot(prevDx, prevDy);
  const dot = dx * prevDx + dy * prevDy;
  const cosTheta = mag >= 7 && prevMag >= 7 ? dot / (mag * prevMag) : 1;
  const reversed = mag >= 7 && prevMag >= 7 && cosTheta < -0.35;

  let energy = currentEnergy;
  if (reversed) {
    // Rate-capped (~0.172/s -> ~5.8-6.0s of continuous shaking to hit 1.0)
    const boundedInterval = Math.max(0.008, Math.min(0.32, dtSinceLastReversal));
    const gain = Math.min(0.056, boundedInterval * 0.172);
    energy = Math.min(1.05, energy + gain);
  } else if (dtSinceLastReversal > 0.36) {
    // Decay smoothly only when stopped or dragging cleanly without shaking
    energy = Math.max(0, energy - dt * 0.3);
  }

  return {
    energy,
    exploded: energy >= 1.0,
    reversed,
  };
}

/**
 * Spawns all 6 Roblox reporter body parts blasting outward across the PowerPoint.
 * Socket offsets are relative to the assembled 70x78 SVG center (cx, cy).
 */
export function createShimejiDebrisParts(
  cx: number,
  cy: number
): ShimejiDebrisPart[] {
  const specs: Array<{
    id: ShimejiBodyPartId;
    vx: number;
    vy: number;
    vRot: number;
    socketX: number;
    socketY: number;
    reassembleDelay: number;
    reassembleSpan: number;
    arcSide: number;
  }> = [
    {
      id: 'torso',
      vx: 110,
      vy: -560,
      vRot: 280,
      socketX: 0,
      socketY: -1,
      reassembleDelay: 0.0,
      reassembleSpan: 0.56,
      arcSide: 18,
    },
    {
      id: 'head',
      vx: -175,
      vy: -760,
      vRot: -430,
      socketX: 0,
      socketY: -23,
      reassembleDelay: 0.34,
      reassembleSpan: 0.66,
      arcSide: -48,
    },
    {
      id: 'leftArm',
      vx: -630,
      vy: -640,
      vRot: -580,
      socketX: -20,
      socketY: -1.5,
      reassembleDelay: 0.22,
      reassembleSpan: 0.66,
      arcSide: -62,
    },
    {
      id: 'rightArm',
      vx: 650,
      vy: -610,
      vRot: 560,
      socketX: 20,
      socketY: -1.5,
      reassembleDelay: 0.25,
      reassembleSpan: 0.65,
      arcSide: 62,
    },
    {
      id: 'leftLeg',
      vx: -460,
      vy: -430,
      vRot: -490,
      socketX: -7.6,
      socketY: 20.2,
      reassembleDelay: 0.12,
      reassembleSpan: 0.66,
      arcSide: -40,
    },
    {
      id: 'rightLeg',
      vx: 490,
      vy: -450,
      vRot: 510,
      socketX: 7.6,
      socketY: 20.2,
      reassembleDelay: 0.15,
      reassembleSpan: 0.65,
      arcSide: 40,
    },
  ];

  return specs.map((sp) => ({
    id: sp.id,
    x: cx + sp.socketX,
    y: cy + sp.socketY,
    vx: sp.vx,
    vy: sp.vy,
    rot: 0,
    vRot: sp.vRot,
    startX: cx + sp.socketX,
    startY: cy + sp.socketY,
    startRot: 0,
    socketX: sp.socketX,
    socketY: sp.socketY,
    reassembleDelay: sp.reassembleDelay,
    reassembleSpan: sp.reassembleSpan,
    arcSide: sp.arcSide,
  }));
}

/**
 * Advances scattered body parts with gravity + all-around PowerPoint slide wall/floor bounces.
 */
export function stepShimejiDebrisParts(
  parts: ShimejiDebrisPart[],
  minX: number,
  maxX: number,
  ceilingY: number,
  floorY: number,
  dt: number
): ShimejiDebrisPart[] {
  const gravity = 1320;
  return parts.map((p) => {
    let vy = p.vy + gravity * dt;
    let vx = p.vx * Math.max(0, 1 - dt * 0.2);
    let x = p.x + vx * dt;
    let y = p.y + vy * dt;
    let vRot = p.vRot;
    let rot = p.rot + vRot * dt;

    if (x <= minX) {
      x = minX;
      vx = Math.abs(vx) * 0.78;
      vRot = -vRot * 0.85;
    } else if (x >= maxX) {
      x = maxX;
      vx = -Math.abs(vx) * 0.78;
      vRot = -vRot * 0.85;
    }

    if (y <= ceilingY) {
      y = ceilingY;
      vy = Math.abs(vy) * 0.72;
    } else if (y >= floorY) {
      y = floorY;
      if (Math.abs(vy) > 170) {
        vy = -Math.abs(vy) * 0.58;
        vx *= 0.84;
        vRot *= 0.78;
      } else {
        vy = 0;
        vx *= Math.max(0, 1 - dt * 5.5);
        vRot *= Math.max(0, 1 - dt * 6.0);
      }
    }

    return {
      ...p,
      x,
      y,
      vx,
      vy,
      rot,
      vRot,
    };
  });
}

/**
 * Computes Iron Man nanotech homing flight position, rotation, and thruster intensity
 * for a single body part flying back to its socket on the assembled character.
 */
export function evaluateShimejiReassemblePart(
  part: ShimejiDebrisPart,
  targetCx: number,
  targetCy: number,
  progress01: number
): { x: number; y: number; rot: number; thruster: number; locked: boolean } {
  const rawLocal = (progress01 - part.reassembleDelay) / Math.max(0.1, part.reassembleSpan);
  const localT = Math.max(0, Math.min(1, rawLocal));
  // Smooth cubic ease-in-out
  const ease =
    localT < 0.5
      ? 4 * localT * localT * localT
      : 1 - Math.pow(-2 * localT + 2, 3) / 2;

  const endX = targetCx + part.socketX;
  const endY = targetCy + part.socketY;
  const arcLift = Math.sin(localT * Math.PI) * -55;
  const arcDrift = Math.sin(localT * Math.PI) * part.arcSide;

  const x = part.startX + (endX - part.startX) * ease + arcDrift;
  const y = part.startY + (endY - part.startY) * ease + arcLift;

  // Spin cleanly down to 0deg using shortest modular residual from startRot
  const modRot = ((part.startRot % 360) + 540) % 360 - 180;
  const rot = modRot * (1 - ease);
  const thruster = localT > 0.02 && localT < 0.96 ? Math.sin(localT * Math.PI) : 0;

  return {
    x,
    y,
    rot,
    thruster,
    locked: localT >= 0.999,
  };
}

/**
 * Steps ballistic throw physics for a Shimeji pet with screen-edge & ceiling bounces.
 */
export function stepThrownPet(
  x: number,
  y: number,
  vx: number,
  vy: number,
  minX: number,
  maxX: number,
  ceilingY: number,
  floorY: number,
  dt: number
): {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bouncedEdge: boolean;
  landed: boolean;
} {
  const gravity = 1550;
  let nextVy = vy + gravity * dt;
  let nextVx = vx * Math.max(0, 1 - dt * 0.45);
  let nextX = x + nextVx * dt;
  let nextY = y + nextVy * dt;
  let bouncedEdge = false;

  if (nextX <= minX) {
    nextX = minX;
    nextVx = Math.abs(nextVx) * 0.68;
    bouncedEdge = true;
  } else if (nextX >= maxX) {
    nextX = maxX;
    nextVx = -Math.abs(nextVx) * 0.68;
    bouncedEdge = true;
  }

  if (nextY <= ceilingY) {
    nextY = ceilingY;
    nextVy = Math.abs(nextVy) * 0.55;
    bouncedEdge = true;
  }

  if (nextY >= floorY) {
    if (Math.abs(nextVy) > 290) {
      nextY = floorY;
      nextVy = -Math.abs(nextVy) * 0.42;
      nextVx *= 0.72;
      return {
        x: nextX,
        y: nextY,
        vx: nextVx,
        vy: nextVy,
        bouncedEdge: true,
        landed: false,
      };
    }
    return {
      x: nextX,
      y: floorY,
      vx: 0,
      vy: 0,
      bouncedEdge,
      landed: true,
    };
  }

  return {
    x: nextX,
    y: nextY,
    vx: nextVx,
    vy: nextVy,
    bouncedEdge,
    landed: false,
  };
}

export type KineticTransitionId =
  | 'cube-turn'
  | 'morph-zoom'
  | 'blueprint-unroll'
  | 'accordion-reveal'
  | 'origami-flip'
  | 'slide-push';

export interface KineticTransitionInfo {
  id: KineticTransitionId;
  label: string;
  cssClass: string;
  enterClassNext: string;
  exitClassNext: string;
  enterClassPrev: string;
  exitClassPrev: string;
  durationMs: number;
}

export const KINETIC_TRANSITIONS: KineticTransitionInfo[] = [
  {
    id: 'cube-turn',
    label: '3D Cube Turn',
    cssClass: 'ppt-kinetic-cube-turn',
    enterClassNext: 'ppt-enter-cube-next',
    exitClassNext: 'ppt-exit-cube-next',
    enterClassPrev: 'ppt-enter-cube-prev',
    exitClassPrev: 'ppt-exit-cube-prev',
    durationMs: 560,
  },
  {
    id: 'morph-zoom',
    label: 'Morph Portal Zoom',
    cssClass: 'ppt-kinetic-morph-zoom',
    enterClassNext: 'ppt-enter-morph-next',
    exitClassNext: 'ppt-exit-morph-next',
    enterClassPrev: 'ppt-enter-morph-prev',
    exitClassPrev: 'ppt-exit-morph-prev',
    durationMs: 520,
  },
  {
    id: 'blueprint-unroll',
    label: 'Blueprint Unroll',
    cssClass: 'ppt-kinetic-blueprint-unroll',
    enterClassNext: 'ppt-enter-unroll-next',
    exitClassNext: 'ppt-exit-unroll-next',
    enterClassPrev: 'ppt-enter-unroll-prev',
    exitClassPrev: 'ppt-exit-unroll-prev',
    durationMs: 560,
  },
  {
    id: 'accordion-reveal',
    label: 'Accordion Split-Reveal',
    cssClass: 'ppt-kinetic-accordion-reveal',
    enterClassNext: 'ppt-enter-accordion-next',
    exitClassNext: 'ppt-exit-accordion-next',
    enterClassPrev: 'ppt-enter-accordion-prev',
    exitClassPrev: 'ppt-exit-accordion-prev',
    durationMs: 540,
  },
  {
    id: 'origami-flip',
    label: 'Origami Card Flip',
    cssClass: 'ppt-kinetic-origami-flip',
    enterClassNext: 'ppt-enter-origami-next',
    exitClassNext: 'ppt-exit-origami-next',
    enterClassPrev: 'ppt-enter-origami-prev',
    exitClassPrev: 'ppt-exit-origami-prev',
    durationMs: 560,
  },
  {
    id: 'slide-push',
    label: 'Momentum Slide-Push',
    cssClass: 'ppt-kinetic-slide-push',
    enterClassNext: 'ppt-enter-push-next',
    exitClassNext: 'ppt-exit-push-next',
    enterClassPrev: 'ppt-enter-push-prev',
    exitClassPrev: 'ppt-exit-push-prev',
    durationMs: 500,
  },
];

export function getKineticTransitionClasses(
  transition: KineticTransitionInfo,
  direction: 'next' | 'prev'
): { enterClass: string; exitClass: string; durationMs: number } {
  return direction === 'next'
    ? {
        enterClass: transition.enterClassNext,
        exitClass: transition.exitClassNext,
        durationMs: transition.durationMs,
      }
    : {
        enterClass: transition.enterClassPrev,
        exitClass: transition.exitClassPrev,
        durationMs: transition.durationMs,
      };
}

export function pickRandomKineticTransition(
  excludeId?: KineticTransitionId | null
): KineticTransitionInfo {
  const pool = excludeId
    ? KINETIC_TRANSITIONS.filter((t) => t.id !== excludeId)
    : KINETIC_TRANSITIONS;
  return pool[Math.floor(Math.random() * pool.length)];
}

