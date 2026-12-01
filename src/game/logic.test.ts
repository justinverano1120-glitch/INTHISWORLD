import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATTACKER_SPAWN_INTERVAL_SEC,
  BARANGAY_BACAO_PROPOSAL,
  BUILDINGS,
  EMOTE_LIST,
  GLOBAL_WORLD_ROOM_ID,
  HORSE_STABLE_CONFIG,
  MAGTATAHO_CONFIG,
  NAMED_NPCS,
  PARKED_CAR_CONFIG,
  POWERPOINT_DECKS,
  STARTER_HOUSE,
  STORY_INTRO_DATA,
  TNT_BOMB_CONFIG,
  VOLCANO_CONFIG,
  buildNpcPowerPointDeck,
} from '../data/aralin7Data';
import {
  DAY_NIGHT_CYCLE_SECONDS,
  DOROBO_DANCE_DURATION,
  ISLAND_HALF_EXTENT,
  autoPaginateSlides,
  clampCameraPitch,
  clampFov,
  clampToIslandBounds,
  computeCameraRelativeMovement,
  computeDayNightState,
  computePedestrianFlingVelocity,
  computeProjectBudgetTotal,
  computeRotatedLimbZ,
  computeShortestRoadPath,
  computeSyncedDayNightProgress,
  createTownPedestrianRoutes,
  createWalkInBuildingWalls,
  dampValue,
  evaluateDoroboDancePose,
  findNearestInteractable,
  findNearestRoadStop,
  formatPeso,
  generateAvatarAppearance,
  getAdminRole,
  getElevatedSignY,
  getSidewalkGroundY,
  isAdminUsername,
  isPointInsideBuilding,
  isPointOnRoadCenterline,
  isPointOnSidewalkOrCrosswalk,
  isRectOverlappingRoad,
  parseAdminChatCommand,
  pickPedestrianCollisionReaction,
  resolveObstacleCollision,
  sanitizeRoomCode,
  sanitizeUsername,
  stepCarPhysics,
} from './logic';

test('Expanded 260x260 Barangay Bacao defines Starter House, 4 bigger buildings, 7 decks, and 4 named scholars', () => {
  assert.equal(STARTER_HOUSE.id, 0);
  assert.equal(STARTER_HOUSE.center.x, -86);
  assert.equal(STARTER_HOUSE.center.z, 94);
  assert.equal(BUILDINGS.length, 4);
  assert.equal(Object.keys(POWERPOINT_DECKS).length, 7);
  assert.equal(NAMED_NPCS.length, 4);
  assert.equal(ISLAND_HALF_EXTENT, 124);
  assert.equal(VOLCANO_CONFIG.eruptionIntervalSec, 8);
  assert.equal(ATTACKER_SPAWN_INTERVAL_SEC, 1200);
  assert.equal(GLOBAL_WORLD_ROOM_ID, 'INTHISWORLD-BACAO7-GLOBAL');
  assert.equal(STORY_INTRO_DATA.title, 'In this world, the Philippines had proper flood control.');
  assert.ok(EMOTE_LIST.some((e) => e.id === 'dorobo'));
  assert.ok(EMOTE_LIST.some((e) => e.id === 'para'));
});

test('Barangay Bacao proposal budget sums cleanly to PHP 3,220,000.00', () => {
  const total = computeProjectBudgetTotal(BARANGAY_BACAO_PROPOSAL.budgetItems);
  assert.equal(total, 3220000);
  assert.equal(formatPeso(total), 'PHP 3,220,000.00');
});

test('Building title signboards elevate cleanly +4.0 units above roof peak', () => {
  const wallH = 6.6;
  const roofPeakH = 3.2;
  const signY = getElevatedSignY(wallH, roofPeakH);
  assert.equal(signY, wallH + roofPeakH + 4.0);
  assert.ok(signY - (wallH + roofPeakH) >= 4.0);
});

test('10-minute (600s) Day/Night cycle computes Noon, Sunset, Midnight, Sunrise, and global clock sync accurately', () => {
  assert.equal(DAY_NIGHT_CYCLE_SECONDS, 600);

  const sunrise = computeDayNightState(0.0);
  assert.equal(sunrise.clockLabel, '6:00 AM');
  assert.equal(sunrise.isNight, false);

  const noon = computeDayNightState(0.25);
  assert.equal(noon.clockLabel, '12:00 PM');
  assert.equal(noon.isNight, false);
  assert.ok(noon.sunIntensity > 1.5);
  assert.equal(noon.starOpacity, 0);

  const sunset = computeDayNightState(0.5);
  assert.equal(sunset.clockLabel, '6:00 PM');
  assert.equal(sunset.isNight, true);
  assert.ok(sunset.twilightFactor > 0.8);

  const midnight = computeDayNightState(0.75);
  assert.equal(midnight.clockLabel, '12:00 AM');
  assert.equal(midnight.isNight, true);
  assert.ok(midnight.nightGlow > 0.9);
  assert.ok(midnight.starOpacity > 0.9);

  const p0 = computeSyncedDayNightProgress(1700000000000);
  const pLater = computeSyncedDayNightProgress(1700000000000 + 300000);
  assert.ok(Math.abs(((pLater - p0 + 1) % 1) - 0.5) < 1e-6);
});

test('Dual secret admin detection (JTINSULLEN & MAI) is case-insensitive and trims whitespace', () => {
  assert.equal(isAdminUsername('JTINSULLEN'), true);
  assert.equal(isAdminUsername('jtinsullen'), true);
  assert.equal(isAdminUsername(' JtInSuLlEn '), true);
  assert.equal(getAdminRole('JTINSULLEN'), 'jtinsullen');
  assert.equal(isAdminUsername('MAI'), true);
  assert.equal(isAdminUsername(' mai '), true);
  assert.equal(getAdminRole('Mai'), 'mai');
  assert.equal(isAdminUsername('JuanDelaCruz'), false);
  assert.equal(getAdminRole('JuanDelaCruz'), null);
  assert.equal(sanitizeUsername('  Juan!@# '), 'Juan');
  assert.equal(sanitizeRoomCode(' bacao 7! '), 'BACAO7');
});

