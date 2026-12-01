import type { BuildingInfo, PowerPointSlide } from '../data/aralin7Data';

export interface Vec2 {
  x: number;
  z: number;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export interface InteractableTarget {
  id: string;
  kind:
    | 'powerpoint'
    | 'npc'
    | 'car'
    | 'tricycle'
    | 'magtataho'
    | 'tnt'
    | 'pedestrian';
  buildingId: number;
  deckId?: string;
  npcId?: string;
  pedestrianId?: number;
  promptText: string;
  x: number;
  y: number;
  z: number;
}

export interface CarPhysicsState {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
}

export interface PaginatedPowerPointSlide extends PowerPointSlide {
  partIndex: number;
  totalParts: number;
  originalSlideNumber: number;
}

export interface AvatarAppearance {
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  hatStyle: 'cap' | 'beanie' | 'fedora' | 'spiky' | 'none';
  hasGlasses: boolean;
  hasBackpack: boolean;
}

export interface DayNightState {
  progress: number; // 0..1 (0 = 6:00 AM, 0.25 = Noon, 0.5 = 6:00 PM, 0.75 = Midnight)
  sunElevation: number; // -1..1
  sunAngle: number; // radians
  isNight: boolean;
  dayFactor: number; // 0..1
  twilightFactor: number; // 0..1
  skyHex: number;
  fogHex: number;
  sunIntensity: number;
  hemiIntensity: number;
  nightGlow: number;
  starOpacity: number;
  clockLabel: string;
  phaseLabel: string;
}

export const ISLAND_HALF_EXTENT = 124;
export const DAY_NIGHT_CYCLE_SECONDS = 600; // 10-minute full cycle (300s day + 300s night)
export const DEFAULT_DAY_START_PROGRESS = 0.21; // ~11:02 AM bright sunny daylight on World 2 entry

export function clampToIslandBounds(
  x: number,
  z: number,
  halfExtent = ISLAND_HALF_EXTENT
): Vec2 {
  return {
    x: Math.max(-halfExtent, Math.min(halfExtent, x)),
    z: Math.max(-halfExtent, Math.min(halfExtent, z)),
  };
}

export function clampFov(fov: number): number {
  return Math.max(60, Math.min(100, Math.round(fov)));
}

// -1.536 rad (~ -88° camPitch) -> +88° look-up into the sky; +1.483 rad (~ +85° camPitch) -> -85° look-down
export const EXPLORE_MIN_PITCH = -1.536;
export const EXPLORE_MAX_PITCH = 1.483;
export const SCOPED_MIN_PITCH = -1.536;
export const SCOPED_MAX_PITCH = 1.483;

export function clampCameraPitch(pitch: number, isScoped: boolean): number {
  const minPitch = isScoped ? SCOPED_MIN_PITCH : EXPLORE_MIN_PITCH;
  const maxPitch = isScoped ? SCOPED_MAX_PITCH : EXPLORE_MAX_PITCH;
  return Math.max(minPitch, Math.min(maxPitch, pitch));
}

export function dampValue(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Computes elevated building title sign Y coordinate cleanly +4.0 units
 * clear above the highest peak of the building roof.
 */
export function getElevatedSignY(wallHeight = 6.6, roofPeakHeight = 3.2): number {
  return wallHeight + roofPeakHeight + 4.0;
}

/**
 * Computes normalized horizontal world movement direction relative to camera yaw.
 * forwardInput: +1 (W/Up) / -1 (S/Down)
 * rightInput: +1 (D/Right) / -1 (A/Left)
 */
export function computeCameraRelativeMovement(
  forwardInput: number,
  rightInput: number,
  camForwardX: number,
  camForwardZ: number
): Vec2 {
  const len = Math.hypot(camForwardX, camForwardZ);
  const fx = len > 1e-5 ? camForwardX / len : 0;
  const fz = len > 1e-5 ? camForwardZ / len : -1;
  // Right vector in XZ (forward x up(0,1,0) => (-fz, fx))
  const rx = -fz;
  const rz = fx;

  const mx = fx * forwardInput + rx * rightInput;
  const mz = fz * forwardInput + rz * rightInput;
  const mLen = Math.hypot(mx, mz);
  if (mLen < 1e-5) return { x: 0, z: 0 };
  return { x: mx / mLen, z: mz / mLen };
}

export const DEFAULT_WALK_SPEED_MULTIPLIER = 0.5;
export const DEFAULT_CAR_SPEED_MULTIPLIER = 0.5;

/**
 * Steps arcade Roblox car driving physics with smooth acceleration, friction,
 * steering wheel angle, and obstacle collision resolution.
 */
export function stepCarPhysics(
  state: CarPhysicsState,
  throttle: number,
  steerInput: number,
  dt: number,
  obstacles: AABB[],
  halfExtent = ISLAND_HALF_EXTENT - 2,
  vehicleRadius = 2.65,
  speedMultiplier = 1
): CarPhysicsState {
  const spdMul = Math.max(0.1, Math.min(6, speedMultiplier));
  const maxForward = 29 * spdMul;
  const maxReverse = -12 * spdMul;
  const accel = 34 * spdMul;
  const brakeDecel = 42 * spdMul;

  let speed = state.speed;
  if (throttle > 0) {
    speed = Math.min(maxForward, speed + accel * dt);
  } else if (throttle < 0) {
    if (speed > 0.5) {
      speed = Math.max(0, speed - brakeDecel * dt);
    } else {
      speed = Math.max(maxReverse, speed - accel * 0.65 * dt);
    }
  } else {
    speed = dampValue(speed, 0, 4.6, dt);
    if (Math.abs(speed) < 0.08) speed = 0;
  }

  const targetSteer = -steerInput * 0.55;
  const steerAngle = dampValue(state.steerAngle, targetSteer, 14, dt);

  let yaw = state.yaw;
  if (Math.abs(speed) > 0.2) {
    const turnDir = speed >= 0 ? 1 : -1;
    const speedFactor = Math.min(1, Math.abs(speed) / (7.5 * Math.max(0.25, spdMul)));
    yaw += steerAngle * 3.25 * speedFactor * turnDir * dt;
  }

  // Forward direction in Three.js where yaw=0 faces -Z
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);

  const nextX = state.x + fwdX * speed * dt;
  const nextZ = state.z + fwdZ * speed * dt;
  const resolved = resolveObstacleCollision(
    nextX,
    nextZ,
    vehicleRadius,
    obstacles,
    halfExtent
  );

  // Damp speed if we bumped solidly into a wall
  const movedDist = Math.hypot(resolved.x - state.x, resolved.z - state.z);
  const expectedDist = Math.abs(speed * dt);
  if (expectedDist > 0.02 && movedDist < expectedDist * 0.35) {
    speed *= 0.25;
  }

  const wheelSpin = state.wheelSpin + speed * dt * 1.4;

  return {
    x: resolved.x,
    z: resolved.z,
    yaw,
    speed,
    steerAngle,
    wheelSpin,
  };
}

/**
 * Creates 5 non-blocking wall AABBs for a walk-in building, leaving a wide open doorway
 * so the player never gets stuck walking in or out.
 */
export function createWalkInBuildingWalls(b: BuildingInfo): AABB[] {
  const wallT = 0.55;
  const halfW = b.width / 2;
  const halfD = b.depth / 2;
  const halfDoor = b.doorWidth / 2;
  const cx = b.center.x;
  const cz = b.center.z;

  const walls: AABB[] = [];
  // Left wall
  walls.push({
    minX: cx - halfW - wallT / 2,
    maxX: cx - halfW + wallT / 2,
    minZ: cz - halfD,
    maxZ: cz + halfD,
    label: `${b.name} West`,
  });
  // Right wall
  walls.push({
    minX: cx + halfW - wallT / 2,
    maxX: cx + halfW + wallT / 2,
    minZ: cz - halfD,
    maxZ: cz + halfD,
    label: `${b.name} East`,
  });

  if (b.doorSide === 'south') {
    // Solid North wall
    walls.push({
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD - wallT / 2,
      maxZ: cz - halfD + wallT / 2,
      label: `${b.name} Back`,
    });
    // South wall split around wide doorway
    walls.push({
      minX: cx - halfW,
      maxX: cx - halfDoor,
      minZ: cz + halfD - wallT / 2,
      maxZ: cz + halfD + wallT / 2,
      label: `${b.name} Front-L`,
    });
    walls.push({
      minX: cx + halfDoor,
      maxX: cx + halfW,
      minZ: cz + halfD - wallT / 2,
      maxZ: cz + halfD + wallT / 2,
      label: `${b.name} Front-R`,
    });
  } else {
    // Solid South wall
    walls.push({
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz + halfD - wallT / 2,
      maxZ: cz + halfD + wallT / 2,
      label: `${b.name} Back`,
    });
    // North wall split around wide doorway
    walls.push({
      minX: cx - halfW,
      maxX: cx - halfDoor,
      minZ: cz - halfD - wallT / 2,
      maxZ: cz - halfD + wallT / 2,
      label: `${b.name} Front-L`,
    });
    walls.push({
      minX: cx + halfDoor,
      maxX: cx + halfW,
      minZ: cz - halfD - wallT / 2,
      maxZ: cz - halfD + wallT / 2,
      label: `${b.name} Front-R`,
    });
  }

  return walls;
}

export function isPointInsideBuilding(
  x: number,
  z: number,
  b: BuildingInfo,
  margin = 0.2
): boolean {
  const halfW = b.width / 2 - margin;
  const halfD = b.depth / 2 - margin;
  return (
    x >= b.center.x - halfW &&
    x <= b.center.x + halfW &&
    z >= b.center.z - halfD &&
    z <= b.center.z + halfD
  );
}

export function resolveObstacleCollision(
  x: number,
  z: number,
  radius: number,
  obstacles: AABB[],
  halfExtent = ISLAND_HALF_EXTENT
): Vec2 {
  let rx = x;
  let rz = z;

  for (let i = 0; i < obstacles.length; i++) {
    const box = obstacles[i];
    const closestX = Math.max(box.minX, Math.min(rx, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(rz, box.maxZ));

    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        const penLeft = Math.abs(rx - box.minX);
        const penRight = Math.abs(box.maxX - rx);
        const penTop = Math.abs(rz - box.minZ);
        const penBottom = Math.abs(box.maxZ - rz);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);

        if (minPen === penLeft) rx = box.minX - radius;
        else if (minPen === penRight) rx = box.maxX + radius;
        else if (minPen === penTop) rz = box.minZ - radius;
        else rz = box.maxZ + radius;
      }
    }
  }

  return clampToIslandBounds(rx, rz, halfExtent);
}

export function findNearestInteractable(
  px: number,
  pz: number,
  targets: InteractableTarget[],
  maxDistance = 4.6
): { target: InteractableTarget; distance: number } | null {
  let best: InteractableTarget | null = null;
  let bestDistSq = maxDistance * maxDistance;

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const dx = px - t.x;
    const dz = pz - t.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      best = t;
    }
  }

  if (!best) return null;
  return { target: best, distance: Math.sqrt(bestDistSq) };
}

/**
 * Automatically splits dense PowerPoint slides into clean, projector-readable pages
 * so oversized 24px-32px classroom typography fits 100vh with zero clipping or overflow.
 */