test('Forward limb sign check proves +X rotation swings arms IN FRONT (-Z) and 10.3s Dorobo Dance keyframes align cleanly', () => {
  // Around +X axis, downward limb (0, -1, 0) rotated by +angle reaches -Z (forward)
  assert.ok(computeRotatedLimbZ(1.0) < -0.8);
  assert.ok(computeRotatedLimbZ(-1.0) > 0.8);

  assert.equal(DOROBO_DANCE_DURATION, 10.3);
  const ready = evaluateDoroboDancePose(0.0);
  assert.equal(ready.hipY, 0);

  const dip = evaluateDoroboDancePose(0.5);
  assert.ok(dip.hipY < -0.2);
  assert.ok(dip.leftArm.x > 0 && dip.rightArm.x > 0);
  assert.ok(dip.leftArm.elbowX > 1.0 && dip.rightArm.elbowX > 1.0);

  const dropSquat = evaluateDoroboDancePose(1.8);
  assert.ok(dropSquat.hipY <= -0.44);
  assert.ok(dropSquat.leftLeg.x > 0.8 && dropSquat.leftLeg.kneeX < -1.0);

  const crossRight = evaluateDoroboDancePose(3.8);
  assert.ok(crossRight.leftArm.x > 0 && crossRight.bodyYaw < 0);

  const heroHold = evaluateDoroboDancePose(9.2);
  assert.ok(Math.abs(heroHold.bodyYaw - -0.7) < 0.05);
  assert.ok(heroHold.rightArm.x > 1.8 && heroHold.rightArm.elbowX > 1.2);

  const loopEnd = evaluateDoroboDancePose(10.3);
  assert.ok(Math.abs(loopEnd.hipY - ready.hipY) < 1e-4);
});

test('HD Admin bar chat commands parse cleanly', () => {
  assert.deepEqual(parseAdminChatCommand(';fly'), { type: 'fly', enabled: true });
  assert.deepEqual(parseAdminChatCommand(';speed 5'), { type: 'speed', multiplier: 5 });
  assert.deepEqual(parseAdminChatCommand(';giant'), { type: 'size', scale: 3 });
  assert.deepEqual(parseAdminChatCommand(';mini'), { type: 'size', scale: 0.5 });
  assert.deepEqual(parseAdminChatCommand(';noclip'), { type: 'noclip', enabled: true });
  assert.deepEqual(parseAdminChatCommand(';announce Magandang Araw!'), {
    type: 'announce',
    message: 'Magandang Araw!',
  });
  assert.deepEqual(parseAdminChatCommand(';tp volcano'), { type: 'tp', target: 'volcano' });
  assert.equal(parseAdminChatCommand('hello world'), null);
});

test('Avatar appearance generator builds unique deterministic styles per username and variant', () => {
  const a1 = generateAvatarAppearance('Maria', 0);
  const a2 = generateAvatarAppearance('Maria', 0);
  const b1 = generateAvatarAppearance('Pedro', 0);
  const aVar = generateAvatarAppearance('Maria', 1);
  assert.deepEqual(a1, a2);
  assert.notDeepEqual(a1, b1);
  assert.notDeepEqual(a1, aVar);
});

test('Comedic pedestrian car-hit fling velocity launches spinning upward and outward with zero gore', () => {
  const fling = computePedestrianFlingVelocity(-72, 80, 22, -Math.PI / 2, -68, 80.5);
  assert.ok(fling.vx > 10);
  assert.ok(fling.vy > 12);
  assert.ok(Math.abs(fling.spinX) > 5);
});

test('Generates 30 distinct town pedestrian walking routes strictly on sidewalks and crosswalks', () => {
  const routes = createTownPedestrianRoutes(30);
  assert.equal(routes.length, 30);
  for (const r of routes) {
    assert.ok(r.waypoints.length >= 4);
    for (let i = 0; i < r.waypoints.length; i++) {
      const pt = r.waypoints[i];
      const next = r.waypoints[(i + 1) % r.waypoints.length];
      const midX = (pt.x + next.x) / 2;
      const midZ = (pt.z + next.z) / 2;
      assert.ok(Math.abs(pt.x) <= ISLAND_HALF_EXTENT);
      assert.ok(Math.abs(pt.z) <= ISLAND_HALF_EXTENT);
      assert.equal(isPointOnSidewalkOrCrosswalk(pt.x, pt.z), true, `Point (${pt.x}, ${pt.z}) off sidewalk/crosswalk`);
      assert.equal(isPointOnSidewalkOrCrosswalk(midX, midZ), true, `Midpoint (${midX}, ${midZ}) off sidewalk/crosswalk`);
    }
  }
  assert.equal(getSidewalkGroundY(-80, 81.5), 0.22);
  assert.equal(getSidewalkGroundY(0, 72), 0.1);
  assert.equal(getSidewalkGroundY(-56, -40), 0);
});

test('Pedestrian body collision returns 90% annoyed reaction and 10% angry red-black attacker', () => {
  assert.equal(pickPedestrianCollisionReaction(0.0), 'attacker');
  assert.equal(pickPedestrianCollisionReaction(0.099), 'attacker');
  assert.equal(pickPedestrianCollisionReaction(0.1), 'annoyed');
  assert.equal(pickPedestrianCollisionReaction(0.95), 'annoyed');
});

test('Camera-relative WASD movement aligns with camera forward and right vectors', () => {
  const fwd = computeCameraRelativeMovement(1, 0, 0, -1);
  assert.ok(Math.abs(fwd.x) < 1e-6 && Math.abs(fwd.z + 1) < 1e-6);

  const right = computeCameraRelativeMovement(0, 1, 0, -1);
  assert.ok(Math.abs(right.x - 1) < 1e-6 && Math.abs(right.z) < 1e-6);

  const rotatedFwd = computeCameraRelativeMovement(1, 0, 1, 0);
  assert.ok(Math.abs(rotatedFwd.x - 1) < 1e-6 && Math.abs(rotatedFwd.z) < 1e-6);
});

test('FOV clamps cleanly within 60 to 100 degrees', () => {
  assert.equal(clampFov(45), 60);
  assert.equal(clampFov(75), 75);
  assert.equal(clampFov(120), 100);
});

test('Shift-Lock and Sniper Scope both allow steep +88° up / -85° down vertical aiming', () => {
  // Upward look (-1.536 rad ≈ +88°) and downward look (+1.483 rad ≈ -85°)
  assert.equal(clampCameraPitch(-1.53, true), -1.53);
  assert.equal(clampCameraPitch(1.48, true), 1.48);
  assert.equal(clampCameraPitch(-2.0, true), -1.536);
  assert.equal(clampCameraPitch(2.0, true), 1.483);

  assert.equal(clampCameraPitch(-1.53, false), -1.53);
  assert.equal(clampCameraPitch(1.48, false), 1.48);
  assert.equal(clampCameraPitch(-2.0, false), -1.536);
  assert.equal(clampCameraPitch(2.0, false), 1.483);
});

test('Tricycle road pathfinder routes strictly along asphalt intersections and avoids center pedestal', () => {
  const stop = findNearestRoadStop(STARTER_HOUSE.spawnPos.x, STARTER_HOUSE.spawnPos.z);
  assert.ok(isPointOnRoadCenterline(stop.x, stop.z));
  const path = computeShortestRoadPath(96, -72, stop);
  assert.ok(path.length >= 2);
  for (const pt of path) {
    assert.equal(isPointOnRoadCenterline(pt.x, pt.z), true);
    // Must never cut directly across center flagpole pedestal (0, 0)
    assert.ok(Math.hypot(pt.x, pt.z) > 10);
  }
});

test('All relocated props, stalls, lamps, monuments, buildings, and parked car sit clear of widened road lanes', () => {
  const staticProps: Array<[number, number, number, number, string]> = [
    [PARKED_CAR_CONFIG.x, PARKED_CAR_CONFIG.z, 2.2, 2.2, 'Parked Car'],
    [MAGTATAHO_CONFIG.x, MAGTATAHO_CONFIG.z, 0.75, 0.75, 'Magtataho'],
    [TNT_BOMB_CONFIG.x, TNT_BOMB_CONFIG.z, 1.3, 1.3, 'TNT Bomb'],
    [HORSE_STABLE_CONFIG.x, HORSE_STABLE_CONFIG.z, 4.6, 3.8, 'Horse Stable'],
    [-35.5, -60.5, 2.7, 2.3, 'SariSari 1'],
    [35.5, -60.5, 2.7, 2.3, 'SariSari 2'],
    [-35.5, 60.5, 2.7, 2.3, 'SariSari 3'],
    [35.5, 11.5, 2.7, 2.3, 'SariSari 4'],
    [-38, 62.4, 1.1, 1.1, 'Welcome Arch N'],
    [-38, 81.6, 1.1, 1.1, 'Welcome Arch S'],
    [78, -12.2, 3.2, 3.6, 'Intramuros N'],
    [78, 12.2, 3.2, 3.6, 'Intramuros S'],
    [11.5, -18.5, 4.0, 4.0, 'Rizal Monument'],
    [-33.5, -10.5, 0.55, 0.55, 'Sign 1'],
    [33.5, -10.5, 0.55, 0.55, 'Sign 2'],
    [-33.5, 10.5, 0.55, 0.55, 'Sign 3'],
    [33.5, 10.5, 0.55, 0.55, 'Sign 4'],
    [-74, 61.5, 0.55, 0.55, 'Sign Home'],
    [-15.2, -61.5, 0.45, 0.45, 'Lamp 1'],
    [15.2, -61.5, 0.45, 0.45, 'Lamp 2'],
    [-15.2, -10.5, 0.45, 0.45, 'Lamp 3'],
    [15.2, -10.5, 0.45, 0.45, 'Lamp 4'],
    [-15.2, 61.5, 0.45, 0.45, 'Lamp 5'],
    [15.2, 61.5, 0.45, 0.45, 'Lamp 6'],
    [-64, -82.0, 0.45, 0.45, 'Lamp 7'],
    [64, -82.0, 0.45, 0.45, 'Lamp 8'],
    [-64, 62.0, 0.45, 0.45, 'Lamp 9'],
    [64, 62.0, 0.45, 0.45, 'Lamp 10'],
    [-85.5, 22, 0.45, 0.45, 'Lamp 11'],
    [85.5, 22, 0.45, 0.45, 'Lamp 12'],
    [-34, -14, 2.0, 1.1, 'Stall 1'],
    [34, 14, 2.0, 1.1, 'Stall 2'],
    [34, -14, 2.0, 1.1, 'Stall 3'],
    [-13.5, -14, 1.2, 0.65, 'Bench 1'],
    [13.5, 14, 1.2, 0.65, 'Bench 2'],
    [-34, 82.5, 1.2, 0.65, 'Bench 3'],
    [34, -84, 1.2, 0.65, 'Bench 4'],
  ];
  for (const [cx, cz, hw, hd, label] of staticProps) {
    const overlap = isRectOverlappingRoad(cx, cz, hw, hd, 0.15);
    assert.equal(overlap, null, `${label} overlapped ${overlap}`);
  }
  for (const b of [STARTER_HOUSE, ...BUILDINGS]) {
    const overlap = isRectOverlappingRoad(b.center.x, b.center.z, b.width / 2, b.depth / 2, 0.2);
    assert.equal(overlap, null, `Building ${b.name} overlapped ${overlap}`);
  }
});

test('Walk-in doorways for bigger Starter House and Lesson Buildings 1-4 remain obstacle-free', () => {
  for (const b of [STARTER_HOUSE, ...BUILDINGS]) {
    const walls = createWalkInBuildingWalls(b);
    assert.equal(walls.length, 5);
    const doorZ = b.doorSide === 'south' ? b.center.z + b.depth / 2 : b.center.z - b.depth / 2;
    const resolved = resolveObstacleCollision(b.center.x, doorZ, 0.7, walls);
    assert.equal(resolved.x, b.center.x);
    assert.equal(resolved.z, doorZ);
    assert.equal(isPointInsideBuilding(b.center.x, b.center.z, b), true);
  }
});

test('Car driving physics accelerates, steers, and stays inside expanded 260x260 island bounds', () => {
  let car = {
    x: PARKED_CAR_CONFIG.x,
    z: PARKED_CAR_CONFIG.z,
    yaw: PARKED_CAR_CONFIG.yaw,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
  };
  for (let i = 0; i < 15; i++) {
    car = stepCarPhysics(car, 1, 0.5, 0.05, []);
  }
  assert.ok(car.speed > 6);
  assert.ok(car.x > PARKED_CAR_CONFIG.x);
  assert.ok(car.wheelSpin > 0);

  const edge = stepCarPhysics(
    { x: 140, z: -140, yaw: 0, speed: 10, steerAngle: 0, wheelSpin: 0 },
    1,
    0,
    0.05,
    []
  );
  assert.ok(edge.x <= ISLAND_HALF_EXTENT && edge.z >= -ISLAND_HALF_EXTENT);
});