export function autoPaginateSlides(
  slides: PowerPointSlide[]
): PaginatedPowerPointSlide[] {
  const result: PaginatedPowerPointSlide[] = [];

  for (const slide of slides) {
    const chunks: Array<
      Omit<PaginatedPowerPointSlide, 'partIndex' | 'totalParts' | 'originalSlideNumber'>
    > = [];

    const hasBudget = Boolean(slide.showBudgetTable);
    const hasCallout = Boolean(slide.callout);
    const paragraphs = slide.paragraphs ?? [];
    const bullets = slide.bullets ?? [];

    // Special handling for compact SIMPLE 6-item slide: split intro paragraph & 3+3 chips
    if (slide.visualKind === 'simple' && bullets.length === 6) {
      chunks.push({
        ...slide,
        callout: undefined,
        paragraphs,
        bullets: bullets.slice(0, 3),
        showBudgetTable: false,
      });
      chunks.push({
        ...slide,
        callout: undefined,
        paragraphs: undefined,
        bullets: bullets.slice(3, 6),
        showBudgetTable: false,
      });
    } else if (hasBudget) {
      // Show budget table cleanly by itself first, then any accompanying bullets
      chunks.push({
        ...slide,
        callout: slide.callout,
        paragraphs: undefined,
        bullets: undefined,
        showBudgetTable: true,
      });
      if (bullets.length > 0) {
        for (let i = 0; i < bullets.length; i += 2) {
          chunks.push({
            ...slide,
            callout: undefined,
            paragraphs: undefined,
            bullets: bullets.slice(i, i + 2),
            showBudgetTable: false,
          });
        }
      }
    } else {
      // Determine if intro (callout/paragraphs) needs its own first card
      const totalChars =
        (slide.callout?.text.length ?? 0) +
        paragraphs.reduce((acc, p) => acc + p.length, 0) +
        bullets.reduce(
          (acc, b) =>
            acc +
            (b.label?.length ?? 0) +
            b.text.length +
            (b.subBullets?.join('').length ?? 0),
          0
        );

      const hasSubBullets = bullets.some((b) => (b.subBullets?.length ?? 0) > 0);
      const maxBulletsPerChunk = hasSubBullets ? 1 : totalChars > 460 ? 2 : 2;

      if ((hasCallout || paragraphs.length > 0) && bullets.length > 1) {
        chunks.push({
          ...slide,
          callout: slide.callout,
          paragraphs: paragraphs.length > 0 ? paragraphs : undefined,
          bullets: undefined,
          showBudgetTable: false,
        });
        for (let i = 0; i < bullets.length; i += maxBulletsPerChunk) {
          chunks.push({
            ...slide,
            callout: undefined,
            paragraphs: undefined,
            bullets: bullets.slice(i, i + maxBulletsPerChunk),
            showBudgetTable: false,
          });
        }
      } else if (bullets.length > maxBulletsPerChunk) {
        for (let i = 0; i < bullets.length; i += maxBulletsPerChunk) {
          chunks.push({
            ...slide,
            callout: i === 0 ? slide.callout : undefined,
            paragraphs: i === 0 && paragraphs.length > 0 ? paragraphs : undefined,
            bullets: bullets.slice(i, i + maxBulletsPerChunk),
            showBudgetTable: false,
          });
        }
      } else {
        chunks.push({
          ...slide,
          showBudgetTable: false,
        });
      }
    }

    const totalParts = chunks.length;
    chunks.forEach((chunk, idx) => {
      result.push({
        ...chunk,
        slideNumber: result.length + 1,
        originalSlideNumber: slide.slideNumber,
        partIndex: idx + 1,
        totalParts,
      });
    });
  }

  return result;
}

export function computeProjectBudgetTotal(
  items: Array<{ amount: number }>
): number {
  return items.reduce((sum, item) => sum + item.amount, 0);
}

export function formatPeso(amount: number): string {
  return (
    'PHP ' +
    amount.toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * Math.max(0, Math.min(1, t)));
}

export function lerpHexColor(hexA: number, hexB: number, t: number): number {
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = lerpChannel(rA, rB, t);
  const g = lerpChannel(gA, gB, t);
  const b = lerpChannel(bA, bB, t);
  return (r << 16) | (g << 8) | b;
}

/**
 * Computes full 10-minute (600s) Day/Night state from normalized progress (0..1).
 * 0.00 = 6:00 AM Sunrise, 0.25 = 12:00 PM Noon, 0.50 = 6:00 PM Sunset, 0.75 = 12:00 AM Midnight.
 */
export function computeDayNightState(rawProgress: number): DayNightState {
  const progress = ((rawProgress % 1) + 1) % 1;
  const sunAngle = progress * Math.PI * 2;
  const sunElevation = Math.sin(sunAngle); // +1 noon, -1 midnight
  const isNight = progress >= 0.5;

  const dayFactor = Math.max(0, Math.min(1, (sunElevation + 0.16) / 0.42));
  const twilightFactor = Math.max(0, 1 - Math.abs(sunElevation) / 0.24);

  // Sky color blend: Deep Night (#0b132b) -> Warm Sunrise/Sunset (#e87d4b) -> Crisp Day (#5c96e0)
  const nightSky = 0x0b132b;
  const twilightSky = 0xec7c47;
  const daySky = 0x5c96e0;
  const baseSky = lerpHexColor(nightSky, daySky, dayFactor);
  const skyHex = lerpHexColor(baseSky, twilightSky, twilightFactor * 0.65);

  const nightFog = 0x0f172a;
  const dayFog = 0x6ba2e6;
  const fogBase = lerpHexColor(nightFog, dayFog, dayFactor);
  const fogHex = lerpHexColor(fogBase, 0xd97746, twilightFactor * 0.55);

  const sunIntensity = 0.14 + dayFactor * 1.62;
  const hemiIntensity = 0.16 + dayFactor * 0.72;
  const nightGlow = Math.max(0, Math.min(1, (0.08 - sunElevation) / 0.26));
  const starOpacity = Math.max(0, Math.min(1, (-sunElevation - 0.04) / 0.3));

  // Clock calculation: progress 0 = 6:00 AM (360 mins)
  const totalMinutes = Math.floor(((progress * 24 + 6) % 24) * 60);
  const hours24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const clockLabel = `${hours12}:${mins.toString().padStart(2, '0')} ${suffix}`;

  let phaseLabel = 'Tanghali';
  if (hours24 >= 5 && hours24 < 9) phaseLabel = 'Umaga';
  else if (hours24 >= 9 && hours24 < 16) phaseLabel = 'Araw';
  else if (hours24 >= 16 && hours24 < 19) phaseLabel = 'Takipsilim';
  else phaseLabel = 'Gabi';

  return {
    progress,
    sunElevation,
    sunAngle,
    isNight,
    dayFactor,
    twilightFactor,
    skyHex,
    fogHex,
    sunIntensity,
    hemiIntensity,
    nightGlow,
    starOpacity,
    clockLabel,
    phaseLabel,
  };
}

export type AdminRole = 'jtinsullen' | 'mai' | null;

export function getAdminRole(username: string): AdminRole {
  const upper = username.trim().toUpperCase();
  if (upper === 'JTINSULLEN') return 'jtinsullen';
  if (upper === 'MAI') return 'mai';
  return null;
}

export function isAdminUsername(username: string): boolean {
  return getAdminRole(username) !== null;
}

export function computeSyncedDayNightProgress(epochMs = Date.now()): number {
  const cycleMs = DAY_NIGHT_CYCLE_SECONDS * 1000;
  // Offset +0.20 so fresh UTC starts near pleasant daylight while still synced globally
  return (((epochMs % cycleMs) / cycleMs) + 0.2) % 1;
}

export function sanitizeUsername(raw: string): string {
  const cleaned = raw.replace(/[^\w\- ]+/g, '').trim();
  return cleaned.slice(0, 18);
}

export function sanitizeRoomCode(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  return cleaned.slice(0, 28) || 'INTHISWORLD-BACAO7-GLOBAL';
}

const SHIRT_PALETTE = [
  0x2563eb, 0x059669, 0xdc2626, 0x9333ea, 0xea580c, 0x0284c7, 0xdb2777, 0x0f766e,
  0xca8a04, 0x4f46e5,
];
const PANTS_PALETTE = [0x1e293b, 0x0f172a, 0x334155, 0x3f2e21, 0x1e3a5f, 0x27272a];
const SKIN_PALETTE = [0xf5cd30, 0xf3c27a, 0xe8b57c, 0xfbd36b, 0xd99b66];
const HAIR_PALETTE = [0x18181b, 0x78350f, 0x334155, 0x92400e, 0xb91c1c, 0x0284c7];
const HAT_STYLES: AvatarAppearance['hatStyle'][] = [
  'cap',
  'beanie',
  'fedora',
  'spiky',
  'none',
];

export function hashStringSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function generateAvatarAppearance(
  username: string,
  variantNonce = 0
): AvatarAppearance {
  const seed = hashStringSeed(`${username.trim().toUpperCase()}#${variantNonce}`);
  return {
    shirtColor: SHIRT_PALETTE[seed % SHIRT_PALETTE.length],
    pantsColor: PANTS_PALETTE[(seed >> 3) % PANTS_PALETTE.length],
    skinColor: SKIN_PALETTE[(seed >> 6) % SKIN_PALETTE.length],
    hairColor: HAIR_PALETTE[(seed >> 9) % HAIR_PALETTE.length],
    hatStyle: HAT_STYLES[(seed >> 12) % HAT_STYLES.length],
    hasGlasses: ((seed >> 15) & 3) === 1,
    hasBackpack: ((seed >> 17) & 1) === 1,
  };
}

export interface FlingVelocity {
  vx: number;
  vy: number;
  vz: number;
  spinX: number;
  spinZ: number;
}

/**
 * Computes comedic zero-gore Roblox fling launch velocity when a car bumps a walking NPC.
 */
export function computePedestrianFlingVelocity(
  carX: number,
  carZ: number,
  carSpeed: number,
  carYaw: number,
  pedX: number,
  pedZ: number
): FlingVelocity {
  const speedMag = Math.max(6, Math.abs(carSpeed));
  const dirSign = carSpeed >= 0 ? 1 : -1;
  const fwdX = -Math.sin(carYaw) * dirSign;
  const fwdZ = -Math.cos(carYaw) * dirSign;

  const outX = pedX - carX;
  const outZ = pedZ - carZ;
  const outLen = Math.hypot(outX, outZ) || 1;

  const mixX = fwdX * 0.72 + (outX / outLen) * 0.55;
  const mixZ = fwdZ * 0.72 + (outZ / outLen) * 0.55;
  const mixLen = Math.hypot(mixX, mixZ) || 1;

  const launchHoriz = Math.min(34, 11 + speedMag * 0.85);
  const launchUp = Math.min(24, 9.5 + speedMag * 0.48);

  return {
    vx: (mixX / mixLen) * launchHoriz,
    vy: launchUp,
    vz: (mixZ / mixLen) * launchHoriz,
    spinX: 7.5 + (speedMag % 4),
    spinZ: (outX >= 0 ? 1 : -1) * (6.0 + (speedMag % 3)),
  };
}

export interface PedestrianRouteConfig {
  id: number;
  waypoints: Vec2[];
  spawnPos: Vec2;
  initialWpIdx: number;
  speed: number;
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hatColor: number;
}

export const CASUAL_PEDESTRIAN_LINES: string[] = [
  'Magandang araw!',
  'Wala nang baha sa Barangay Bacao!',
  'Ganda ng breakwater natin!',
  'Ingat sa paglalakad!',
  'Maayos ang kalsada at bangketa dito!',
  'Salamat sa tapat na Panukalang Proyekto!',
];