test('Auto-pagination splits dense PowerPoint slides cleanly and preserves NPC decks', () => {
  const deck4a = POWERPOINT_DECKS['deck-4a'];
  const pages4a = autoPaginateSlides(deck4a.slides);
  assert.ok(pages4a.length > deck4a.slides.length);
  assert.ok(pages4a.every((p) => (p.bullets?.length ?? 0) <= 3));

  const deck4b = POWERPOINT_DECKS['deck-4b'];
  const pages4b = autoPaginateSlides(deck4b.slides);
  assert.ok(pages4b.some((p) => p.showBudgetTable));
  assert.ok(pages4b.every((p) => !(p.showBudgetTable && (p.bullets?.length ?? 0) > 0)));

  const npcDeck = buildNpcPowerPointDeck(NAMED_NPCS[0]);
  assert.equal(npcDeck.slides.length, NAMED_NPCS[0].pages.length);
});

test('Island bounds clamping and proximity finder work accurately', () => {
  const clamped = clampToIslandBounds(150, -145);
  assert.equal(clamped.x, ISLAND_HALF_EXTENT);
  assert.equal(clamped.z, -ISLAND_HALF_EXTENT);

  const targets = [
    {
      id: 'car',
      kind: 'car' as const,
      buildingId: 0,
      promptText: 'Press E to Drive Car',
      x: PARKED_CAR_CONFIG.x,
      y: 1.5,
      z: PARKED_CAR_CONFIG.z,
    },
  ];
  const hit = findNearestInteractable(PARKED_CAR_CONFIG.x, PARKED_CAR_CONFIG.z - 2.5, targets, 5.5);
  assert.ok(hit);
  assert.equal(hit?.target.kind, 'car');

  const miss = findNearestInteractable(0, 0, targets, 5.5);
  assert.equal(miss, null);
});

test('Exponential damping moves smoothly toward target', () => {
  const next = dampValue(0, 10, 8, 0.016);
  assert.ok(next > 0 && next < 10);
});

import { getReporterForSlide } from '../data/reporterMapping';
import {
  ENERGIZER_FINISH_Z,
  ENERGIZER_WALLS,
  checkFinishLineCrossed,
  findMatchingLockedWallIndex,
  findNextLockedWallIndex,
  matchesWallAnswer,
  normalizeGuess,
} from './energizerLogic';
import {
  ALL_REPORTER_BEHAVIORS,
  SHIMEJI_EXPLODE_DURATION_SEC,
  SLIDE_VFX_IDS,
  accumulateShakeEnergy,
  computeJumpArcPoint,
  createShimejiDebrisParts,
  evaluateShimejiReassemblePart,
  getShimejiPanicLine,
  pickNextReporterBehavior,
  pickRandomSlideTransition,
  stepElytraFlight,
  stepShimejiDebrisParts,
  stepThrownPet,
} from './powerpointFx';

test('Reporter mapping assigns exact Boy and Girl student presenters across Buildings 1-4', () => {
  assert.equal(getReporterForSlide('deck-1', 1).name, 'Angelo Gabriel Wambangco');
  assert.equal(getReporterForSlide('deck-1', 2).gender, 'boy');

  assert.equal(getReporterForSlide('deck-2', 1).name, 'Jm Verano');
  assert.equal(getReporterForSlide('deck-2', 2).name, 'Jm Verano');
  assert.equal(getReporterForSlide('deck-2', 3).name, 'Azrel Lorenzo');

  assert.equal(getReporterForSlide('deck-3a', 1).name, 'Gabriel Joaquin Magboo');
  assert.equal(getReporterForSlide('deck-3a', 2).name, 'Gabriel Joaquin Magboo');
  const lian = getReporterForSlide('deck-3a', 3);
  assert.equal(lian.name, 'Lian Kaleigh');
  assert.equal(lian.gender, 'girl');

  const angelica = getReporterForSlide('deck-3b', 1);
  assert.equal(angelica.name, 'Ma Angelica F. Fajardo');
  assert.equal(angelica.gender, 'girl');

  const rein = getReporterForSlide('deck-3c', 2);
  assert.equal(rein.name, 'Rein Jazmin Barreto');
  assert.equal(rein.gender, 'girl');

  const rhianne = getReporterForSlide('deck-4a', 2);
  assert.equal(rhianne.name, 'Rhianne Hazel Pojas');
  assert.equal(rhianne.gender, 'girl');

  assert.equal(getReporterForSlide('deck-4b', 1, 1).name, 'Sean Iñigo Arsenio');
  assert.equal(getReporterForSlide('deck-4b', 2, 1).name, 'Sean Iñigo Arsenio');
  assert.equal(getReporterForSlide('deck-4b', 2, 2).name, 'Stewart Vince Legaspi');
  assert.equal(getReporterForSlide('deck-4b', 3, 1).name, 'Stewart Vince Legaspi');
});

test('Slide VFX library has 12 distinct transitions and never repeats the previous transition immediately', () => {
  assert.equal(SLIDE_VFX_IDS.length, 12);
  for (const prev of SLIDE_VFX_IDS) {
    for (let s = 0; s < 12; s++) {
      const picked = pickRandomSlideTransition(prev, () => s / 12);
      assert.notEqual(picked, prev);
      assert.ok(SLIDE_VFX_IDS.includes(picked));
    }
  }
});