export const FRIENDLY_PEDESTRIAN_CHAT_LINES: string[] = [
  'Kumusta, kababayan! Ligtas na ang Barangay Bacao sa baha!',
  'Malaking tulong ang bagong breakwater at pumping stations!',
  'Mag-ingat sa pagtawid sa crosswalk ha!',
  'Subukan mong bumili ng mainit na taho kay Mang Kiko!',
];

export const ANNOYED_PEDESTRIAN_LINES: string[] = [
  'Hey!',
  'Ouch!',
  'Aray ko!',
  "Watch where you're going!",
];

export const ANGRY_PEDESTRIAN_LINES: string[] = [
  'Hey! You made me mad!',
  'Ano ba?! Humanda ka!',
];

export function pickPedestrianCollisionReaction(roll: number): 'attacker' | 'annoyed' {
  return roll < 0.1 ? 'attacker' : 'annoyed';
}

/**
 * Raised Concrete Sidewalk Strips (3.0m wide, top at y=0.22) cleanly bordering
 * both sides of every avenue, intersection, and plaza without overlapping roads, buildings, or river.
 */
export const TOWN_SIDEWALK_RECTS: AABB[] = [
  // North Ave North sidewalk (Z: -83..-80)
  { minX: -107, maxX: -8.5, minZ: -83, maxZ: -80, label: 'North Ave N-West Sidewalk' },
  { minX: 8.5, maxX: 107, minZ: -83, maxZ: -80, label: 'North Ave N-East Sidewalk' },
  // North Ave South sidewalk (Z: -64..-61)
  { minX: -88, maxX: -31, minZ: -64, maxZ: -61, label: 'North Ave S-WBlock Sidewalk' },
  { minX: -17, maxX: -8.5, minZ: -64, maxZ: -61, label: 'North Ave S-WPlaza Sidewalk' },
  { minX: 8.5, maxX: 17, minZ: -64, maxZ: -61, label: 'North Ave S-EPlaza Sidewalk' },
  { minX: 31, maxX: 88, minZ: -64, maxZ: -61, label: 'North Ave S-EBlock Sidewalk' },
  // Center Ave North sidewalk (Z: -11..-8)
  { minX: -88, maxX: -31, minZ: -11, maxZ: -8, label: 'Center Ave N-WBlock Sidewalk' },
  { minX: -17, maxX: -8.5, minZ: -11, maxZ: -8, label: 'Center Ave N-WPlaza Sidewalk' },
  { minX: 8.5, maxX: 17, minZ: -11, maxZ: -8, label: 'Center Ave N-EPlaza Sidewalk' },
  { minX: 31, maxX: 88, minZ: -11, maxZ: -8, label: 'Center Ave N-EBlock Sidewalk' },
  // Center Ave South sidewalk (Z: 8..11)
  { minX: -88, maxX: -31, minZ: 8, maxZ: 11, label: 'Center Ave S-WBlock Sidewalk' },
  { minX: -17, maxX: -8.5, minZ: 8, maxZ: 11, label: 'Center Ave S-WPlaza Sidewalk' },
  { minX: 8.5, maxX: 17, minZ: 8, maxZ: 11, label: 'Center Ave S-EPlaza Sidewalk' },
  { minX: 31, maxX: 88, minZ: 8, maxZ: 11, label: 'Center Ave S-EBlock Sidewalk' },
  // South Ave North sidewalk (Z: 61..64)
  { minX: -88, maxX: -31, minZ: 61, maxZ: 64, label: 'South Ave N-WBlock Sidewalk' },
  { minX: -17, maxX: -8.5, minZ: 61, maxZ: 64, label: 'South Ave N-WPlaza Sidewalk' },
  { minX: 8.5, maxX: 17, minZ: 61, maxZ: 64, label: 'South Ave N-EPlaza Sidewalk' },
  { minX: 31, maxX: 88, minZ: 61, maxZ: 64, label: 'South Ave N-EBlock Sidewalk' },
  // South Ave South sidewalk (Z: 80..83) — passes Starter House
  { minX: -107, maxX: -8.5, minZ: 80, maxZ: 83, label: 'South Ave S-West Sidewalk' },
  { minX: 8.5, maxX: 107, minZ: 80, maxZ: 83, label: 'South Ave S-East Sidewalk' },
  // North-South Outer West Sidewalks (X: -107..-104 and -88..-85)
  { minX: -107, maxX: -104, minZ: -80, maxZ: 80, label: 'West Outer W Sidewalk' },
  { minX: -88, maxX: -85, minZ: -61, maxZ: -11, label: 'West Outer E-North Sidewalk' },
  { minX: -88, maxX: -85, minZ: 11, maxZ: 61, label: 'West Outer E-South Sidewalk' },
  // North-South Inner West Blvd Sidewalks (X: -34..-31 and -17..-14)
  { minX: -34, maxX: -31, minZ: -61, maxZ: -11, label: 'Inner West W-North Sidewalk' },
  { minX: -34, maxX: -31, minZ: 11, maxZ: 61, label: 'Inner West W-South Sidewalk' },
  { minX: -17, maxX: -14, minZ: -61, maxZ: -11, label: 'Inner West E-North Sidewalk' },
  { minX: -17, maxX: -14, minZ: 11, maxZ: 61, label: 'Inner West E-South Sidewalk' },
  // North-South Inner East Blvd Sidewalks (X: 14..17 and 31..34)
  { minX: 14, maxX: 17, minZ: -61, maxZ: -11, label: 'Inner East W-North Sidewalk' },
  { minX: 14, maxX: 17, minZ: 11, maxZ: 61, label: 'Inner East W-South Sidewalk' },
  { minX: 31, maxX: 34, minZ: -61, maxZ: -11, label: 'Inner East E-North Sidewalk' },
  { minX: 31, maxX: 34, minZ: 11, maxZ: 61, label: 'Inner East E-South Sidewalk' },
  // North-South Outer East Sidewalks (X: 85..88 and 104..107)
  { minX: 85, maxX: 88, minZ: -61, maxZ: -11, label: 'East Outer W-North Sidewalk' },
  { minX: 85, maxX: 88, minZ: 11, maxZ: 61, label: 'East Outer W-South Sidewalk' },
  { minX: 104, maxX: 107, minZ: -80, maxZ: 80, label: 'East Outer E Sidewalk' },
];

/**
 * Painted Zebra Crosswalk corridors linking sidewalks cleanly across road intersections.
 */
export const TOWN_CROSSWALK_RECTS: AABB[] = [
  // Crosswalks across North Ave (Z: -80..-64)
  { minX: -107, maxX: -104, minZ: -80, maxZ: -64, label: 'Crosswalk N-WOuter' },
  { minX: -88, maxX: -85, minZ: -80, maxZ: -64, label: 'Crosswalk N-WInner' },
  { minX: -34, maxX: -31, minZ: -80, maxZ: -64, label: 'Crosswalk N-IWW' },
  { minX: -17, maxX: -14, minZ: -80, maxZ: -64, label: 'Crosswalk N-IWE' },
  { minX: 14, maxX: 17, minZ: -80, maxZ: -64, label: 'Crosswalk N-IEW' },
  { minX: 31, maxX: 34, minZ: -80, maxZ: -64, label: 'Crosswalk N-IEE' },
  { minX: 85, maxX: 88, minZ: -80, maxZ: -64, label: 'Crosswalk N-EInner' },
  { minX: 104, maxX: 107, minZ: -80, maxZ: -64, label: 'Crosswalk N-EOuter' },
  // Crosswalks across Center Ave (Z: -8..8)
  { minX: -88, maxX: -85, minZ: -8, maxZ: 8, label: 'Crosswalk C-WInner' },
  { minX: -34, maxX: -31, minZ: -8, maxZ: 8, label: 'Crosswalk C-IWW' },
  { minX: -17, maxX: -14, minZ: -8, maxZ: 8, label: 'Crosswalk C-IWE' },
  { minX: 14, maxX: 17, minZ: -8, maxZ: 8, label: 'Crosswalk C-IEW' },
  { minX: 31, maxX: 34, minZ: -8, maxZ: 8, label: 'Crosswalk C-IEE' },
  { minX: 85, maxX: 88, minZ: -8, maxZ: 8, label: 'Crosswalk C-EInner' },
  // Crosswalks across South Ave (Z: 64..80)
  { minX: -107, maxX: -104, minZ: 64, maxZ: 80, label: 'Crosswalk S-WOuter' },
  { minX: -88, maxX: -85, minZ: 64, maxZ: 80, label: 'Crosswalk S-WInner' },
  { minX: -34, maxX: -31, minZ: 64, maxZ: 80, label: 'Crosswalk S-IWW' },
  { minX: -17, maxX: -14, minZ: 64, maxZ: 80, label: 'Crosswalk S-IWE' },
  { minX: 14, maxX: 17, minZ: 64, maxZ: 80, label: 'Crosswalk S-IEW' },
  { minX: 31, maxX: 34, minZ: 64, maxZ: 80, label: 'Crosswalk S-IEE' },
  { minX: 85, maxX: 88, minZ: 64, maxZ: 80, label: 'Crosswalk S-EInner' },
  { minX: 104, maxX: 107, minZ: 64, maxZ: 80, label: 'Crosswalk S-EOuter' },
  // Crosswalks across West Outer Ave (X: -104..-88)
  { minX: -104, maxX: -88, minZ: -83, maxZ: -80, label: 'Crosswalk WO-NTop' },
  { minX: -104, maxX: -88, minZ: -64, maxZ: -61, label: 'Crosswalk WO-NBot' },
  { minX: -104, maxX: -88, minZ: 61, maxZ: 64, label: 'Crosswalk WO-STop' },
  { minX: -104, maxX: -88, minZ: 80, maxZ: 83, label: 'Crosswalk WO-SBot' },
  // Crosswalks across Inner West Blvd (X: -31..-17)
  { minX: -31, maxX: -17, minZ: -83, maxZ: -80, label: 'Crosswalk IW-NTop' },
  { minX: -31, maxX: -17, minZ: -64, maxZ: -61, label: 'Crosswalk IW-NBot' },
  { minX: -31, maxX: -17, minZ: -11, maxZ: -8, label: 'Crosswalk IW-CTop' },
  { minX: -31, maxX: -17, minZ: 8, maxZ: 11, label: 'Crosswalk IW-CBot' },
  { minX: -31, maxX: -17, minZ: 61, maxZ: 64, label: 'Crosswalk IW-STop' },
  { minX: -31, maxX: -17, minZ: 80, maxZ: 83, label: 'Crosswalk IW-SBot' },
  // Crosswalks across Inner East Blvd (X: 17..31)
  { minX: 17, maxX: 31, minZ: -83, maxZ: -80, label: 'Crosswalk IE-NTop' },
  { minX: 17, maxX: 31, minZ: -64, maxZ: -61, label: 'Crosswalk IE-NBot' },
  { minX: 17, maxX: 31, minZ: -11, maxZ: -8, label: 'Crosswalk IE-CTop' },
  { minX: 17, maxX: 31, minZ: 8, maxZ: 11, label: 'Crosswalk IE-CBot' },
  { minX: 17, maxX: 31, minZ: 61, maxZ: 64, label: 'Crosswalk IE-STop' },
  { minX: 17, maxX: 31, minZ: 80, maxZ: 83, label: 'Crosswalk IE-SBot' },
  // Crosswalks across East Outer Ave (X: 88..104)
  { minX: 88, maxX: 104, minZ: -83, maxZ: -80, label: 'Crosswalk EO-NTop' },
  { minX: 88, maxX: 104, minZ: -64, maxZ: -61, label: 'Crosswalk EO-NBot' },
  { minX: 88, maxX: 104, minZ: 61, maxZ: 64, label: 'Crosswalk EO-STop' },
  { minX: 88, maxX: 104, minZ: 80, maxZ: 83, label: 'Crosswalk EO-SBot' },
];