test('Reporter Shimeji pet has 14 behaviors, triggers relapse ~25% often, supports Elytra, throwing & shake-to-explode', () => {
  assert.equal(ALL_REPORTER_BEHAVIORS.length, 14);
  for (const pose of [
    'dorobo_dance',
    'eat_taho',
    'climb_wall',
    'backflip',
    'selfie',
    'study_book',
    'sit_swing',
    'relapse',
  ] as const) {
    assert.ok(ALL_REPORTER_BEHAVIORS.includes(pose));
  }

  let relapseCount = 0;
  const samples = 200;
  for (let i = 0; i < samples; i++) {
    const b = pickNextReporterBehavior('walk', () => i / samples);
    if (b === 'relapse') relapseCount += 1;
  }
  assert.equal(relapseCount, 50); // Exact 25% when prev !== 'relapse'

  const mid = computeJumpArcPoint(900, 300, 820, 660, 0.5, 120);
  assert.equal(mid.x, 860);
  assert.equal(mid.y, 480 - 120);

  const hit = stepElytraFlight(400, 70, 120, -400, 66, 660, 0.05);
  assert.equal(hit.bonked, true);
  assert.equal(hit.y, 66);
  assert.ok(hit.vy > 0);

  // 1) Fast unidirectional drags NEVER accumulate shake energy or explode
  let straightEnergy = 0;
  for (let i = 0; i < 120; i++) {
    const step = accumulateShakeEnergy(straightEnergy, 85, 10, 80, 12, 0.016, 0.016);
    straightEnergy = step.energy;
    assert.equal(step.reversed, false);
    assert.equal(step.exploded, false);
  }
  assert.equal(straightEnergy, 0);

  // 2) Shaking builds over ~6 seconds with Stopp -> NONONO -> WAITTT PLSSS progression
  let energy = 0;
  let exploded = false;
  for (let i = 0; i < 8; i++) {
    const dir = i % 2 === 0 ? 45 : -45;
    const step = accumulateShakeEnergy(energy, dir, 4, -dir, -2, 0.016, 0.12);
    energy = step.energy;
    assert.equal(step.reversed, true);
    assert.equal(step.exploded, false); // Does NOT insta-explode in <1s
  }
  assert.ok(energy > 0.12 && energy < 0.35);
  assert.match(getShimejiPanicLine(energy), /Stopp/i);
  assert.match(getShimejiPanicLine(0.45), /NONONO/i);
  assert.match(getShimejiPanicLine(0.7), /WAITTT PLSSS/i);

  // Continue shaking ~6 seconds total (45 more reversal swings at 0.12s each -> ~6s total)
  for (let i = 0; i < 45; i++) {
    const dir = i % 2 === 0 ? 45 : -45;
    const step = accumulateShakeEnergy(energy, dir, 4, -dir, -2, 0.016, 0.12);
    energy = step.energy;
    if (step.exploded) exploded = true;
  }
  assert.equal(exploded, true);
  assert.ok(energy >= 1.0);

  // 3) 6-part explosion debris scatters for 3.0s and flies cleanly back like Iron Man
  assert.equal(SHIMEJI_EXPLODE_DURATION_SEC, 3.0);
  let debris = createShimejiDebrisParts(600, 420);
  assert.deepEqual(
    debris.map((d) => d.id),
    ['torso', 'head', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg']
  );
  for (let i = 0; i < 60; i++) {
    debris = stepShimejiDebrisParts(debris, 28, 1250, 56, 700, 0.05);
  }
  for (const part of debris) {
    assert.ok(part.x >= 28 && part.x <= 1250);
    assert.ok(part.y >= 56 && part.y <= 700);
    const readyPart = { ...part, startX: part.x, startY: part.y, startRot: part.rot };
    const endPose = evaluateShimejiReassemblePart(readyPart, 640, 380, 1);
    assert.ok(Math.abs(endPose.x - (640 + part.socketX)) < 1e-4);
    assert.ok(Math.abs(endPose.y - (380 + part.socketY)) < 1e-4);
    assert.ok(Math.abs(endPose.rot) < 1e-4);
    assert.equal(endPose.locked, true);
  }

  // Thrown Shimeji bounces cleanly off left/right boundaries and lands on floor
  const wallBounce = stepThrownPet(40, 200, -450, 10, 48, 900, 66, 660, 0.05);
  assert.equal(wallBounce.bouncedEdge, true);
  assert.equal(wallBounce.x, 48);
  assert.ok(wallBounce.vx > 0);

  const floorLand = stepThrownPet(300, 658, 40, 120, 48, 900, 66, 660, 0.05);
  assert.equal(floorLand.landed, true);
  assert.equal(floorLand.y, 660);
  assert.equal(floorLand.vx, 0);
});

import {
  ENERGIZER_BOUNCE_PAD_Z,
  isOnEnergizerBouncePad,
} from './energizerLogic';

test('World 1 15-Wall Energizer validates Walls #1-#15, aliases, bounce pad & Finish Line trigger', () => {
  assert.equal(ENERGIZER_WALLS.length, 15);
  assert.equal(normalizeGuess('  G-Cash!!  '), 'g cash');
  // Walls #1-#9 (updated visual/cropped clues)
  assert.equal(matchesWallAnswer(0, 'ROBLOX'), true);
  assert.equal(matchesWallAnswer(1, 'Tralalelo Tralala'), true);
  assert.equal(matchesWallAnswer(1, 'Tralalero Tralala'), true);
  assert.equal(matchesWallAnswer(1, 'tralalero'), true);
  assert.equal(matchesWallAnswer(2, 'Spotibai'), true);
  assert.equal(matchesWallAnswer(2, 'spoti bai'), true);
  assert.equal(matchesWallAnswer(3, 'GCash'), true);
  assert.equal(matchesWallAnswer(4, 'Tumbang Preso'), true);
  assert.equal(matchesWallAnswer(5, 'Valorant'), true);
  assert.equal(matchesWallAnswer(5, 'Valo'), true);
  assert.equal(matchesWallAnswer(6, 'Jeepney'), true);
  assert.equal(matchesWallAnswer(6, 'Dyip'), true);
  assert.equal(matchesWallAnswer(6, 'Sarao'), true);
  assert.equal(matchesWallAnswer(7, 'Sipa'), true);
  assert.equal(matchesWallAnswer(8, 'Jose Rizal'), true);
  assert.equal(matchesWallAnswer(8, 'El Filibusterismo'), true);
  assert.equal(matchesWallAnswer(8, 'El Fili'), true);
  assert.equal(matchesWallAnswer(8, 'Noli Me Tangere'), true);

  // Walls #10-#15
  assert.equal(matchesWallAnswer(9, 'Spiderman'), true);
  assert.equal(matchesWallAnswer(9, 'Spider-Man'), true);
  assert.equal(matchesWallAnswer(9, 'spider man'), true);
  assert.equal(matchesWallAnswer(10, 'Jeolee'), true);
  assert.equal(matchesWallAnswer(10, 'Jholee'), true);
  assert.equal(matchesWallAnswer(10, 'Jeolee PBB'), true);
  assert.equal(matchesWallAnswer(11, 'Huss Huss Huss'), true);
  assert.equal(matchesWallAnswer(11, 'in this town'), true);
  assert.equal(matchesWallAnswer(12, 'Flood Control'), true);
  assert.equal(matchesWallAnswer(12, 'Kontra Baha'), true);
  assert.equal(matchesWallAnswer(12, 'Breakwater'), true);
  assert.equal(matchesWallAnswer(13, 'Paxilica'), true);
  assert.equal(matchesWallAnswer(13, 'Paxillica'), true);
  assert.equal(matchesWallAnswer(14, 'Panukalang Proyekto'), true);
  assert.equal(matchesWallAnswer(14, 'Project Proposal'), true);
  assert.equal(matchesWallAnswer(0, 'Minecraft'), false);

  const unlocked = Array(15).fill(false);
  assert.equal(findNextLockedWallIndex(unlocked), 0);
  assert.equal(findMatchingLockedWallIndex(unlocked, 'Roblox'), 0);
  unlocked[0] = true;
  assert.equal(findNextLockedWallIndex(unlocked), 1);
  assert.equal(findMatchingLockedWallIndex(unlocked, 'tralalelo'), 1);
  assert.equal(findMatchingLockedWallIndex(unlocked, 'Roblox'), -1); // already unlocked

  assert.equal(isOnEnergizerBouncePad(0, ENERGIZER_BOUNCE_PAD_Z), true);
  assert.equal(isOnEnergizerBouncePad(0, 0), false);

  assert.equal(checkFinishLineCrossed(0, 12), false);
  assert.equal(checkFinishLineCrossed(0, ENERGIZER_FINISH_Z), true);
  assert.equal(checkFinishLineCrossed(2, ENERGIZER_FINISH_Z + 1), true);
});

import {
  computeHouseCutsceneFrame,
  evaluateHussEmotePose,
  evaluateInDeUmPose,
  evaluateWormDancePose,
  HUSS_FLASH_SPEED_MULTIPLIER,
  HUSS_STAGE1_END_SEC,
  HUSS_STAGE2_END_SEC,
  INDEUM_PERIOD_SEC,
  WORM_DANCE_PERIOD_SEC,
} from './logic';
import { pickRandomKineticTransition, KINETIC_TRANSITIONS } from './powerpointFx';
import { getBuildingReporters } from '../data/reporterMapping';

test('evaluateWormDancePose keeps prone alignment above ground and produces traveling wave', () => {
  assert.ok(EMOTE_LIST.some((e) => e.id === 'worm'));
  const samples = [0, 0.15, 0.3, 0.45, 0.6, 0.75];
  const poses = samples.map((t) => evaluateWormDancePose(t));
  for (const p of poses) {
    assert.ok(p.bodyPitchX < -1.1, 'avatar should be tilted prone face-down');
    assert.ok(p.hipY >= 0.28, `hipY ${p.hipY} must stay clear above floor surface`);
    assert.ok(p.headPitchX > 0.6, 'head should tilt upward while prone');
  }
  const hipRange = Math.max(...poses.map((p) => p.hipY)) - Math.min(...poses.map((p) => p.hipY));
  assert.ok(hipRange > 0.12, 'worm wave should produce noticeable hip rise and drop');
  const p0 = evaluateWormDancePose(0);
  const pPeriod = evaluateWormDancePose(WORM_DANCE_PERIOD_SEC);
  assert.ok(Math.abs(p0.hipY - pPeriod.hipY) < 1e-4);
});

test('evaluateHussEmotePose and evaluateInDeUmPose produce accurate stages and beats', () => {
  assert.ok(EMOTE_LIST.some((e) => e.id === 'huss'));
  assert.ok(EMOTE_LIST.some((e) => e.id === 'indeum'));

  // Huss Stage 1: Dialogue & hands on hips
  const h1 = evaluateHussEmotePose(0.5);
  assert.equal(h1.stage, 1);
  assert.equal(h1.ballVisible, false);
  assert.equal(h1.flashActive, false);
  assert.ok(h1.bubbleText.includes('partying'));

  // Huss Stage 2: Basketball dribble + aura + comic HUSS!
  const h2 = evaluateHussEmotePose(HUSS_STAGE1_END_SEC + 0.6);
  assert.equal(h2.stage, 2);
  assert.equal(h2.ballVisible, true);
  assert.equal(h2.flashActive, false);
  assert.equal(h2.bubbleText, 'HUSS!');

  // Huss Stage 3: BOOM + 10x Explosion Start Run
  assert.equal(HUSS_FLASH_SPEED_MULTIPLIER, 10.0);
  const h3 = evaluateHussEmotePose(HUSS_STAGE2_END_SEC + 0.2);
  assert.equal(h3.stage, 3);
  assert.equal(h3.ballVisible, false);
  assert.equal(h3.flashActive, true);
  assert.ok(h3.bubbleText.includes('BOOM!'));
  const h3Sprint = evaluateHussEmotePose(HUSS_STAGE2_END_SEC + 1.1);
  assert.equal(h3Sprint.stage, 3);
  assert.equal(h3Sprint.flashActive, true);
  assert.ok(h3Sprint.bubbleText.includes('10x FLASH RUN!'));

  // In-De-Um Beat 1 ("Iinnnn...") vs Beat 2 ("Dey-Um!")
  const b1 = evaluateInDeUmPose(0.4);
  assert.equal(b1.beat, 1);
  assert.ok(b1.bubbleText.includes('Iinnnn'));
  assert.ok(b1.rightArm.z > 2.2, 'right arm extends diagonal-up-right on Beat 1');
  assert.ok(b1.leftArm.z < -0.5, 'left arm extends diagonal-down-left on Beat 1');

  const b2 = evaluateInDeUmPose(INDEUM_PERIOD_SEC * 0.72);
  assert.equal(b2.beat, 2);
  assert.ok(b2.bubbleText.includes('Dey-Um'));
  assert.ok(b2.leftArm.z > 0.4, 'left arm crosses chest on Beat 2');
  assert.ok(b2.rightArm.z < -0.4, 'right arm crosses lower torso on Beat 2');
});

test('pickRandomKineticTransition respects excludeId across all 6 transitions', () => {
  assert.equal(KINETIC_TRANSITIONS.length, 6);
  for (let i = 0; i < 12; i++) {
    const picked = pickRandomKineticTransition('cube-turn');
    assert.notEqual(picked.id, 'cube-turn');
    assert.ok(picked.cssClass.startsWith('ppt-kinetic-'));
  }
});

test('getBuildingReporters returns assigned classroom reporters per building', () => {
  assert.deepEqual(
    getBuildingReporters(1).map((r) => r.name),
    ['Angelo Gabriel Wambangco']
  );
  assert.equal(getBuildingReporters(2).length, 2);
  assert.equal(getBuildingReporters(3).length, 4);
  assert.equal(getBuildingReporters(4).length, 3);
});

test('computeHouseCutsceneFrame swings doors open and glides camera from outside into interior', () => {
  const fStart = computeHouseCutsceneFrame(0, 56, 36, 26, 19, 'north');
  const fMid = computeHouseCutsceneFrame(1.8, 56, 36, 26, 19, 'north');
  const fEnd = computeHouseCutsceneFrame(3.9, 56, 36, 26, 19, 'north');

  assert.equal(fStart.doorAngleRad, 0);
  assert.ok(fMid.doorAngleRad > 1.5, 'doors should swing wide open');
  assert.ok(fStart.camPos.z < 26.5, 'north doorway start shot begins outside building');
  assert.ok(fMid.camPos.z > 26.5, 'mid shot glides inside the building interior');
  assert.equal(fEnd.done, true);
});

import {
  DEFAULT_CAR_SPEED_MULTIPLIER,
  DEFAULT_WALK_SPEED_MULTIPLIER,
} from './logic';

test('walk and car speed defaults start at 0.5x slower and stepCarPhysics scales speed cleanly', () => {
  assert.equal(DEFAULT_WALK_SPEED_MULTIPLIER, 0.5);
  assert.equal(DEFAULT_CAR_SPEED_MULTIPLIER, 0.5);

  let carNormal = { x: 0, z: 0, yaw: 0, speed: 0, steerAngle: 0, wheelSpin: 0 };
  let carSlow = { x: 0, z: 0, yaw: 0, speed: 0, steerAngle: 0, wheelSpin: 0 };
  for (let i = 0; i < 40; i++) {
    carNormal = stepCarPhysics(carNormal, 1, 0, 0.05, [], 120, 2.65, 1);
    carSlow = stepCarPhysics(carSlow, 1, 0, 0.05, [], 120, 2.65, 0.5);
  }
  assert.ok(Math.abs(carSlow.speed - carNormal.speed * 0.5) < 0.05);
  assert.ok(Math.abs(carSlow.z - carNormal.z * 0.5) < 0.05);

  assert.deepEqual(parseAdminChatCommand(';speed 0.5'), {
    type: 'speed',
    multiplier: 0.5,
  });
  assert.deepEqual(parseAdminChatCommand(';carspeed 0.5'), {
    type: 'carspeed',
    multiplier: 0.5,
  });
  assert.deepEqual(parseAdminChatCommand(';car 2'), {
    type: 'carspeed',
    multiplier: 2,
  });
});

import * as THREE from 'three';
import {
  mergePlacedGeometries,
  mergeStaticGroupByMaterial,
} from '../three/optimizeScene';

test('mergeStaticGroupByMaterial and mergePlacedGeometries reduce draw calls accurately while preserving bounds', () => {
  const sharedMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 });

  const g = new THREE.Group();
  g.position.set(10, 0, -5);
  const sub = new THREE.Group();
  sub.position.set(0, 2, 0);
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), sharedMat);
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), sharedMat);
  b2.position.set(4, 0, 0);
  b2.castShadow = true;
  const c1 = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2, 12), accentMat);
  c1.position.set(-4, 0, 0);
  sub.add(b1, b2, c1);
  g.add(sub);

  mergeStaticGroupByMaterial(g);

  const remainingMeshes: THREE.Mesh[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) remainingMeshes.push(o);
  });
  assert.equal(remainingMeshes.length, 2, '3 meshes across 2 materials merge down to 2 meshes');
  assert.equal(remainingMeshes[0].matrixAutoUpdate, false);

  const g1 = new THREE.BoxGeometry(1, 1, 1);
  g1.translate(-2, 0, 0);
  const g2 = new THREE.BoxGeometry(1, 1, 1);
  g2.translate(2, 0, 0);
  const placed = mergePlacedGeometries([g1, g2], sharedMat, { receiveShadow: true });
  assert.ok(placed);
  placed.geometry.computeBoundingBox();
  assert.equal(placed.receiveShadow, true);
  assert.equal(placed.geometry.boundingBox?.min.x, -2.5);
  assert.equal(placed.geometry.boundingBox?.max.x, 2.5);
});