export function isPointOnSidewalkOrCrosswalk(x: number, z: number, margin = 0.05): boolean {
  for (const r of TOWN_SIDEWALK_RECTS) {
    if (
      x >= r.minX - margin &&
      x <= r.maxX + margin &&
      z >= r.minZ - margin &&
      z <= r.maxZ + margin
    ) {
      return true;
    }
  }
  for (const r of TOWN_CROSSWALK_RECTS) {
    if (
      x >= r.minX - margin &&
      x <= r.maxX + margin &&
      z >= r.minZ - margin &&
      z <= r.maxZ + margin
    ) {
      return true;
    }
  }
  return false;
}

export function getSidewalkGroundY(x: number, z: number): number {
  for (const r of TOWN_SIDEWALK_RECTS) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return 0.22;
    }
  }
  for (const r of TOWN_ROAD_RECTS) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return 0.1;
    }
  }
  return 0;
}

function offsetAxisAlignedLoopRight(pts: Vec2[], rightOffset: number): Vec2[] {
  const n = pts.length;
  if (n < 3) return pts;
  const edgeOffsetPt: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    // Right-hand perpendicular in XZ plane (forward = (dx,dz)/len, up = +Y => right = (-dz, dx)/len)
    const rx = (-dz / len) * rightOffset;
    const rz = (dx / len) * rightOffset;
    edgeOffsetPt.push({ x: a.x + rx, z: a.z + rz });
  }
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const prevIdx = (i - 1 + n) % n;
    const prevA = pts[prevIdx];
    const prevB = pts[i];
    const prevHorizontal = Math.abs(prevB.x - prevA.x) >= Math.abs(prevB.z - prevA.z);
    const currA = pts[i];
    const currB = pts[(i + 1) % n];
    const currHorizontal = Math.abs(currB.x - currA.x) >= Math.abs(currB.z - currA.z);
    if (prevHorizontal && !currHorizontal) {
      out.push({ x: edgeOffsetPt[i].x, z: edgeOffsetPt[prevIdx].z });
    } else if (!prevHorizontal && currHorizontal) {
      out.push({ x: edgeOffsetPt[prevIdx].x, z: edgeOffsetPt[i].z });
    } else {
      out.push({ x: edgeOffsetPt[i].x, z: edgeOffsetPt[i].z });
    }
  }
  return out;
}

/**
 * Generates 30 walking NPC routes strictly constrained to raised concrete sidewalks &
 * intersection crosswalks with right-hand sidewalk lanes and staggered starting positions
 * so pedestrians do not spawn stacked or walk head-on into each other.
 */
export function createTownPedestrianRoutes(count = 30): PedestrianRouteConfig[] {
  const loops: Vec2[][] = [
    // 0: NW Block Sidewalk Perimeter (around Bahay ng Panimula)
    [
      { x: -86.5, z: -62.5 },
      { x: -32.5, z: -62.5 },
      { x: -32.5, z: -9.5 },
      { x: -86.5, z: -9.5 },
    ],
    // 1: NE Block Sidewalk Perimeter (around Bulwagan ng Kahulugan)
    [
      { x: 32.5, z: -62.5 },
      { x: 86.5, z: -62.5 },
      { x: 86.5, z: -9.5 },
      { x: 32.5, z: -9.5 },
    ],
    // 2: SW Block Sidewalk Perimeter (around City Hall)
    [
      { x: -86.5, z: 9.5 },
      { x: -32.5, z: 9.5 },
      { x: -32.5, z: 62.5 },
      { x: -86.5, z: 62.5 },
    ],
    // 3: SE Block Sidewalk Perimeter (around Paaralan at Museo)
    [
      { x: 32.5, z: 9.5 },
      { x: 86.5, z: 9.5 },
      { x: 86.5, z: 62.5 },
      { x: 32.5, z: 62.5 },
    ],
    // 4: West River-Side Plaza Sidewalks + Crosswalks
    [
      { x: -32.5, z: -62.5 },
      { x: -15.5, z: -62.5 },
      { x: -15.5, z: 62.5 },
      { x: -32.5, z: 62.5 },
    ],
    // 5: East River-Side Plaza Sidewalks + Crosswalks
    [
      { x: 15.5, z: -62.5 },
      { x: 32.5, z: -62.5 },
      { x: 32.5, z: 62.5 },
      { x: 15.5, z: 62.5 },
    ],
    // 6: Starter House & South Ave Sidewalk Promenade (right outside Bahay Ko)
    [
      { x: -105.5, z: 81.5 },
      { x: -15.5, z: 81.5 },
      { x: -15.5, z: 62.5 },
      { x: -105.5, z: 62.5 },
    ],
    // 7: East South Ave Sidewalk Promenade
    [
      { x: 15.5, z: 81.5 },
      { x: 105.5, z: 81.5 },
      { x: 105.5, z: 62.5 },
      { x: 15.5, z: 62.5 },
    ],
    // 8: West North Ave Sidewalk Promenade
    [
      { x: -105.5, z: -81.5 },
      { x: -15.5, z: -81.5 },
      { x: -15.5, z: -62.5 },
      { x: -105.5, z: -62.5 },
    ],
    // 9: East North Ave Sidewalk Promenade
    [
      { x: 15.5, z: -81.5 },
      { x: 105.5, z: -81.5 },
      { x: 105.5, z: -62.5 },
      { x: 15.5, z: -62.5 },
    ],
  ];

  const routes: PedestrianRouteConfig[] = [];
  for (let i = 0; i < count; i++) {
    const baseLoop = loops[i % loops.length];
    const pass = Math.floor(i / loops.length);
    const ordered = i % 2 === 1 ? [...baseLoop].reverse() : baseLoop;
    // Right-hand sidewalk lane (+0.58m / +0.28m / +0.72m) keeps opposing travelers separated across the 3m sidewalk
    const rightOffset = pass === 0 ? 0.58 : pass === 1 ? 0.3 : 0.72;
    const laned = offsetAxisAlignedLoopRight(ordered, rightOffset);

    const startCorner = (i + pass) % laned.length;
    const rotated: Vec2[] = [];
    for (let k = 0; k < laned.length; k++) {
      rotated.push({ ...laned[(k + startCorner) % laned.length] });
    }

    // Stagger starting spot along edge 0->1 so shared-loop pedestrians spawn far apart
    const edgeT = 0.16 + ((pass * 0.34 + (i % 5) * 0.12) % 0.68);
    const p0 = rotated[0];
    const p1 = rotated[1];
    const spawnPos: Vec2 = {
      x: p0.x + (p1.x - p0.x) * edgeT,
      z: p0.z + (p1.z - p0.z) * edgeT,
    };

    routes.push({
      id: i,
      waypoints: rotated,
      spawnPos,
      initialWpIdx: 1,
      speed: 3.5 + (i % 4) * 0.32,
      shirtColor: SHIRT_PALETTE[(i * 3 + 1) % SHIRT_PALETTE.length],
      pantsColor: PANTS_PALETTE[(i * 2) % PANTS_PALETTE.length],
      skinColor: SKIN_PALETTE[i % SKIN_PALETTE.length],
      hatColor: HAIR_PALETTE[(i * 5 + 2) % HAIR_PALETTE.length],
    });
  }
  return routes;
}

export interface CrowdPedestrianAgent {
  id: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  walkPhase: number;
  waypoints: Vec2[];
  wpIdx: number;
  walking: boolean;
  ignoringSeparation?: boolean;
}

/**
 * Updates walking pedestrians with forward personal-space yielding, right-hand sidestepping,
 * pairwise non-merging separation, sidewalk clamping, and smooth turning yaw.
 */
export function stepWalkingPedestrians(
  peds: CrowdPedestrianAgent[],
  dt: number,
  obstacles: AABB[] = [],
  minPersonalSpace = 1.32
): void {
  const safeDt = Math.min(Math.max(dt, 0.001), 0.08);
  const n = peds.length;

  for (let i = 0; i < n; i++) {
    const ped = peds[i];
    if (!ped.walking || ped.waypoints.length === 0) continue;

    let target = ped.waypoints[ped.wpIdx % ped.waypoints.length];
    let dx = target.x - ped.x;
    let dz = target.z - ped.z;
    let dist = Math.hypot(dx, dz);
    if (dist < 0.72) {
      ped.wpIdx = (ped.wpIdx + 1) % ped.waypoints.length;
      target = ped.waypoints[ped.wpIdx];
      dx = target.x - ped.x;
      dz = target.z - ped.z;
      dist = Math.hypot(dx, dz);
    }
    if (dist < 1e-4) continue;

    const fwdX = dx / dist;
    const fwdZ = dz / dist;
    const rightX = -fwdZ;
    const rightZ = fwdX;

    let speedScale = 1.0;
    let steerX = 0;
    let steerZ = 0;

    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const other = peds[j];
      if (other.ignoringSeparation) continue;

      const rx = other.x - ped.x;
      const rz = other.z - ped.z;
      const d = Math.hypot(rx, rz);
      if (d > 3.6) continue;

      if (d < 1e-4) {
        const angle = ((ped.id - other.id) * 1.7 + 0.5) % (Math.PI * 2);
        steerX += Math.cos(angle) * 2.5;
        steerZ += Math.sin(angle) * 2.5;
        continue;
      }

      const along = rx * fwdX + rz * fwdZ;
      const across = rx * rightX + rz * rightZ;

      // Ahead obstacle/crowd yielding + smooth lateral sidestep
      if (along > -0.15 && Math.abs(across) < 1.35) {
        const proximity = Math.max(0, 1 - d / 3.4);
        // Yield speed when directly behind or blocked head-on
        if (along > 0.15 && Math.abs(across) < 1.05) {
          const yieldFactor =
            ped.id > other.id
              ? Math.max(0.18, (d - 1.15) / 2.1)
              : Math.max(0.42, (d - 1.0) / 2.2);
          if (yieldFactor < speedScale) {
            speedScale = yieldFactor;
          }
        }
        // Sidestep away from lateral overlap (default passing to the right)
        const sideSign = across >= 0 ? -1 : 1;
        steerX += rightX * sideSign * (1.2 + proximity * 2.4);
        steerZ += rightZ * sideSign * (1.2 + proximity * 2.4);
      }

      // Close-range radial personal-space repulsion
      if (d < minPersonalSpace + 0.35) {
        const push = (minPersonalSpace + 0.35 - d) / (minPersonalSpace + 0.35);
        steerX -= (rx / d) * push * 3.8;
        steerZ -= (rz / d) * push * 3.8;
      }
    }

    const desiredVx = fwdX * ped.speed * speedScale + steerX;
    const desiredVz = fwdZ * ped.speed * speedScale + steerZ;
    const desiredMag = Math.hypot(desiredVx, desiredVz);
    const maxStep = ped.speed * 1.15 * safeDt;
    const stepMag = Math.min(maxStep, desiredMag * safeDt);

    if (desiredMag > 1e-4 && stepMag > 1e-5) {
      const ux = desiredVx / desiredMag;
      const uz = desiredVz / desiredMag;
      let candX = ped.x + ux * stepMag;
      let candZ = ped.z + uz * stepMag;

      // Keep walking pedestrians on sidewalks/crosswalks; if avoidance nudges off-curb, keep forward path
      if (!isPointOnSidewalkOrCrosswalk(candX, candZ, 0.12)) {
        candX = ped.x + fwdX * (ped.speed * speedScale * safeDt);
        candZ = ped.z + fwdZ * (ped.speed * speedScale * safeDt);
      }

      if (obstacles.length > 0) {
        const cleared = resolveObstacleCollision(
          candX,
          candZ,
          0.55,
          obstacles,
          ISLAND_HALF_EXTENT
        );
        candX = cleared.x;
        candZ = cleared.z;
      }

      const moveDx = candX - ped.x;
      const moveDz = candZ - ped.z;
      const moved = Math.hypot(moveDx, moveDz);
      ped.x = candX;
      ped.z = candZ;
      ped.walkPhase += moved * 2.1;

      if (moved > 0.002) {
        const targetYaw = Math.atan2(-moveDx, -moveDz);
        const diff = shortestAngleDiff(targetYaw, ped.yaw);
        ped.yaw += diff * (1 - Math.exp(-10 * safeDt));
      }
    }
  }

  // Pairwise non-overlapping hard relaxation pass (prevents any residual merging)
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const a = peds[i];
      if (a.ignoringSeparation) continue;
      for (let j = i + 1; j < n; j++) {
        const b = peds[j];
        if (b.ignoringSeparation) continue;
        if (!a.walking && !b.walking) continue;

        let dx = b.x - a.x;
        let dz = b.z - a.z;
        let d = Math.hypot(dx, dz);
        if (d >= minPersonalSpace) continue;

        if (d < 1e-4) {
          const ang = ((a.id + 1) * 2.39996) % (Math.PI * 2);
          dx = Math.cos(ang);
          dz = Math.sin(ang);
          d = 1;
        }
        const overlap = minPersonalSpace - d;
        const nx = dx / d;
        const nz = dz / d;

        if (a.walking && b.walking) {
          const ax = a.x - nx * overlap * 0.5;
          const az = a.z - nz * overlap * 0.5;
          const bx = b.x + nx * overlap * 0.5;
          const bz = b.z + nz * overlap * 0.5;
          if (isPointOnSidewalkOrCrosswalk(ax, az, 0.25)) {
            a.x = ax;
            a.z = az;
          }
          if (isPointOnSidewalkOrCrosswalk(bx, bz, 0.25)) {
            b.x = bx;
            b.z = bz;
          }
        } else if (a.walking) {
          const ax = a.x - nx * overlap;
          const az = a.z - nz * overlap;
          if (isPointOnSidewalkOrCrosswalk(ax, az, 0.35)) {
            a.x = ax;
            a.z = az;
          }
        } else if (b.walking) {
          const bx = b.x + nx * overlap;
          const bz = b.z + nz * overlap;
          if (isPointOnSidewalkOrCrosswalk(bx, bz, 0.35)) {
            b.x = bx;
            b.z = bz;
          }
        }
      }
    }
  }
}

/**
 * Widened Asphalt Road Network (2x width lanes & bridges) + Pure Intersection Graph
 * Ensures ALL props clear the asphalt lanes and Tricycle strictly follows road segments.
 */
export const TOWN_ROAD_RECTS: AABB[] = [
  // East-West avenues (width = 16m, X from -104 to +104)
  { minX: -104, maxX: 104, minZ: -80, maxZ: -64, label: 'North Ave (Z=-72)' },
  { minX: -104, maxX: 104, minZ: -8, maxZ: 8, label: 'Center Ave (Z=0)' },
  { minX: -104, maxX: 104, minZ: 64, maxZ: 80, label: 'South Ave (Z=72)' },
  // North-South outer loop avenues (width = 16m, Z from -80 to +80)
  { minX: -104, maxX: -88, minZ: -80, maxZ: 80, label: 'West Outer Ave (X=-96)' },
  { minX: 88, maxX: 104, minZ: -80, maxZ: 80, label: 'East Outer Ave (X=96)' },
  // North-South inner boulevards (width = 14m, Z from -80 to +80)
  { minX: -31, maxX: -17, minZ: -80, maxZ: 80, label: 'West Inner Blvd (X=-24)' },
  { minX: 17, maxX: 31, minZ: -80, maxZ: 80, label: 'East Inner Blvd (X=24)' },
];

export function isRectOverlappingRoad(
  cx: number,
  cz: number,
  hw: number,
  hd: number,
  margin = 0.25
): string | null {
  const minX = cx - hw - margin;
  const maxX = cx + hw + margin;
  const minZ = cz - hd - margin;
  const maxZ = cz + hd + margin;
  for (const r of TOWN_ROAD_RECTS) {
    if (maxX > r.minX && minX < r.maxX && maxZ > r.minZ && minZ < r.maxZ) {
      return r.label ?? 'Road';
    }
  }
  return null;
}

export interface RoadNode {
  id: string;
  x: number;
  z: number;
}

export const TOWN_ROAD_NODES: RoadNode[] = [
  { id: 'nw', x: -96, z: -72 },
  { id: 'niw', x: -24, z: -72 },
  { id: 'nie', x: 24, z: -72 },
  { id: 'ne', x: 96, z: -72 },
  { id: 'mw', x: -96, z: 0 },
  { id: 'miw', x: -24, z: 0 },
  { id: 'mie', x: 24, z: 0 },
  { id: 'me', x: 96, z: 0 },
  { id: 'sw', x: -96, z: 72 },
  { id: 'siw', x: -24, z: 72 },
  { id: 'sie', x: 24, z: 72 },
  { id: 'se', x: 96, z: 72 },
];

// Excludes miw<->mie at (0,0) where the Giant Philippine Flagpole pedestal stands
export const TOWN_ROAD_EDGES: Array<[string, string]> = [
  // East-West Z = -72
  ['nw', 'niw'],
  ['niw', 'nie'],
  ['nie', 'ne'],
  // East-West Z = 0 (outer approaches only, clear of center flagpole pedestal)
  ['mw', 'miw'],
  ['mie', 'me'],
  // East-West Z = 72
  ['sw', 'siw'],
  ['siw', 'sie'],
  ['sie', 'se'],
  // North-South boulevards
  ['nw', 'mw'],
  ['mw', 'sw'],
  ['niw', 'miw'],
  ['miw', 'siw'],
  ['nie', 'mie'],
  ['mie', 'sie'],
  ['ne', 'me'],
  ['me', 'se'],
];

const NODE_MAP = new Map(TOWN_ROAD_NODES.map((n) => [n.id, n]));

export interface RoadStopTarget {
  x: number;
  z: number;
  edgeA: string;
  edgeB: string;
  distanceToPlayer: number;
}

export function findNearestRoadStop(px: number, pz: number): RoadStopTarget {
  let best: RoadStopTarget | null = null;
  for (const [idA, idB] of TOWN_ROAD_EDGES) {
    const a = NODE_MAP.get(idA)!;
    const b = NODE_MAP.get(idB)!;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz || 1;
    const t = Math.max(0, Math.min(1, ((px - a.x) * abx + (pz - a.z) * abz) / lenSq));
    const cx = a.x + abx * t;
    const cz = a.z + abz * t;
    const dist = Math.hypot(px - cx, pz - cz);
    if (!best || dist < best.distanceToPlayer) {
      best = { x: cx, z: cz, edgeA: idA, edgeB: idB, distanceToPlayer: dist };
    }
  }
  return best!;
}

export function findNearestRoadEdgeForPoint(x: number, z: number): [string, string] {
  const stop = findNearestRoadStop(x, z);
  return [stop.edgeA, stop.edgeB];
}

export function isPointOnRoadCenterline(x: number, z: number, tolerance = 0.5): boolean {
  for (const [idA, idB] of TOWN_ROAD_EDGES) {
    const a = NODE_MAP.get(idA)!;
    const b = NODE_MAP.get(idB)!;
    const minX = Math.min(a.x, b.x) - tolerance;
    const maxX = Math.max(a.x, b.x) + tolerance;
    const minZ = Math.min(a.z, b.z) - tolerance;
    const maxZ = Math.max(a.z, b.z) + tolerance;
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return true;
    }
  }
  return false;
}

/**
 * Computes an exact shortest path strictly along asphalt road intersections & edges
 * from `(fromX, fromZ)` on `fromEdge` to `targetStop` on `(edgeA, edgeB)`.
 */
export function computeShortestRoadPath(
  fromX: number,
  fromZ: number,
  targetStop: RoadStopTarget
): Vec2[] {
  const startStop = findNearestRoadStop(fromX, fromZ);
  const sameEdge =
    (startStop.edgeA === targetStop.edgeA && startStop.edgeB === targetStop.edgeB) ||
    (startStop.edgeA === targetStop.edgeB && startStop.edgeB === targetStop.edgeA);

  if (sameEdge) {
    return [{ x: targetStop.x, z: targetStop.z }];
  }

  // Build adjacency list
  const adj = new Map<string, Array<{ id: string; cost: number }>>();
  for (const n of TOWN_ROAD_NODES) adj.set(n.id, []);
  for (const [idA, idB] of TOWN_ROAD_EDGES) {
    const a = NODE_MAP.get(idA)!;
    const b = NODE_MAP.get(idB)!;
    const c = Math.hypot(b.x - a.x, b.z - a.z);
    adj.get(idA)!.push({ id: idB, cost: c });
    adj.get(idB)!.push({ id: idA, cost: c });
  }

  // Dijkstra across start edge endpoints -> end edge endpoints
  const startCandidates = [startStop.edgeA, startStop.edgeB];
  const endCandidates = [targetStop.edgeA, targetStop.edgeB];

  let bestTotalCost = Infinity;
  let bestNodeIds: string[] = [];

  for (const sId of startCandidates) {
    const sNode = NODE_MAP.get(sId)!;
    const startCost = Math.hypot(sNode.x - fromX, sNode.z - fromZ);

    const dist = new Map<string, number>();
    const prev = new Map<string, string | null>();
    const unvisited = new Set(TOWN_ROAD_NODES.map((n) => n.id));
    for (const n of TOWN_ROAD_NODES) {
      dist.set(n.id, n.id === sId ? 0 : Infinity);
      prev.set(n.id, null);
    }

    while (unvisited.size > 0) {
      let u: string | null = null;
      let uDist = Infinity;
      for (const id of unvisited) {
        const d = dist.get(id)!;
        if (d < uDist) {
          uDist = d;
          u = id;
        }
      }
      if (u === null || uDist === Infinity) break;
      unvisited.delete(u);

      for (const nb of adj.get(u)!) {
        if (!unvisited.has(nb.id)) continue;
        const alt = uDist + nb.cost;
        if (alt < dist.get(nb.id)!) {
          dist.set(nb.id, alt);
          prev.set(nb.id, u);
        }
      }
    }

    for (const eId of endCandidates) {
      const eNode = NODE_MAP.get(eId)!;
      const endCost = Math.hypot(targetStop.x - eNode.x, targetStop.z - eNode.z);
      const total = startCost + dist.get(eId)! + endCost;
      if (total < bestTotalCost) {
        bestTotalCost = total;
        const chain: string[] = [];
        let curr: string | null = eId;
        while (curr) {
          chain.unshift(curr);
          curr = prev.get(curr) ?? null;
        }
        bestNodeIds = chain;
      }
    }
  }

  const waypoints: Vec2[] = bestNodeIds.map((id) => {
    const n = NODE_MAP.get(id)!;
    return { x: n.x, z: n.z };
  });
  // Append final stop unless it coincides with last intersection node
  const last = waypoints[waypoints.length - 1];
  if (!last || Math.hypot(last.x - targetStop.x, last.z - targetStop.z) > 0.35) {
    waypoints.push({ x: targetStop.x, z: targetStop.z });
  }
  return waypoints;
}