import {
  SHIFT_LOCK_SHOULDER_OFFSET,
  applyMouseLookDelta,
  computeShiftLockCameraOffset,
  shortestAngleDiff,
} from './logic';
import { getKineticTransitionClasses } from './powerpointFx';

test('Shift-Lock camera offset shifts smoothly along right vector and clamps mouse spikes', () => {
  assert.equal(SHIFT_LOCK_SHOULDER_OFFSET, 1.65);

  const offDisabled = computeShiftLockCameraOffset(0, 12, false, false, false, false, 1);
  assert.equal(offDisabled.offsetDist, 0);

  const offCar = computeShiftLockCameraOffset(0, 12, true, true, false, false, 1);
  assert.equal(offCar.offsetDist, 0);

  const offYaw0 = computeShiftLockCameraOffset(0, 12, true, false, false, false, 1);
  assert.ok(Math.abs(offYaw0.rightX - 1) < 1e-6);
  assert.ok(Math.abs(offYaw0.rightZ) < 1e-6);
  assert.ok(Math.abs(offYaw0.offsetDist - SHIFT_LOCK_SHOULDER_OFFSET) < 1e-6);

  const offIndoors = computeShiftLockCameraOffset(0, 5.4, true, false, false, false, 1);
  assert.ok(offIndoors.offsetDist > 0.8 && offIndoors.offsetDist < SHIFT_LOCK_SHOULDER_OFFSET);

  const spikeLook = applyMouseLookDelta(0, 0.3, 950, -950, 1, false);
  const clampedLook = applyMouseLookDelta(0, 0.3, 110, -110, 1, false);
  assert.equal(spikeLook.camYaw, clampedLook.camYaw);
  assert.equal(spikeLook.camPitch, clampedLook.camPitch);

  assert.ok(Math.abs(shortestAngleDiff(-Math.PI + 0.1, Math.PI - 0.1) - 0.2) < 1e-6);
});