/**
 * Forward-kinematics verification for hanging Roblox arm `(0, -L, 0)` rotated around `+X`:
 * Since avatar faces `-Z`, `+angle` yields negative world Z (`-sin(angle)` => IN FRONT of chest/face).
 */
export function computeRotatedLimbZ(rx: number): number {
  return -Math.sin(rx);
}

export interface DoroboArmPose {
  x: number;
  y: number;
  z: number;
  elbowX: number;
}

export interface DoroboLegPose {
  x: number;
  z: number;
  kneeX: number;
}

export interface DoroboDancePose {
  hipY: number;
  hipX: number;
  bodyYaw: number;
  torsoPitch: number;
  torsoRoll: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  leftArm: DoroboArmPose;
  rightArm: DoroboArmPose;
  leftLeg: DoroboLegPose;
  rightLeg: DoroboLegPose;
}

interface DoroboKeyframe {
  time: number;
  pose: DoroboDancePose;
}

export const DOROBO_DANCE_DURATION = 10.3;

const DOROBO_KEYFRAMES: DoroboKeyframe[] = [
  {
    // 0.00s: Ready — upright neutral groove stance
    time: 0.0,
    pose: {
      hipY: 0,
      hipX: 0,
      bodyYaw: 0,
      torsoPitch: 0.04,
      torsoRoll: 0,
      headPitch: 0,
      headYaw: 0,
      headRoll: 0,
      leftArm: { x: 0.2, y: 0, z: -0.14, elbowX: 0.25 },
      rightArm: { x: 0.2, y: 0, z: 0.14, elbowX: 0.25 },
      leftLeg: { x: 0.06, z: -0.08, kneeX: -0.12 },
      rightLeg: { x: 0.06, z: 0.08, kneeX: -0.12 },
    },
  },
  {
    // 0.50s: Intro Dip — energetic knee dip & crossed front forearms
    time: 0.5,
    pose: {
      hipY: -0.26,
      hipX: 0,
      bodyYaw: 0.06,
      torsoPitch: 0.12,
      torsoRoll: -0.06,
      headPitch: 0.06,
      headYaw: 0,
      headRoll: 0.08,
      leftArm: { x: 0.88, y: 0.2, z: 0.36, elbowX: 1.25 },
      rightArm: { x: 0.88, y: -0.2, z: -0.36, elbowX: 1.25 },
      leftLeg: { x: 0.55, z: -0.28, kneeX: -0.95 },
      rightLeg: { x: 0.55, z: 0.28, kneeX: -0.95 },
    },
  },
  {
    // 1.15s: Cheek Frame — up onto balls of feet, both hands framing cheeks in front
    time: 1.15,
    pose: {
      hipY: 0.02,
      hipX: 0.05,
      bodyYaw: 0.08,
      torsoPitch: 0.02,
      torsoRoll: 0.08,
      headPitch: 0.04,
      headYaw: -0.06,
      headRoll: -0.18,
      leftArm: { x: 1.56, y: 0.12, z: -0.42, elbowX: 1.38 },
      rightArm: { x: 1.56, y: -0.12, z: 0.42, elbowX: 1.38 },
      leftLeg: { x: 0.14, z: -0.18, kneeX: -0.24 },
      rightLeg: { x: 0.14, z: 0.18, kneeX: -0.24 },
    },
  },
  {
    // 1.80s: Drop-In — deep wide sumo squat
    time: 1.8,
    pose: {
      hipY: -0.45,
      hipX: 0,
      bodyYaw: 0,
      torsoPitch: 0.16,
      torsoRoll: 0,
      headPitch: -0.05,
      headYaw: 0,
      headRoll: 0,
      leftArm: { x: 0.78, y: 0, z: -0.36, elbowX: 0.88 },
      rightArm: { x: 0.78, y: 0, z: 0.36, elbowX: 0.88 },
      leftLeg: { x: 0.92, z: -0.46, kneeX: -1.45 },
      rightLeg: { x: 0.92, z: 0.46, kneeX: -1.45 },
    },
  },
  {
    // 2.35s: Neck Hold — right hand raised high grasping behind neck, left sweeping low in front
    time: 2.35,
    pose: {
      hipY: -0.24,
      hipX: -0.08,
      bodyYaw: -0.12,
      torsoPitch: 0.08,
      torsoRoll: 0.09,
      headPitch: 0.12,
      headYaw: 0.1,
      headRoll: 0.18,
      leftArm: { x: 0.95, y: 0.15, z: 0.44, elbowX: 1.12 },
      rightArm: { x: 2.46, y: 0, z: 0.56, elbowX: 1.36 },
      leftLeg: { x: 0.54, z: -0.34, kneeX: -0.92 },
      rightLeg: { x: 0.54, z: 0.34, kneeX: -0.92 },
    },
  },
  {
    // 2.85s: Full Neck Clasp + Hip Bounce — both hands behind neck, elbows flared wide
    time: 2.85,
    pose: {
      hipY: -0.2,
      hipX: 0.14,
      bodyYaw: 0.06,
      torsoPitch: 0.06,
      torsoRoll: -0.14,
      headPitch: 0.08,
      headYaw: 0,
      headRoll: -0.14,
      leftArm: { x: 2.55, y: 0, z: -0.85, elbowX: 1.42 },
      rightArm: { x: 2.55, y: 0, z: 0.85, elbowX: 1.42 },
      leftLeg: { x: 0.48, z: -0.32, kneeX: -0.84 },
      rightLeg: { x: 0.48, z: 0.32, kneeX: -0.84 },
    },
  },
  {
    // 3.80s: Cross-Body Groove Right — pivot hips right, left arm sweeping diagonally across chest in front
    time: 3.8,
    pose: {
      hipY: -0.22,
      hipX: -0.18,
      bodyYaw: -0.35,
      torsoPitch: 0.08,
      torsoRoll: 0.16,
      headPitch: 0.05,
      headYaw: 0.18,
      headRoll: -0.1,
      leftArm: { x: 1.36, y: 0.25, z: 0.65, elbowX: 1.15 },
      rightArm: { x: 1.75, y: -0.15, z: 0.75, elbowX: 1.25 },
      leftLeg: { x: 0.42, z: -0.3, kneeX: -0.78 },
      rightLeg: { x: 0.56, z: 0.34, kneeX: -0.98 },
    },
  },
  {
    // 4.50s: Cross-Body Groove Left — mirror sway left, right arm sweeping across chest in front
    time: 4.5,
    pose: {
      hipY: -0.22,
      hipX: 0.18,
      bodyYaw: 0.35,
      torsoPitch: 0.08,
      torsoRoll: -0.16,
      headPitch: 0.05,
      headYaw: -0.18,
      headRoll: 0.1,
      leftArm: { x: 1.75, y: 0.15, z: -0.75, elbowX: 1.25 },
      rightArm: { x: 1.36, y: -0.25, z: -0.65, elbowX: 1.15 },
      leftLeg: { x: 0.56, z: -0.34, kneeX: -0.98 },
      rightLeg: { x: 0.42, z: 0.3, kneeX: -0.78 },
    },
  },
  {
    // 5.60s: Double Cheek-Frame + Head Snap
    time: 5.6,
    pose: {
      hipY: -0.12,
      hipX: 0,
      bodyYaw: 0,
      torsoPitch: 0.04,
      torsoRoll: 0.06,
      headPitch: 0.06,
      headYaw: -0.14,
      headRoll: 0.26,
      leftArm: { x: 1.62, y: 0.1, z: -0.34, elbowX: 1.44 },
      rightArm: { x: 1.62, y: -0.1, z: 0.34, elbowX: 1.44 },
      leftLeg: { x: 0.32, z: -0.24, kneeX: -0.58 },
      rightLeg: { x: 0.32, z: 0.24, kneeX: -0.58 },
    },
  },
  {
    // 6.70s: Flared-Elbow Hip Sway — wide flared arms behind head + big waist groove
    time: 6.7,
    pose: {
      hipY: -0.28,
      hipX: 0.22,
      bodyYaw: 0.12,
      torsoPitch: 0.07,
      torsoRoll: -0.18,
      headPitch: 0.04,
      headYaw: 0.06,
      headRoll: 0.15,
      leftArm: { x: 2.58, y: 0, z: -1.04, elbowX: 1.45 },
      rightArm: { x: 2.58, y: 0, z: 1.04, elbowX: 1.45 },
      leftLeg: { x: 0.62, z: -0.38, kneeX: -1.08 },
      rightLeg: { x: 0.62, z: 0.38, kneeX: -1.08 },
    },
  },
  {
    // 7.70s: Arm Transition / Snap Prep
    time: 7.7,
    pose: {
      hipY: -0.1,
      hipX: -0.06,
      bodyYaw: -0.22,
      torsoPitch: 0.05,
      torsoRoll: 0.08,
      headPitch: 0,
      headYaw: 0.16,
      headRoll: -0.08,
      leftArm: { x: 0.56, y: 0, z: -0.66, elbowX: 0.45 },
      rightArm: { x: 1.46, y: -0.18, z: -0.24, elbowX: 0.96 },
      leftLeg: { x: 0.28, z: -0.24, kneeX: -0.52 },
      rightLeg: { x: 0.36, z: 0.28, kneeX: -0.66 },
    },
  },
  {
    // 8.90s: HERO POSE Start — Diagonal 40° Right Lunge & Forehead Salute
    time: 8.9,
    pose: {
      hipY: -0.34,
      hipX: 0.08,
      bodyYaw: -0.7, // 40° right turn
      torsoPitch: 0.12,
      torsoRoll: -0.1,
      headPitch: -0.06,
      headYaw: 0.52,
      headRoll: 0.06,
      leftArm: { x: 0.36, y: 0, z: -0.74, elbowX: 0.46 },
      rightArm: { x: 2.06, y: -0.1, z: 0.42, elbowX: 1.38 },
      leftLeg: { x: -0.36, z: -0.28, kneeX: -0.2 },
      rightLeg: { x: 0.78, z: 0.36, kneeX: -1.16 },
    },
  },
  {
    // 9.70s: HERO POSE Hold
    time: 9.7,
    pose: {
      hipY: -0.34,
      hipX: 0.08,
      bodyYaw: -0.7,
      torsoPitch: 0.12,
      torsoRoll: -0.1,
      headPitch: -0.06,
      headYaw: 0.52,
      headRoll: 0.06,
      leftArm: { x: 0.36, y: 0, z: -0.74, elbowX: 0.46 },
      rightArm: { x: 2.06, y: -0.1, z: 0.42, elbowX: 1.38 },
      leftLeg: { x: -0.36, z: -0.28, kneeX: -0.2 },
      rightLeg: { x: 0.78, z: 0.36, kneeX: -1.16 },
    },
  },
  {
    // 10.30s: Smooth Reset matching 0.00s Ready Stance
    time: 10.3,
    pose: {
      hipY: 0,
      hipX: 0,
      bodyYaw: 0,
      torsoPitch: 0.04,
      torsoRoll: 0,
      headPitch: 0,
      headYaw: 0,
      headRoll: 0,
      leftArm: { x: 0.2, y: 0, z: -0.14, elbowX: 0.25 },
      rightArm: { x: 0.2, y: 0, z: 0.14, elbowX: 0.25 },
      leftLeg: { x: 0.06, z: -0.08, kneeX: -0.12 },
      rightLeg: { x: 0.06, z: 0.08, kneeX: -0.12 },
    },
  },
];

function smoothStep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function lerpNum(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

export function evaluateDoroboDancePose(tSec: number): DoroboDancePose {
  const t = ((tSec % DOROBO_DANCE_DURATION) + DOROBO_DANCE_DURATION) % DOROBO_DANCE_DURATION;
  let k0 = DOROBO_KEYFRAMES[0];
  let k1 = DOROBO_KEYFRAMES[DOROBO_KEYFRAMES.length - 1];

  for (let i = 0; i < DOROBO_KEYFRAMES.length - 1; i++) {
    if (t >= DOROBO_KEYFRAMES[i].time && t <= DOROBO_KEYFRAMES[i + 1].time) {
      k0 = DOROBO_KEYFRAMES[i];
      k1 = DOROBO_KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(1e-5, k1.time - k0.time);
  const u = smoothStep((t - k0.time) / span);
  const a = k0.pose;
  const b = k1.pose;

  return {
    hipY: lerpNum(a.hipY, b.hipY, u),
    hipX: lerpNum(a.hipX, b.hipX, u),
    bodyYaw: lerpNum(a.bodyYaw, b.bodyYaw, u),
    torsoPitch: lerpNum(a.torsoPitch, b.torsoPitch, u),
    torsoRoll: lerpNum(a.torsoRoll, b.torsoRoll, u),
    headPitch: lerpNum(a.headPitch, b.headPitch, u),
    headYaw: lerpNum(a.headYaw, b.headYaw, u),
    headRoll: lerpNum(a.headRoll, b.headRoll, u),
    leftArm: {
      x: lerpNum(a.leftArm.x, b.leftArm.x, u),
      y: lerpNum(a.leftArm.y, b.leftArm.y, u),
      z: lerpNum(a.leftArm.z, b.leftArm.z, u),
      elbowX: lerpNum(a.leftArm.elbowX, b.leftArm.elbowX, u),
    },
    rightArm: {
      x: lerpNum(a.rightArm.x, b.rightArm.x, u),
      y: lerpNum(a.rightArm.y, b.rightArm.y, u),
      z: lerpNum(a.rightArm.z, b.rightArm.z, u),
      elbowX: lerpNum(a.rightArm.elbowX, b.rightArm.elbowX, u),
    },
    leftLeg: {
      x: lerpNum(a.leftLeg.x, b.leftLeg.x, u),
      z: lerpNum(a.leftLeg.z, b.leftLeg.z, u),
      kneeX: lerpNum(a.leftLeg.kneeX, b.leftLeg.kneeX, u),
    },
    rightLeg: {
      x: lerpNum(a.rightLeg.x, b.rightLeg.x, u),
      z: lerpNum(a.rightLeg.z, b.rightLeg.z, u),
      kneeX: lerpNum(a.rightLeg.kneeX, b.rightLeg.kneeX, u),
    },
  };
}

export type ParsedAdminCommand =
  | { type: 'fly'; enabled: boolean }
  | { type: 'speed'; multiplier: number }
  | { type: 'carspeed'; multiplier: number }
  | { type: 'jump'; multiplier: number }
  | { type: 'size'; scale: number }
  | { type: 'noclip'; enabled: boolean }
  | { type: 'announce'; message: string }
  | { type: 'tp'; target: string }
  | { type: 'erupt' }
  | { type: 'attacker' }
  | { type: 'unknown'; raw: string };

export function parseAdminChatCommand(raw: string): ParsedAdminCommand | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith(';')) return null;
  const body = trimmed.slice(1).trim();
  if (!body) return null;
  const parts = body.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ').trim();

  if (cmd === 'fly') return { type: 'fly', enabled: true };
  if (cmd === 'unfly' || cmd === 'land') return { type: 'fly', enabled: false };
  if (cmd === 'noclip') return { type: 'noclip', enabled: true };
  if (cmd === 'clip' || cmd === 'unnoclip') return { type: 'noclip', enabled: false };
  if (cmd === 'giant') return { type: 'size', scale: 3 };
  if (cmd === 'mini') return { type: 'size', scale: 0.5 };
  if (cmd === 'normal' || cmd === 'reset') return { type: 'size', scale: 1 };
  if (cmd === 'erupt' || cmd === 'volcano') return { type: 'erupt' };
  if (cmd === 'attacker' || cmd === 'spawnattacker') return { type: 'attacker' };

  if (cmd === 'speed' || cmd === 'walk' || cmd === 'walkspeed') {
    const num = parseFloat(arg);
    const multiplier = Number.isFinite(num) ? Math.max(0.1, Math.min(8, num)) : 2.5;
    return { type: 'speed', multiplier };
  }
  if (cmd === 'carspeed' || cmd === 'car') {
    const num = parseFloat(arg);
    const multiplier = Number.isFinite(num) ? Math.max(0.1, Math.min(6, num)) : 1;
    return { type: 'carspeed', multiplier };
  }
  if (cmd === 'jump') {
    const num = parseFloat(arg);
    const multiplier = Number.isFinite(num) ? Math.max(1, Math.min(4, num)) : 2;
    return { type: 'jump', multiplier };
  }
  if (cmd === 'size' || cmd === 'scale') {
    const num = parseFloat(arg);
    const scale = Number.isFinite(num) ? Math.max(0.4, Math.min(4, num)) : 1;
    return { type: 'size', scale };
  }
  if (cmd === 'announce' || cmd === 'm' || cmd === 'say') {
    return arg ? { type: 'announce', message: arg } : { type: 'unknown', raw: trimmed };
  }
  if (cmd === 'tp' || cmd === 'teleport') {
    return arg ? { type: 'tp', target: arg } : { type: 'unknown', raw: trimmed };
  }

  return { type: 'unknown', raw: trimmed };
}

export interface WormDancePose {
  bodyPitchX: number;
  hipY: number;
  hipZ: number;
  torsoPitchX: number;
  headPitchX: number;
  leftArmX: number;
  rightArmX: number;
  elbowX: number;
  legPitchX: number;
  kneePitchX: number;
  bounceIntensity: number;
}

export const WORM_DANCE_PERIOD_SEC = 0.78;

/**
 * Pure 60fps kinematic evaluator for "The Worm" prone floor breakdance:
 * - bodyRoot.rotation.x ≈ -PI/2 rotates torso forward (-Z) & chest down toward floor (-Y)
 * - hipY stays >= 0.28 so the chest/legs stay flush with the surface without clipping underground
 * - Traveling head-to-toe sine wave drives chest arch -> hip pop -> leg/calf whip
 */
export function evaluateWormDancePose(tSec: number): WormDancePose {
  const speed = (Math.PI * 2) / WORM_DANCE_PERIOD_SEC;
  const phase = tSec * speed;

  // Phase offsets travel from head/chest down to knees/calves
  const chestWave = Math.sin(phase);
  const hipWave = Math.sin(phase - 0.95);
  const legWave = Math.sin(phase - 1.85);
  const calfWave = Math.sin(phase - 2.65);

  // Subtle floor push-up lift on chest trough so chest pushes cleanly against floor surface
  const chestLift = Math.max(0, chestWave);
  const hipPop = Math.max(0, hipWave);

  return {
    bodyPitchX: -Math.PI * 0.48 + chestWave * 0.14,
    hipY: 0.34 + hipPop * 0.26 + chestLift * 0.1,
    hipZ: Math.sin(phase) * 0.08,
    torsoPitchX: 0.12 + chestWave * 0.26 - hipWave * 0.12,
    headPitchX: 1.05 + chestWave * 0.22,
    leftArmX: 2.32 + chestWave * 0.28,
    rightArmX: 2.32 + chestWave * 0.28,
    elbowX: -0.72 - chestLift * 0.34,
    legPitchX: -0.22 + legWave * 0.36,
    kneePitchX: -0.62 + calfWave * 0.54,
    // Peak floor-contact energy when chest or knees touch down (triggers subtle dust/sparkle puffs)
    bounceIntensity: Math.max(0, -chestWave * 0.5 + 0.5) * Math.max(0, hipWave),
  };
}

export interface HouseCutsceneFrame {
  doorAngleRad: number;
  camPos: { x: number; y: number; z: number };
  camTarget: { x: number; y: number; z: number };
  avatarZOffset: number;
  walking: boolean;
  done: boolean;
}

export const HOUSE_CUTSCENE_DURATION_SEC = 3.85;

/**
 * Pure multi-shot camera choreography for entering Buildings 1-4:
 * Shot 1 (0.0s - 1.15s): Outside facade while hinged double doors swing wide open.
 * Shot 2 (1.15s - 2.75s): Glide smoothly through doorway & sweep across interior furniture & scholar.
 * Shot 3 (2.75s - 3.85s): Settle cleanly behind the avatar ready for exploration.
 */
export function computeHouseCutsceneFrame(
  tSec: number,
  centerX: number,
  centerZ: number,
  width: number,
  depth: number,
  doorSide: 'north' | 'south'
): HouseCutsceneFrame {
  const t = Math.max(0, Math.min(HOUSE_CUTSCENE_DURATION_SEC, tSec));
  const frontDir = doorSide === 'south' ? 1 : -1; // +1 means doorway at +Z edge; -1 means -Z edge
  const inwardDir = -frontDir;
  const doorZ = centerZ + frontDir * (depth / 2);

  // Hinged double doors swing smoothly from 0 -> 1.85 rad (~106 deg) over the first 0.9s
  const doorProgress = smoothStep(t / 0.9);
  const doorAngleRad = doorProgress * 1.85;

  // Avatar steps through doorway into middle-front of room
  const walkU = smoothStep((t - 0.55) / 2.2);
  const avatarZOffset = frontDir * (depth / 2 - 0.6) + inwardDir * (walkU * 5.2);
  const walking = t >= 0.55 && t <= 2.75;

  if (t < 1.15) {
    const u = smoothStep(t / 1.15);
    return {
      doorAngleRad,
      camPos: {
        x: centerX + lerpNum(-4.2, 0.8, u),
        y: lerpNum(3.8, 3.1, u),
        z: doorZ + frontDir * lerpNum(9.5, 2.2, u),
      },
      camTarget: {
        x: centerX,
        y: lerpNum(2.7, 2.4, u),
        z: doorZ + inwardDir * lerpNum(0.5, 6.0, u),
      },
      avatarZOffset,
      walking,
      done: false,
    };
  }

  if (t < 2.75) {
    const u = smoothStep((t - 1.15) / 1.6);
    return {
      doorAngleRad,
      camPos: {
        x: centerX + lerpNum(0.8, width * 0.3, u),
        y: lerpNum(3.1, 4.1, u),
        z: lerpNum(doorZ + frontDir * 2.2, centerZ + inwardDir * 1.2, u),
      },
      camTarget: {
        x: centerX + lerpNum(0, -width * 0.08, u),
        y: lerpNum(2.4, 2.2, u),
        z: lerpNum(doorZ + inwardDir * 6.0, centerZ + inwardDir * (depth * 0.25), u),
      },
      avatarZOffset,
      walking,
      done: false,
    };
  }

  const u = smoothStep((t - 2.75) / (HOUSE_CUTSCENE_DURATION_SEC - 2.75));
  const finalAvatarZ = centerZ + frontDir * (depth / 2 - 5.8);
  return {
    doorAngleRad,
    camPos: {
      x: centerX + lerpNum(width * 0.3, 0, u),
      y: lerpNum(4.1, 3.6, u),
      z: lerpNum(centerZ + inwardDir * 1.2, finalAvatarZ + frontDir * 5.6, u),
    },
    camTarget: {
      x: centerX,
      y: 2.0,
      z: finalAvatarZ,
    },
    avatarZOffset,
    walking,
    done: tSec >= HOUSE_CUTSCENE_DURATION_SEC,
  };
}

export const SHIFT_LOCK_SHOULDER_OFFSET = 1.65;

/**
 * Wraps angle delta (target - current) cleanly into [-PI, PI].
 */
export function shortestAngleDiff(targetRad: number, currentRad: number): number {
  let diff = targetRad - currentRad;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Computes authentic Roblox Shift-Lock right-shoulder camera offset so the avatar
 * sits cleanly to the left of center crosshair with unobstructed forward aim.
 */
export function computeShiftLockCameraOffset(
  camYaw: number,
  effectiveCamDistance: number,
  shiftLock: boolean,
  isDrivingCar: boolean,
  isRidingTricycle: boolean,
  isScoped: boolean,
  avatarScale = 1
): { rightX: number; rightZ: number; offsetDist: number } {
  const rightX = Math.cos(camYaw);
  const rightZ = -Math.sin(camYaw);
  if (!shiftLock || isDrivingCar || isRidingTricycle || isScoped) {
    return { rightX, rightZ, offsetDist: 0 };
  }
  const distScale = Math.max(0.55, Math.min(1.0, effectiveCamDistance / 8.5));
  const scaleMul = Math.max(0.85, Math.min(1.6, avatarScale));
  return {
    rightX,
    rightZ,
    offsetDist: SHIFT_LOCK_SHOULDER_OFFSET * distScale * scaleMul,
  };
}

/**
 * Applies spike-clamped mouse look deltas to camera yaw/pitch for smooth,
 * predictable Pointer Lock and cursor-fallback aiming.
 */
export function applyMouseLookDelta(
  camYaw: number,
  camPitch: number,
  rawDx: number,
  rawDy: number,
  sensitivity: number,
  isScoped: boolean
): { camYaw: number; camPitch: number } {
  const maxStep = 110;
  const clampedDx = Math.max(-maxStep, Math.min(maxStep, rawDx));
  const clampedDy = Math.max(-maxStep, Math.min(maxStep, rawDy));
  const sens = Math.max(0.25, Math.min(3.0, sensitivity));
  const rotSpeed = (isScoped ? 0.0056 : 0.0044) * sens;
  return {
    camYaw: camYaw - clampedDx * rotSpeed,
    camPitch: clampCameraPitch(camPitch + clampedDy * rotSpeed, isScoped),
  };
}

export const HUSS_STAGE1_END_SEC = 1.8;
export const HUSS_STAGE2_END_SEC = 3.8;
export const HUSS_STAGE3_END_SEC = 6.8;
export const HUSS_FLASH_DURATION_SEC = 3.0;
export const HUSS_FLASH_SPEED_MULTIPLIER = 10.0;

export interface HussEmotePose {
  stage: 1 | 2 | 3;
  hipY: number;
  bodyYaw: number;
  torsoPitch: number;
  torsoRoll: number;
  headPitch: number;
  headYaw: number;
  leftArm: { x: number; y: number; z: number; elbowX: number };
  rightArm: { x: number; y: number; z: number; elbowX: number };
  leftLeg: { x: number; z: number; kneeX: number };
  rightLeg: { x: number; z: number; kneeX: number };
  ballVisible: boolean;
  ballLocalX: number;
  ballLocalY: number;
  ballBouncePhase: number;
  flashActive: boolean;
  bubbleText: string;
}

export function evaluateHussEmotePose(tSec: number): HussEmotePose {
  const t = Math.max(0, tSec);

  if (t < HUSS_STAGE1_END_SEC) {
    const bob = Math.sin(t * 4.5);
    return {
      stage: 1,
      hipY: Math.abs(bob) * 0.04,
      bodyYaw: Math.sin(t * 2.2) * 0.08,
      torsoPitch: -0.07,
      torsoRoll: Math.sin(t * 2.6) * 0.04,
      headPitch: -0.06 + Math.sin(t * 6.5) * 0.04,
      headYaw: Math.sin(t * 2.8) * 0.14,
      leftArm: { x: 0.14, y: 0.25, z: -0.58, elbowX: 1.15 },
      rightArm: { x: 0.14, y: -0.25, z: 0.58, elbowX: 1.15 },
      leftLeg: { x: 0, z: -0.06, kneeX: 0 },
      rightLeg: { x: 0, z: 0.06, kneeX: 0 },
      ballVisible: false,
      ballLocalX: 0,
      ballLocalY: 0.8,
      ballBouncePhase: 0,
      flashActive: false,
      bubbleText: 'In this town, everybody goes partying... except me!',
    };
  }

  if (t < HUSS_STAGE2_END_SEC) {
    const dt = t - HUSS_STAGE1_END_SEC;
    const dribbleFreq = 3.0; // 3 crossovers per sec (6 bounces over 2s)
    const phase = dt * Math.PI * dribbleFreq;
    const sideWave = Math.cos(phase); // -1 left -> +1 right
    const bounceWave = Math.abs(Math.sin(phase)); // 0 floor contact -> 1 apex in hand
    const rightActive = Math.max(0, sideWave);
    const leftActive = Math.max(0, -sideWave);

    return {
      stage: 2,
      hipY: -0.18 + (1 - bounceWave) * 0.06,
      bodyYaw: sideWave * 0.18,
      torsoPitch: 0.24,
      torsoRoll: sideWave * 0.12,
      headPitch: 0.12,
      headYaw: -sideWave * 0.16,
      leftArm: {
        x: 0.85 + leftActive * (0.45 - bounceWave * 0.25),
        y: 0.12,
        z: -0.22 - leftActive * 0.14,
        elbowX: 0.45 + leftActive * 0.45,
      },
      rightArm: {
        x: 0.85 + rightActive * (0.45 - bounceWave * 0.25),
        y: -0.12,
        z: 0.22 + rightActive * 0.14,
        elbowX: 0.45 + rightActive * 0.45,
      },
      leftLeg: { x: 0.25, z: -0.16, kneeX: -0.45 },
      rightLeg: { x: 0.25, z: 0.16, kneeX: -0.45 },
      ballVisible: true,
      ballLocalX: sideWave * 0.72,
      ballLocalY: 0.25 + bounceWave * 0.86,
      ballBouncePhase: bounceWave,
      flashActive: false,
      bubbleText: 'HUSS!',
    };
  }

  const s3 = t - HUSS_STAGE2_END_SEC;
  const stride = Math.sin(s3 * 22);
  return {
    stage: 3,
    hipY: 0.08 + Math.abs(Math.sin(s3 * 22)) * 0.14,
    bodyYaw: 0,
    torsoPitch: 0.42,
    torsoRoll: stride * 0.08,
    headPitch: -0.18,
    headYaw: 0,
    leftArm: { x: -0.82 - stride * 0.35, y: 0, z: -0.38, elbowX: 0.35 },
    rightArm: { x: -0.82 + stride * 0.35, y: 0, z: 0.38, elbowX: 0.35 },
    leftLeg: { x: stride * 0.92, z: -0.1, kneeX: Math.min(0, -stride * 0.45) - 0.18 },
    rightLeg: { x: -stride * 0.92, z: 0.1, kneeX: Math.min(0, stride * 0.45) - 0.18 },
    ballVisible: false,
    ballLocalX: 0,
    ballLocalY: 0.8,
    ballBouncePhase: 1,
    flashActive: true,
    bubbleText: s3 < 0.75 ? 'BOOM! 💥🔥' : '⚡ 10x FLASH RUN!',
  };
}

export const INDEUM_PERIOD_SEC = 1.306;

export interface InDeUmPose {
  beat: 1 | 2;
  beatCycleIndex: number;
  hipY: number;
  torsoPitch: number;
  torsoRoll: number;
  headPitch: number;
  headRoll: number;
  leftArm: { x: number; y: number; z: number; elbowX: number };
  rightArm: { x: number; y: number; z: number; elbowX: number };
  leftLeg: { x: number; z: number; kneeX: number };
  rightLeg: { x: number; z: number; kneeX: number };
  bubbleText: 'Iinnnn...' | 'Dey-Um!';
}

export function evaluateInDeUmPose(tSec: number): InDeUmPose {
  const t = Math.max(0, tSec);
  const beatCycleIndex = Math.floor(t / INDEUM_PERIOD_SEC);
  const phase = (t % INDEUM_PERIOD_SEC) / INDEUM_PERIOD_SEC;

  // Beat 1 pose: Right Arm UP diagonal right, Left Arm DOWN diagonal left, slight upward lean
  const b1 = {
    hipY: 0.06,
    torsoPitch: -0.1,
    torsoRoll: -0.06,
    headPitch: -0.1,
    headRoll: 0.06,
    leftArm: { x: 0.16, y: 0.0, z: -0.66, elbowX: 0.1 },
    rightArm: { x: 0.24, y: 0.0, z: 2.32, elbowX: 0.15 },
    leftLeg: { x: 0, z: -0.08, kneeX: 0 },
    rightLeg: { x: 0, z: 0.08, kneeX: 0 },
  };

  // Beat 2 pose: Left Arm bends UP across upper chest, Right Arm drops DOWN across lower chest/stomach
  const b2 = {
    hipY: -0.14,
    torsoPitch: 0.09,
    torsoRoll: 0.04,
    headPitch: 0.06,
    headRoll: -0.05,
    leftArm: { x: 1.18, y: 0.36, z: 0.68, elbowX: 1.05 },
    rightArm: { x: 0.68, y: -0.24, z: -0.64, elbowX: 0.72 },
    leftLeg: { x: 0.24, z: -0.1, kneeX: -0.44 },
    rightLeg: { x: 0.24, z: 0.1, kneeX: -0.44 },
  };

  const isBeat1 = phase < 0.5;
  const u = isBeat1
    ? smoothStep(phase / 0.26)
    : smoothStep((phase - 0.5) / 0.16);
  const from = isBeat1 ? b2 : b1;
  const to = isBeat1 ? b1 : b2;

  return {
    beat: isBeat1 ? 1 : 2,
    beatCycleIndex,
    hipY: lerpNum(from.hipY, to.hipY, u),
    torsoPitch: lerpNum(from.torsoPitch, to.torsoPitch, u),
    torsoRoll: lerpNum(from.torsoRoll, to.torsoRoll, u),
    headPitch: lerpNum(from.headPitch, to.headPitch, u),
    headRoll: lerpNum(from.headRoll, to.headRoll, u),
    leftArm: {
      x: lerpNum(from.leftArm.x, to.leftArm.x, u),
      y: lerpNum(from.leftArm.y, to.leftArm.y, u),
      z: lerpNum(from.leftArm.z, to.leftArm.z, u),
      elbowX: lerpNum(from.leftArm.elbowX, to.leftArm.elbowX, u),
    },
    rightArm: {
      x: lerpNum(from.rightArm.x, to.rightArm.x, u),
      y: lerpNum(from.rightArm.y, to.rightArm.y, u),
      z: lerpNum(from.rightArm.z, to.rightArm.z, u),
      elbowX: lerpNum(from.rightArm.elbowX, to.rightArm.elbowX, u),
    },
    leftLeg: {
      x: lerpNum(from.leftLeg.x, to.leftLeg.x, u),
      z: lerpNum(from.leftLeg.z, to.leftLeg.z, u),
      kneeX: lerpNum(from.leftLeg.kneeX, to.leftLeg.kneeX, u),
    },
    rightLeg: {
      x: lerpNum(from.rightLeg.x, to.rightLeg.x, u),
      z: lerpNum(from.rightLeg.z, to.rightLeg.z, u),
      kneeX: lerpNum(from.rightLeg.kneeX, to.rightLeg.kneeX, u),
    },
    bubbleText: isBeat1 ? 'Iinnnn...' : 'Dey-Um!',
  };
}