test('getKineticTransitionClasses returns distinct directional enter/exit classes for next vs prev', () => {
  for (const t of KINETIC_TRANSITIONS) {
    const next = getKineticTransitionClasses(t, 'next');
    const prev = getKineticTransitionClasses(t, 'prev');
    assert.ok(next.enterClass.startsWith('ppt-enter-'));
    assert.ok(next.exitClass.startsWith('ppt-exit-'));
    assert.ok(prev.enterClass.startsWith('ppt-enter-'));
    assert.ok(prev.exitClass.startsWith('ppt-exit-'));
    assert.notEqual(next.enterClass, prev.enterClass);
    assert.notEqual(next.exitClass, prev.exitClass);
    assert.ok(next.durationMs >= 450);
  }
});

import { BUILTIN_MUNTIKAN_NA_MP3_DATA_URI } from '../audio/muntikanNaBuiltinMp3';
import { DEFAULT_DAY_START_PROGRESS } from './logic';

test('World 2 starts in bright daytime, topic houses carry First-Fourth House nametags, and Muntikan Na MP3 is built in', () => {
  assert.ok(BUILTIN_MUNTIKAN_NA_MP3_DATA_URI.startsWith('data:audio/mp3;base64,'));
  assert.ok(BUILTIN_MUNTIKAN_NA_MP3_DATA_URI.length > 10000);

  const dayStart = computeDayNightState(DEFAULT_DAY_START_PROGRESS);
  assert.equal(dayStart.isNight, false);
  assert.ok(dayStart.dayFactor > 0.9);
  assert.equal(dayStart.phaseLabel, 'Araw');

  assert.deepEqual(
    BUILDINGS.map((b) => b.houseOrderLabel),
    ['First House', 'Second House', 'Third House', 'Fourth House']
  );
  for (const b of BUILDINGS) {
    assert.ok(b.shortLabel.length > 0);
    assert.ok(b.lessonTitle.length > 0);
  }

  assert.ok(ENERGIZER_WALLS[13].hint.includes('Buildings'));
  assert.ok(ENERGIZER_WALLS[13].hint.includes('AI'));
  assert.ok(ENERGIZER_WALLS[13].hint.includes('Agricultural'));
});

import { stepWalkingPedestrians, type CrowdPedestrianAgent } from './logic';
import {
  MATCHSTICK_PUZZLES,
  createMatchstickBoard,
  decodeMatchstickDigit,
  decodeMatchstickOperator,
  evaluateMatchstickBoard,
} from './matchstickLogic';

test('Town pedestrian spawns and stepWalkingPedestrians prevent merging when walking head-on or overtaking', () => {
  const routes = createTownPedestrianRoutes(30);
  // Check initial spawns are separated cleanly
  for (let i = 0; i < routes.length; i++) {
    assert.equal(
      isPointOnSidewalkOrCrosswalk(routes[i].spawnPos.x, routes[i].spawnPos.z),
      true
    );
    for (let j = i + 1; j < routes.length; j++) {
      const d = Math.hypot(
        routes[i].spawnPos.x - routes[j].spawnPos.x,
        routes[i].spawnPos.z - routes[j].spawnPos.z
      );
      assert.ok(
        d >= 1.5,
        `Pedestrians ${i} and ${j} spawned too close (${d.toFixed(2)}m)`
      );
    }
  }

  // Simulate two pedestrians walking directly toward each other on the North Ave sidewalk
  const agents: CrowdPedestrianAgent[] = [
    {
      id: 0,
      x: -60,
      z: -62.5,
      yaw: 0,
      speed: 3.8,
      walkPhase: 0,
      waypoints: [
        { x: -32.5, z: -62.5 },
        { x: -86.5, z: -62.5 },
      ],
      wpIdx: 0,
      walking: true,
    },
    {
      id: 1,
      x: -54,
      z: -62.5,
      yaw: 0,
      speed: 3.8,
      walkPhase: 0,
      waypoints: [
        { x: -86.5, z: -62.5 },
        { x: -32.5, z: -62.5 },
      ],
      wpIdx: 0,
      walking: true,
    },
  ];

  let minSeenDist = Infinity;
  for (let step = 0; step < 120; step++) {
    stepWalkingPedestrians(agents, 0.05, [], 1.32);
    const d = Math.hypot(agents[0].x - agents[1].x, agents[0].z - agents[1].z);
    if (d < minSeenDist) minSeenDist = d;
    assert.equal(isPointOnSidewalkOrCrosswalk(agents[0].x, agents[0].z, 0.3), true);
    assert.equal(isPointOnSidewalkOrCrosswalk(agents[1].x, agents[1].z, 0.3), true);
  }
  assert.ok(
    minSeenDist >= 1.28,
    `Pedestrians merged too closely during passing (${minSeenDist.toFixed(3)}m)`
  );
  // Confirm they actually walked past each other instead of freezing forever
  assert.ok(agents[0].x > -55, 'Agent 0 should progress eastward');
  assert.ok(agents[1].x < -59, 'Agent 1 should progress westward');
});

test('Matchstick Math puzzle includes ONLY 2 levels and validates 7-segment solutions accurately', () => {
  assert.equal(MATCHSTICK_PUZZLES.length, 2);

  // Level 1: 6 + 4 = 4
  const b1 = createMatchstickBoard(MATCHSTICK_PUZZLES[0]);
  assert.equal(decodeMatchstickDigit(b1.left), 6);
  assert.equal(decodeMatchstickOperator(b1.op), '+');
  assert.equal(decodeMatchstickDigit(b1.right), 4);
  assert.equal(decodeMatchstickDigit(b1.result), 4);
  assert.equal(evaluateMatchstickBoard(b1).valid, false);

  // Move vertical stick from '+' (op[1]) to top-right of '6' (left[1]) => 8 - 4 = 4
  b1.op[1] = 0;
  b1.left[1] = 1;
  const res1 = evaluateMatchstickBoard(b1);
  assert.equal(res1.valid, true);
  assert.equal(res1.left, 8);
  assert.equal(res1.op, '-');

  // Level 2: 3 + 3 = 8
  const b2 = createMatchstickBoard(MATCHSTICK_PUZZLES[1]);
  assert.equal(evaluateMatchstickBoard(b2).valid, false);
  // Slide top-right stick of left '3' (index 1) to top-left (index 5) => 5 + 3 = 8
  b2.left[1] = 0;
  b2.left[5] = 1;
  const res2 = evaluateMatchstickBoard(b2);
  assert.equal(res2.valid, true);
  assert.equal(res2.left, 5);
  assert.equal(res2.right, 3);
  assert.equal(res2.result, 8);

  // Invalid segment shape fails gracefully
  b2.left[0] = 0;
  assert.equal(decodeMatchstickDigit(b2.left), null);
  assert.equal(evaluateMatchstickBoard(b2).valid, false);
});



