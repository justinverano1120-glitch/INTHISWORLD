import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergePlacedGeometries, mergeStaticGroupByMaterial } from './optimizeScene';
import {
  ATTACKER_SPAWN_INTERVAL_SEC,
  BUILDINGS,
  HORSE_STABLE_CONFIG,
  MAGTATAHO_CONFIG,
  NAMED_NPCS,
  PARKED_CAR_CONFIG,
  POWERPOINT_DECKS,
  STARTER_HOUSE,
  TNT_BOMB_CONFIG,
  VOLCANO_CONFIG,
  type EmoteId,
  type NamedNpcInfo,
} from '../data/aralin7Data';
import {
  ANGRY_PEDESTRIAN_LINES,
  ANNOYED_PEDESTRIAN_LINES,
  CASUAL_PEDESTRIAN_LINES,
  DAY_NIGHT_CYCLE_SECONDS,
  FRIENDLY_PEDESTRIAN_CHAT_LINES,
  HOUSE_CUTSCENE_DURATION_SEC,
  ISLAND_HALF_EXTENT,
  TOWN_CROSSWALK_RECTS,
  TOWN_SIDEWALK_RECTS,
  applyMouseLookDelta,
  clampCameraPitch,
  clampFov,
  computeCameraRelativeMovement,
  computeDayNightState,
  computeHouseCutsceneFrame,
  computePedestrianFlingVelocity,
  computeShiftLockCameraOffset,
  computeShortestRoadPath,
  createTownPedestrianRoutes,
  createWalkInBuildingWalls,
  dampValue,
  DEFAULT_CAR_SPEED_MULTIPLIER,
  DEFAULT_DAY_START_PROGRESS,
  DEFAULT_WALK_SPEED_MULTIPLIER,
  HUSS_FLASH_DURATION_SEC,
  HUSS_FLASH_SPEED_MULTIPLIER,
  HUSS_STAGE1_END_SEC,
  HUSS_STAGE2_END_SEC,
  HUSS_STAGE3_END_SEC,
  evaluateDoroboDancePose,
  evaluateHussEmotePose,
  evaluateInDeUmPose,
  evaluateWormDancePose,
  findNearestInteractable,
  findNearestRoadStop,
  getAdminRole,
  getSidewalkGroundY,
  isPointInsideBuilding,
  pickPedestrianCollisionReaction,
  resolveObstacleCollision,
  shortestAngleDiff,
  stepCarPhysics,
  stepWalkingPedestrians,
  type AABB,
  type AdminRole,
  type AvatarAppearance,
  type CarPhysicsState,
  type CrowdPedestrianAgent,
  type DayNightState,
  type InteractableTarget,
} from '../game/logic';
import { robloxAudio } from '../audio/robloxAudio';
import type { NetTracerEvent, RemotePlayerState } from '../multiplayer/PeerMultiplayer';
import {
  CAR_WORLD_SCALE,
  TRICYCLE_WORLD_SCALE,
  createAttackerNpc,
  createBanaueRiceTerraces,
  createBreakwaterScaleModel,
  createBreakwaterSite,
  createCarabao,
  createCelestialRig,
  createChapel,
  createChocolateHills,
  createCoveredBasketballCourt,
  createDirectionalSignpost,
  createDriveableCar,
  createFiestaBanderitas,
  createFlyingBird,
  createGiantFlagpole,
  createHealthClinic,
  createHorseAndStable,
  createHundredIslands,
  createIntramurosGate,
  createJeepney,
  createLowPolyCloud,
  createMagtatahoVendor,
  createMangoTree,
  createMarketStall,
  createMotorcycle,
  createNamedScholarNpc,
  createPalengke,
  createPalmTree,
  createParkBench,
  createPowerPointScreen,
  createRiceFieldsAndNipa,
  createRideableTricycle,
  createRizalMonument,
  createRobloxAvatar,
  createRobloxTntBomb,
  createRobloxTree,
  createSariSariStore,
  createStarterHouseProps,
  createStreetLamp,
  createTownhouse,
  createTricycle,
  createUndergroundRiverKarst,
  createViganHeritageHouse,
  createVolcano,
  createWalkInBuilding,
  createWaterfallWithPool,
  createWelcomeArch,
  setAvatarAngryAttackerAppearance,
  type ArticulatedAvatar,
  type CarabaoModel,
  type DriveableCarModel,
  type FlyingBirdModel,
  type HorseModel,
  type MovingVehicle,
  type RideableTricycleModel,
  type StreetLampRig,
  type WalkInBuildingMeshes,
} from './robloxModels';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import { EmoteFxController } from './emoteFxHelper';

export type CameraViewMode = 'isometric' | 'explore';

export interface ProjectedBubble {
  buildingId: number;
  x: number;
  y: number;
  visible: boolean;
}

export interface ProjectedNpcAnchor {
  npcId: string;
  buildingId: number;
  name: string;
  role: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface ProjectedPlayerTag {
  id: string;
  username: string;
  isAdmin: boolean;
  adminRole: AdminRole;
  x: number;
  y: number;
  visible: boolean;
}

export interface ProjectedWorldCallout {
  id: string;
  text: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface ExplorePromptProjection {
  target: InteractableTarget;
  x: number;
  y: number;
  visible: boolean;
}

export interface CutsceneTriggerInfo {
  kind: 'wakeup' | 'house';
  buildingId: number;
  title: string;
}

export interface AdminPowerConfig {
  flyMode: boolean;
  speedMultiplier: number;
  carSpeedMultiplier: number;
  jumpMultiplier: number;
  noclip: boolean;
  avatarScale: number;
}

export interface WorldCallbacks {
  onProjectIsometricBubbles: (bubbles: ProjectedBubble[]) => void;
  onProjectExploreOverlay: (
    prompt: ExplorePromptProjection | null,
    npcAnchors: ProjectedNpcAnchor[],
    remoteTags: ProjectedPlayerTag[],
    callouts: ProjectedWorldCallout[],
    insideBuildingId: number | null
  ) => void;
  onBuildingChange: (buildingId: number) => void;
  onStartCutscene: (info: CutsceneTriggerInfo) => void;
  onEndCutscene: () => void;
  onInteract: (target: InteractableTarget) => void;
  onShiftLockChange: (locked: boolean) => void;
  onDrivingChange: (driving: boolean) => void;
  onTricycleModeChange?: (mode: 'auto' | 'drive' | null) => void;
  onDayNightUpdate: (state: DayNightState) => void;
  onHeadlightsChange: (on: boolean) => void;
  onWeaponStateChange: (equipped: boolean, scoped: boolean, birdsHit: number) => void;
  onTahoBoostChange: (remainingSec: number) => void;
  onEmoteChange: (emote: EmoteId | null) => void;
  onFlyModeChange?: (flying: boolean) => void;
  onAttackerStateChange?: (active: boolean, defeatedCount: number) => void;
  onClockSyncedEmit?: (dayNightProgress: number, freezeTime: boolean) => void;
  onLocalPlayerBroadcast?: (state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    walking: boolean;
    inCar: boolean;
    carX: number;
    carZ: number;
    carYaw: number;
    emote: EmoteId | null;
    tahoCup: boolean;
    rifleEquipped: boolean;
    avatarScale: number;
    flyMode: boolean;
  }) => void;
  onLocalTracerFired?: (tracer: Omit<NetTracerEvent, 'peerId'>) => void;
}

interface VfxParticle {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
  spinSpeed: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface TracerBeam {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  maxAge: number;
}

interface TownPedestrianState {
  id: number;
  avatar: ArticulatedAvatar;
  origShirtColor: number;
  origPantsColor: number;
  origSkinColor: number;
  homeSpawn: { x: number; z: number };
  waypoints: Array<{ x: number; z: number }>;
  wpIdx: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  walkPhase: number;
  mode: 'walk' | 'annoyed' | 'chatting' | 'attacker' | 'flung' | 'recover';
  stateTimer: number;
  bumpCooldown: number;
  vx: number;
  vy: number;
  vz: number;
  spinX: number;
  spinZ: number;
  recoverTimer: number;
  bubbleText: string | null;
  bubbleTimer: number;
  bubbleKind: 'casual' | 'annoyed' | 'attacker';
  nextCasualTimer: number;
}

const _projVec = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _scopedEye = new THREE.Vector3();
const _scopedTarget = new THREE.Vector3();
const _pitchedPos = new THREE.Vector3();
const _fireNdc = new THREE.Vector2(0, 0);
const _fireStart = new THREE.Vector3();
const _fireEnd = new THREE.Vector3();
const _fireRight = new THREE.Vector3();
const _fireUp = new THREE.Vector3();
const _fireSphere = new THREE.Sphere(new THREE.Vector3(), 2.6);
const _fireHit = new THREE.Vector3();

function freezeObjectMatrices(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    obj.matrixAutoUpdate = false;
  });
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BarangayWorld {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isoControls: OrbitControls;
  private tex: ProceduralTexturePack;
  private isSoftwareGl: boolean;
  private sensitivity = 1.0;
  private baseFov = 75;

  private frameId = 0;
  private destroyed = false;
  private renderPaused = false;
  private projectionAccum = 0;
  private lastProjSignature = '';
  private lastLitProgress = -999;
  private flagWaveAccum = 0;
  private lastSpotRefX = 9999;
  private lastSpotRefZ = 9999;
  private lastSpotLampActive = -1;
  private lastShadowSnapX = 9999;
  private lastShadowSnapZ = 9999;
  private sunOffsetX = 95;
  private sunOffsetY = 135;
  private sunOffsetZ = 80;
  private lastTime = performance.now();
  private elapsedTime = 0;
  private viewMode: CameraViewMode = 'isometric';
  private modalOpen = false;

  // Third-person Roblox Camera Rig
  private camYaw = -Math.PI / 2;
  private camPitch = 0.36;
  private camDistance = 12.0;
  private camTargetPos = new THREE.Vector3(
    STARTER_HOUSE.spawnPos.x,
    2.0,
    STARTER_HOUSE.spawnPos.z
  );
  private rightMouseDragging = false;
  private leftMouseDragging = false;
  private leftButtonWasDown = false;
  private hasPointerSample = false;
  private lastPointerPos = { x: 0, y: 0 };
  private pointerDownPos = { x: 0, y: 0 };
  private shiftLock = false;
  private pointerLockActive = false;
  private shoulderRightOffset = 0;
  private cameraShake = 0;

  // Focus / Cutscene Camera states
  private isCameraZoomingToScreen = false;
  private screenZoomPos = new THREE.Vector3();
  private screenZoomTarget = new THREE.Vector3();

  private focusedNpcId: string | null = null;
  private talkingNpcId: string | null = null;
  private npcZoomPos = new THREE.Vector3();
  private npcZoomTarget = new THREE.Vector3();

  private cutsceneActive = false;
  private cutsceneKind: 'wakeup' | 'house' = 'house';
  private cutsceneBuildingId = 0;
  private cutsceneTimer = 0;
  private cutsceneSwapped = false;
  private wormDustCooldown = 0;
  private lastCutsceneBuildingId: number | null = null;

  // Player state (with responsive acceleration & Emotes & Taho boost)
  private playerAvatar: ArticulatedAvatar;
  private playerPos = new THREE.Vector3(
    STARTER_HOUSE.spawnPos.x,
    0,
    STARTER_HOUSE.spawnPos.z
  );
  private playerVelX = 0;
  private playerVelZ = 0;
  private playerVelY = 0;
  private playerYaw = STARTER_HOUSE.spawnYaw;
  private isGrounded = true;
  private walkPhase = 0;
  private squashScaleY = 1;
  private squashScaleXZ = 1;
  private clickTarget: THREE.Vector2 | null = null;
  private clickRing: THREE.Mesh;
  private currentInsideBuildingId: number | null = null;
  private activeEmote: EmoteId | null = null;
  private emoteTime = 0;
  private flashSpeedTimer = 0;
  private hussBounceIndex = -1;
  private hussExplosionFired = false;
  private hussExplosionAutoRun = false;
  private indeumLastBeat = 1;
  private emoteFx!: EmoteFxController;
  private tahoBoostTimer = 0;
  private lastTahoReported = -1;

  // Car + Headlights + Hood Sniper Rifle state
  private carModel!: DriveableCarModel;
  private carInteractable!: InteractableTarget;
  private carState: CarPhysicsState = {
    x: PARKED_CAR_CONFIG.x,
    z: PARKED_CAR_CONFIG.z,
    yaw: PARKED_CAR_CONFIG.yaw,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
  };
  private prevCarSpeed = 0;
  private carBodyPitch = 0;
  private carBodyRoll = 0;
  private isDrivingCar = false;
  private manualHeadlightsOverride: boolean | null = null;
  private lastHeadlightsOn = false;
  private hoodOpenAmount = 0;
  private rifleEquipped = false;
  private isScoped = false;
  private birdsHit = 0;
  private shootCooldown = 0;

  // Interactive Road-Following "Para Po!" Tricycle state
  private tricycleModel!: RideableTricycleModel;
  private tricycleInteractable!: InteractableTarget;
  private tricycleState: CarPhysicsState = {
    x: -44,
    z: 72,
    yaw: Math.PI / 2,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
  };
  private tricycleStatus:
    | 'patrol'
    | 'approaching'
    | 'stopped'
    | 'riding_auto'
    | 'riding_drive' = 'patrol';
  private tricyclePath: Array<{ x: number; z: number }> = [];
  private tricyclePathIdx = 0;
  private tricyclePatrolIdx = 6;
  private tricycleWaitTimer = 0;
  private readonly tricyclePatrolLoop: Array<{ x: number; z: number }> = [
    { x: -96, z: -72 },
    { x: 24, z: -72 },
    { x: 96, z: -72 },
    { x: 96, z: 72 },
    { x: 24, z: 72 },
    { x: -24, z: 72 },
    { x: -96, z: 72 },
  ];

  // Secret Admin Powers State ("JTINSULLEN" & "MAI")
  private localAppearance?: AvatarAppearance;
  private adminRole: AdminRole = null;
  private flyMode = false;
  private speedMultiplier = DEFAULT_WALK_SPEED_MULTIPLIER;
  private carSpeedMultiplier = DEFAULT_CAR_SPEED_MULTIPLIER;
  private jumpMultiplier = 1;
  private noclip = false;
  private avatarScale = 1;
  private adminSparkleAccum = 0;

  // Day/Night Cycle (10 minutes = 600s; World 2 always begins in bright daytime)
  private dayNightProgress = DEFAULT_DAY_START_PROGRESS;
  private freezeTime = false;
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private sunMesh!: THREE.Mesh;
  private moonMesh!: THREE.Mesh;
  private starMat!: THREE.PointsMaterial;
  private streetLampRigs: StreetLampRig[] = [];
  private streetLampSpotPool: Array<{ light: THREE.SpotLight; target: THREE.Object3D }> = [];
  private currentLampActive = 0;
  private townWindowMats: THREE.MeshStandardMaterial[] = [];
  private movingHeadlightMats: THREE.MeshStandardMaterial[] = [];
  private lastDayNightClock = '';

  // Landmarks: Ocean, Giant Flag, Volcano, Waterfall, TNT, Magtataho, Animals, Birds, Pedestrians, Attacker
  private oceanMat!: THREE.MeshStandardMaterial;
  private waterfallMat!: THREE.MeshStandardMaterial;
  private waterfallMistAccum = 0;
  private volcanoLavaMat!: THREE.MeshStandardMaterial;
  private volcanoEruptionTimer = 5.0;
  private tntGroup!: THREE.Group;
  private tntBlinkMat!: THREE.MeshStandardMaterial;
  private tntState: 'ready' | 'armed' | 'cooldown' = 'ready';
  private tntTimer = 0;
  private tntTickSoundAccum = 0;
  private magtatahoAvatar!: ArticulatedAvatar;
  private horseModel!: HorseModel;
  private carabaos: CarabaoModel[] = [];
  private birds: FlyingBirdModel[] = [];
  private pedestrians: TownPedestrianState[] = [];
  private crowdAgentsCache: CrowdPedestrianAgent[] = [];

  // Hostile Red & Black Attacker NPC (20-min auto spawn + manual button)
  private attackerAvatar!: ArticulatedAvatar;
  private attackerActive = false;
  private attackerPos = new THREE.Vector3(78, 0, -78);
  private attackerYaw = 0;
  private attackerWalkPhase = 0;
  private attackerSpawnTimer = ATTACKER_SPAWN_INTERVAL_SEC;
  private attackersDefeated = 0;

  // Pre-allocated VFX Pool (Zero-GC)
  private vfxParticles: VfxParticle[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private tracers: TracerBeam[] = [];
  private riverRipples: Array<{ mesh: THREE.Mesh; speed: number }> = [];
  private flashLight!: THREE.PointLight;
  private flashIntensity = 0;
  private muzzleFlashMesh!: THREE.Mesh;
  private muzzleFlashTimer = 0;

  // Multiplayer remote peers
  private remoteAvatars = new Map<
    string,
    {
      state: RemotePlayerState;
      avatar: ArticulatedAvatar;
      walkPhase: number;
      emoteTime: number;
    }
  >();
  private netBroadcastAccum = 0;

  // Input state (Keyboard, Mouse & Touch Mobile Controls)
  private keysPressed = new Set<string>();
  private mobileMoveForward = 0;
  private mobileMoveRight = 0;
  private mobileFlyVertical = 0;
  private activeTouchPointerId: number | null = null;
  private touchMovedCamera = false;
  private raycaster = new THREE.Raycaster();
  private pointerVec = new THREE.Vector2();

  // Scene collections
  private groundMesh!: THREE.Mesh;
  private smallFlagMesh?: THREE.Mesh;
  private giantFlagMesh?: THREE.Mesh;
  private buildingMeshes: WalkInBuildingMeshes[] = [];
  private obstacles: AABB[] = [];
  private interactables: InteractableTarget[] = [];
  private npcModels: Array<{
    info: NamedNpcInfo;
    avatar: ArticulatedAvatar;
    anchor: THREE.Vector3;
    baseYaw: number;
  }> = [];
  private vehicles: MovingVehicle[] = [];
  private clouds: Array<{ group: THREE.Group; speed: number }> = [];
  private nearestTarget: InteractableTarget | null = null;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: WorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: false,
    });
    this.renderer.setSize(width, height);
    const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches;
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.0 : 1.15)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x5c96e0);
    this.scene.fog = new THREE.FogExp2(0x5c96e0, 0.0014);

    this.camera = new THREE.PerspectiveCamera(75, width / height, 0.4, 650);
    this.camera.position.set(130, 128, 138);

    this.isoControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.isoControls.enableDamping = !this.isSoftwareGl;
    this.isoControls.dampingFactor = 0.08;
    this.isoControls.minDistance = 56;
    this.isoControls.maxDistance = 320;
    this.isoControls.maxPolarAngle = Math.PI * 0.46;
    this.isoControls.minPolarAngle = 0.25;
    this.isoControls.target.set(0, 2, 0);
    this.isoControls.update();

    this.hemiLight = new THREE.HemisphereLight(0xc2e2ff, 0x458b63, 1.12);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff5dc, 1.78);
    this.dirLight.position.set(95, 135, 80);
    this.dirLight.castShadow = !this.isSoftwareGl;
    const shadowMapDim = this.isSoftwareGl ? 512 : 768;
    this.dirLight.shadow.mapSize.set(shadowMapDim, shadowMapDim);
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 260;
    const d = 54;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    const celestial = createCelestialRig();
    this.sunMesh = celestial.sunMesh;
    this.moonMesh = celestial.moonMesh;
    this.starMat = celestial.starMat;
    this.scene.add(this.sunMesh, this.moonMesh, celestial.stars);

    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.tex = createProceduralTextures(maxAniso);

    this.buildFloatingIsland();
    this.buildStarterHouseAndCar();
    this.buildWalkInBuildingsAndInteractables();
    this.buildLandmarksVolcanoTntTahoStable();
    this.buildTownPedestrians();
    this.buildFlyingBirds();
    this.buildVehiclesAndSignposts();
    this.buildSkyClouds();
    this.buildVfxPool();
    this.emoteFx = new EmoteFxController(this.scene);

    // Local Player Avatar (default look; replaced via setLocalAppearance)
    this.playerAvatar = createRobloxAvatar(this.tex, {
      isPlayer: true,
      hasHardHat: true,
      hasBackpack: true,
      scale: 0.94,
    });
    this.playerAvatar.group.position.copy(this.playerPos);
    this.playerAvatar.group.rotation.y = this.playerYaw;
    this.scene.add(this.playerAvatar.group);

    this.clickRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.85, 24),
      new THREE.MeshBasicMaterial({
        color: 0x00e68a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.clickRing.rotation.x = -Math.PI / 2;
    this.clickRing.position.y = 0.08;
    this.clickRing.visible = false;
    this.scene.add(this.clickRing);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.setViewMode('isometric', true);
    this.applyDayNightLighting(computeDayNightState(this.dayNightProgress), true);
    this.scheduleNextTick();
  }

  public setLocalAppearance(appearance: AvatarAppearance, adminRole?: AdminRole) {
    this.localAppearance = appearance;
    if (adminRole !== undefined) {
      this.adminRole = adminRole;
    }
    const pos = this.playerAvatar.group.position.clone();
    const rot = this.playerAvatar.group.rotation.clone();
    const parent = this.playerAvatar.group.parent || this.scene;
    parent.remove(this.playerAvatar.group);

    this.playerAvatar = createRobloxAvatar(this.tex, {
      appearance,
      adminRole: this.adminRole,
      scale: this.isRidingTricycle()
        ? 0.94 / TRICYCLE_WORLD_SCALE
        : this.isDrivingCar
          ? 0.94 / CAR_WORLD_SCALE
          : 0.94 * this.avatarScale,
    });
    this.playerAvatar.tahoCupMesh.visible = this.tahoBoostTimer > 0;
    this.playerAvatar.equippedRifleGroup.visible =
      this.rifleEquipped && !this.isDrivingCar && !this.isRidingTricycle();
    this.playerAvatar.group.position.copy(pos);
    this.playerAvatar.group.rotation.copy(rot);
    parent.add(this.playerAvatar.group);
  }

  public setAdminRole(role: AdminRole) {
    if (role === this.adminRole) return;
    this.adminRole = role;
    if (role === null) {
      this.flyMode = false;
      this.speedMultiplier = DEFAULT_WALK_SPEED_MULTIPLIER;
      this.carSpeedMultiplier = DEFAULT_CAR_SPEED_MULTIPLIER;
      this.jumpMultiplier = 1;
      this.noclip = false;
      this.avatarScale = 1;
    }
    if (this.localAppearance) {
      this.setLocalAppearance(this.localAppearance, role);
    }
  }

  public setAdminPowerState(cfg: Partial<AdminPowerConfig>) {
    if (cfg.flyMode !== undefined) {
      this.flyMode = cfg.flyMode;
      if (this.flyMode) {
        this.isGrounded = false;
        this.playerVelY = 0;
      }
      this.callbacks.onFlyModeChange?.(this.flyMode);
    }
    if (cfg.speedMultiplier !== undefined) {
      this.speedMultiplier = cfg.speedMultiplier;
    }
    if (cfg.carSpeedMultiplier !== undefined) {
      this.carSpeedMultiplier = cfg.carSpeedMultiplier;
    }
    if (cfg.jumpMultiplier !== undefined) {
      this.jumpMultiplier = cfg.jumpMultiplier;
    }
    if (cfg.noclip !== undefined) {
      this.noclip = cfg.noclip;
    }
    if (cfg.avatarScale !== undefined) {
      this.avatarScale = cfg.avatarScale;
      if (!this.isDrivingCar && !this.isRidingTricycle()) {
        this.playerAvatar.group.scale.setScalar(0.94 * this.avatarScale);
        if (this.avatarScale > 1.35 && this.currentInsideBuildingId !== null) {
          const b =
            this.currentInsideBuildingId === 0
              ? STARTER_HOUSE
              : BUILDINGS.find((item) => item.id === this.currentInsideBuildingId);
          if (b) {
            this.playerPos.set(b.spawnPos.x, 0, b.spawnPos.z);
            this.playerYaw = b.spawnYaw;
            this.camYaw = b.spawnYaw;
            this.playerAvatar.group.position.copy(this.playerPos);
            this.playerAvatar.group.rotation.y = this.playerYaw;
            this.currentInsideBuildingId = null;
            this.buildingMeshes.forEach((bm) => {
              bm.roofGroup.visible = true;
            });
          }
        }
        this.camTargetPos.set(
          this.playerPos.x,
          this.playerPos.y + 2.1 * this.avatarScale,
          this.playerPos.z
        );
        this.snapExploreCamera();
      }
    }
    this.renderImmediate();
  }

  public teleportToPoint(x: number, y: number, z: number, yaw = 0) {
    if (this.isDrivingCar) this.exitCar();
    if (this.isRidingTricycle()) this.exitTricycle();
    this.setScoped(false);
    this.setEmote(null);
    this.playerPos.set(x, y, z);
    this.playerVelX = 0;
    this.playerVelY = 0;
    this.playerVelZ = 0;
    this.isGrounded = y <= 0.05;
    this.playerYaw = yaw;
    this.camYaw = yaw;
    this.clickTarget = null;
    this.clickRing.visible = false;
    this.playerAvatar.group.visible = true;
    this.playerAvatar.group.position.copy(this.playerPos);
    this.playerAvatar.group.rotation.y = this.playerYaw;
    this.setViewMode('explore', true);
    robloxAudio.playTeleport();
  }

  public teleportToPeer(peerId: string): boolean {
    const entry = this.remoteAvatars.get(peerId);
    if (!entry) return false;
    this.teleportToPoint(
      entry.avatar.group.position.x + 2.5,
      entry.avatar.group.position.y,
      entry.avatar.group.position.z + 2.5,
      entry.state.yaw
    );
    return true;
  }

  public triggerVolcanoEruption() {
    this.volcanoEruptionTimer = VOLCANO_CONFIG.eruptionIntervalSec;
    this.triggerExplosionFx(
      VOLCANO_CONFIG.x,
      VOLCANO_CONFIG.height + 1.0,
      VOLCANO_CONFIG.z,
      1.85,
      true
    );
  }

  private syncAttackerHudState() {
    const anyPedAttacker = this.pedestrians.some((p) => p.mode === 'attacker');
    this.callbacks.onAttackerStateChange?.(
      this.attackerActive || anyPedAttacker,
      this.attackersDefeated
    );
  }

  public spawnAttackerNow() {
    const angle = Math.random() * Math.PI * 2;
    const dist = 34;
    const rawX = Math.max(-110, Math.min(110, this.playerPos.x + Math.cos(angle) * dist));
    const rawZ = Math.max(-110, Math.min(110, this.playerPos.z + Math.sin(angle) * dist));
    this.attackerPos.set(rawX, 0, rawZ);
    this.attackerActive = true;
    this.attackerSpawnTimer = ATTACKER_SPAWN_INTERVAL_SEC;
    this.attackerAvatar.group.position.copy(this.attackerPos);
    this.attackerAvatar.group.visible = true;
    this.spawnShockwave(rawX, 0.3, rawZ, 7, 0xef4444);
    robloxAudio.playExplosion(0.45);
    this.syncAttackerHudState();
    this.renderImmediate();
  }

  public applyAdminSmiteFling() {
    if (this.isDrivingCar) this.exitCar();
    if (this.isRidingTricycle()) this.exitTricycle();
    this.flyMode = false;
    this.callbacks.onFlyModeChange?.(false);
    this.isGrounded = false;
    this.playerVelY = 34;
    this.playerVelX = (Math.random() - 0.5) * 18;
    this.playerVelZ = (Math.random() - 0.5) * 18;
    this.triggerExplosionFx(this.playerPos.x, this.playerPos.y + 1, this.playerPos.z, 0.85, false);
    robloxAudio.playOof();
  }

  public setSyncedClockState(progress: number, freeze: boolean) {
    this.dayNightProgress = ((progress % 1) + 1) % 1;
    this.freezeTime = freeze;
    this.applyDayNightLighting(computeDayNightState(this.dayNightProgress), true);
  }

  private buildFloatingIsland() {
    // Endless Ocean Horizon Plane surrounding the entire island + Hundred Islands archipelago
    this.oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      map: this.tex.waterTexture,
      roughness: 0.18,
      metalness: 0.16,
    });
    const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(1050, 1050), this.oceanMat);
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.y = -7.8;
    oceanMesh.receiveShadow = false;
    this.scene.add(oceanMesh);
    freezeObjectMatrices(oceanMesh);

    const hundredIslands = createHundredIslands(this.tex);
    this.scene.add(hundredIslands);
    mergeStaticGroupByMaterial(hundredIslands);
    freezeObjectMatrices(hundredIslands);

    // Expanded 260 x 260 Barangay Bacao island baseplate
    const topGeo = new THREE.BoxGeometry(260, 1.6, 260);
    const topMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.tex.grassTile,
      roughness: 0.72,
      metalness: 0.02,
    });
    this.groundMesh = new THREE.Mesh(topGeo, topMat);
    this.groundMesh.position.y = -0.8;
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);
    freezeObjectMatrices(this.groundMesh);

    const soilLayer = new THREE.Mesh(
      new THREE.BoxGeometry(254, 5.5, 254),
      new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.9 })
    );
    soilLayer.position.y = -4.35;
    this.scene.add(soilLayer);
    freezeObjectMatrices(soilLayer);

    const rockBase = new THREE.Mesh(
      new THREE.CylinderGeometry(148, 62, 22, 4),
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.88,
        flatShading: true,
      })
    );
    rockBase.rotation.y = Math.PI / 4;
    rockBase.position.y = -18.0;
    this.scene.add(rockBase);
    freezeObjectMatrices(rockBase);

    // Scenic Mountain backdrop at North edge feeding the river
    const mtnMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.85,
      flatShading: true,
    });
    const mtnCapMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.8,
      flatShading: true,
    });
    const mtnGeos: THREE.BufferGeometry[] = [];
    const mtnCapGeos: THREE.BufferGeometry[] = [];
    [
      [-22, 11.5, -114, 15, 24],
      [0, 15.0, -116, 18, 31],
      [22, 11.0, -114, 14, 22],
    ].forEach(([mx, my, mz, r, h]) => {
      const cg = new THREE.ConeGeometry(r, h, 6);
      cg.translate(mx, my, mz);
      mtnGeos.push(cg);

      const capG = new THREE.ConeGeometry(r * 0.42, h * 0.35, 6);
      capG.translate(mx, my + h * 0.33, mz);
      mtnCapGeos.push(capG);
    });
    const mtnMerged = mergePlacedGeometries(mtnGeos, mtnMat);
    if (mtnMerged) this.scene.add(mtnMerged);
    const mtnCapMerged = mergePlacedGeometries(mtnCapGeos, mtnCapMat);
    if (mtnCapMerged) this.scene.add(mtnCapMerged);

    // River channel running North to South across the 260m island
    const riverBed = new THREE.Mesh(
      new THREE.BoxGeometry(10.4, 0.14, 260),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
    );
    riverBed.position.set(0, 0.02, 0);
    this.scene.add(riverBed);
    freezeObjectMatrices(riverBed);

    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(10.0, 259.6),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.tex.waterTexture,
        roughness: 0.14,
        metalness: 0.12,
        transparent: true,
        opacity: 0.92,
      })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0, 0.14, 0);
    this.scene.add(waterMesh);
    freezeObjectMatrices(waterMesh);

    // Wide two-lane studded asphalt avenues + Sidewalk Aprons (merged into single draw calls)
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.tex.asphaltRoad,
      roughness: 0.78,
      metalness: 0.05,
    });
    const roadGeos: THREE.BufferGeometry[] = [];
    const makeRoad = (w: number, l: number, x: number, z: number, rotY = 0) => {
      const g = new THREE.BoxGeometry(w, 0.1, l);
      if (rotY !== 0) g.rotateY(rotY);
      g.translate(x, 0.05, z);
      roadGeos.push(g);
    };

    // Widened ~2x two-lane studded asphalt avenues (crossing widened bridges at Z = -72, 0, +72)
    makeRoad(16.0, 206, 0, -72, Math.PI / 2);
    makeRoad(16.0, 206, 0, 0, Math.PI / 2);
    makeRoad(16.0, 206, 0, 72, Math.PI / 2);

    // North-South outer loop X = ±96 (16m) and inner town boulevards X = ±24 (14m)
    makeRoad(16.0, 162, -96, 0);
    makeRoad(16.0, 162, 96, 0);
    makeRoad(14.0, 162, -24, 0);
    makeRoad(14.0, 162, 24, 0);
    const mergedRoads = mergePlacedGeometries(roadGeos, roadMat, { receiveShadow: true });
    if (mergedRoads) this.scene.add(mergedRoads);

    // Raised Concrete Sidewalks with curbs cleanly bordering every road & plaza (batched to 2 draw calls)
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      map: this.tex.sidewalkTile,
      bumpMap: this.tex.studBump,
      bumpScale: 0.02,
      roughness: 0.78,
      metalness: 0.04,
    });
    const curbTrimMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.85,
    });
    const sidewalkSlabGeos: THREE.BufferGeometry[] = [];
    const sidewalkTrimGeos: THREE.BufferGeometry[] = [];
    TOWN_SIDEWALK_RECTS.forEach((sw) => {
      const w = sw.maxX - sw.minX;
      const d = sw.maxZ - sw.minZ;
      const cx = (sw.minX + sw.maxX) / 2;
      const cz = (sw.minZ + sw.maxZ) / 2;
      const slabGeo = new THREE.BoxGeometry(w, 0.22, d);
      slabGeo.translate(cx, 0.11, cz);
      sidewalkSlabGeos.push(slabGeo);

      const trimGeo = new THREE.BoxGeometry(w + 0.16, 0.08, d + 0.16);
      trimGeo.translate(cx, 0.04, cz);
      sidewalkTrimGeos.push(trimGeo);
    });
    const mergedSidewalks = mergePlacedGeometries(sidewalkSlabGeos, sidewalkMat, { receiveShadow: true });
    if (mergedSidewalks) this.scene.add(mergedSidewalks);
    const mergedCurbs = mergePlacedGeometries(sidewalkTrimGeos, curbTrimMat, { receiveShadow: true });
    if (mergedCurbs) this.scene.add(mergedCurbs);

    // Painted White Zebra Crosswalks batched into 1 single Mesh!
    const crosswalkMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.62,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const crosswalkGeos: THREE.BufferGeometry[] = [];
    TOWN_CROSSWALK_RECTS.forEach((cw) => {
      const w = cw.maxX - cw.minX;
      const d = cw.maxZ - cw.minZ;
      const cx = (cw.minX + cw.maxX) / 2;
      const cz = (cw.minZ + cw.maxZ) / 2;
      if (w >= d) {
        const stripeCount = Math.max(3, Math.floor((w - 1.2) / 2.2));
        const stepX = (w - 1.4) / stripeCount;
        for (let s = 0; s < stripeCount; s++) {
          const sx = cw.minX + 0.7 + (s + 0.5) * stepX;
          const g = new THREE.BoxGeometry(0.95, 0.015, d - 0.35);
          g.translate(sx, 0.108, cz);
          crosswalkGeos.push(g);
        }
      } else {
        const stripeCount = Math.max(3, Math.floor((d - 1.2) / 2.2));
        const stepZ = (d - 1.4) / stripeCount;
        for (let s = 0; s < stripeCount; s++) {
          const sz = cw.minZ + 0.7 + (s + 0.5) * stepZ;
          const g = new THREE.BoxGeometry(w - 0.35, 0.015, 0.95);
          g.translate(cx, 0.108, sz);
          crosswalkGeos.push(g);
        }
      }
    });
    const mergedCrosswalks = mergePlacedGeometries(crosswalkGeos, crosswalkMat, { receiveShadow: true });
    if (mergedCrosswalks) this.scene.add(mergedCrosswalks);
  }

  private addObstacle(
    cx: number,
    cz: number,
    hw: number,
    hd: number,
    label?: string
  ) {
    this.obstacles.push({
      minX: cx - hw,
      maxX: cx + hw,
      minZ: cz - hd,
      maxZ: cz + hd,
      label,
    });
  }

  private buildStarterHouseAndCar() {
    const starterBuilt = createWalkInBuilding(this.tex, STARTER_HOUSE, {
      wall: 0xfef2f2,
      trim: 0xdc2626,
      roof: 0xb91c1c,
      floor: 0xfef3c7,
    });
    this.scene.add(starterBuilt.group);
    this.buildingMeshes.push(starterBuilt);
    this.obstacles.push(...createWalkInBuildingWalls(STARTER_HOUSE));

    const props = createStarterHouseProps(
      this.tex,
      STARTER_HOUSE.center.x,
      STARTER_HOUSE.center.z
    );
    this.scene.add(props);
    this.addObstacle(
      STARTER_HOUSE.center.x - 5.4,
      STARTER_HOUSE.center.z + 4.4,
      2.0,
      1.4,
      'Starter Bed'
    );
    this.addObstacle(
      STARTER_HOUSE.center.x + 5.2,
      STARTER_HOUSE.center.z + 4.4,
      1.8,
      1.0,
      'Starter Desk'
    );

    // Driveable Roblox Car with Hinged Sniper Hood & Real Headlights
    this.carModel = createDriveableCar(this.tex);
    this.carModel.group.position.set(
      this.carState.x,
      PARKED_CAR_CONFIG.y,
      this.carState.z
    );
    this.carModel.group.rotation.y = this.carState.yaw;
    this.scene.add(this.carModel.group);

    this.carInteractable = {
      id: PARKED_CAR_CONFIG.id,
      kind: 'car',
      buildingId: 0,
      promptText: PARKED_CAR_CONFIG.promptText,
      x: this.carState.x,
      y: 2.4,
      z: this.carState.z,
    };
    this.interactables.push(this.carInteractable);
  }

  private buildWalkInBuildingsAndInteractables() {
    // River collision barriers leaving widened 18m bridges at Z = -72, Z = 0, Z = +72 cleanly open
    const riverSegments = [
      { cz: -105.5, hd: 22.0 },
      { cz: -36.0, hd: 25.0 },
      { cz: 36.0, hd: 25.0 },
      { cz: 105.5, hd: 22.0 },
    ];
    riverSegments.forEach((seg, idx) => {
      this.addObstacle(0, seg.cz, 5.2, seg.hd, `River Seg ${idx}`);
    });

    // Giant Waving Philippine Flag Monument on Central Plaza Esplanade (0, 0)
    const giantFlag = createGiantFlagpole(this.tex);
    this.giantFlagMesh = giantFlag.flagMesh;
    this.scene.add(giantFlag.group);
    this.addObstacle(0, 0, 3.6, 3.6, 'Giant Flagpole Pedestal');

    const breakwater = createBreakwaterSite(this.tex);
    this.scene.add(breakwater);
    mergeStaticGroupByMaterial(breakwater);
    freezeObjectMatrices(breakwater);

    const palettes = [
      { wall: 0xfef3c7, trim: 0x2563eb, roof: 0xdc2626, floor: 0xf1f5f9 },
      { wall: 0xe0f2fe, trim: 0x0284c7, roof: 0x1d4ed8, floor: 0xf8fafc },
      { wall: 0xd1fae5, trim: 0x059669, roof: 0x047857, floor: 0xf1f5f9 },
      { wall: 0xf3e8ff, trim: 0x9333ea, roof: 0x7e22ce, floor: 0xf8fafc },
    ];

    BUILDINGS.forEach((b, idx) => {
      const built = createWalkInBuilding(this.tex, b, palettes[idx]);
      this.scene.add(built.group);
      this.buildingMeshes.push(built);
      if (built.flagMesh) this.smallFlagMesh = built.flagMesh;

      const walls = createWalkInBuildingWalls(b);
      this.obstacles.push(...walls);
    });

    // Building 4 Interior Breakwater Scale Model Table
    const scaleModel = createBreakwaterScaleModel(this.tex);
    scaleModel.position.set(56, 0.14, 38.0);
    this.scene.add(scaleModel);
    mergeStaticGroupByMaterial(scaleModel);
    freezeObjectMatrices(scaleModel);
    this.addObstacle(56, 38.0, 2.2, 1.4, 'Breakwater Scale Model');

    // PowerPoint Presentation Screens inside Buildings 1-4
    Object.values(POWERPOINT_DECKS).forEach((deck) => {
      const { group: pptGroup } = createPowerPointScreen(this.tex, deck);
      this.scene.add(pptGroup);
      freezeObjectMatrices(pptGroup);

      this.interactables.push({
        id: deck.id,
        kind: 'powerpoint',
        buildingId: deck.buildingId,
        deckId: deck.id,
        promptText: `Press E to View PowerPoint (${deck.shortLabel})`,
        x: deck.screenPos.x,
        y: deck.screenPos.y,
        z: deck.screenPos.z,
      });
    });

    // 4 Named Scholar / Author Roblox NPCs inside Buildings 2, 3, and 4
    NAMED_NPCS.forEach((npc) => {
      const av = createNamedScholarNpc(this.tex, npc);
      av.group.userData.npcId = npc.id;
      av.group.traverse((obj) => {
        obj.userData.npcId = npc.id;
      });
      this.scene.add(av.group);

      this.npcModels.push({
        info: npc,
        avatar: av,
        anchor: new THREE.Vector3(npc.pos.x, 3.35, npc.pos.z),
        baseYaw: npc.pos.rotY,
      });

      this.interactables.push({
        id: npc.id,
        kind: 'npc',
        buildingId: npc.buildingId,
        npcId: npc.id,
        promptText: npc.promptText,
        x: npc.pos.x,
        y: 2.0,
        z: npc.pos.z,
      });
    });

    // Extra Town Buildings: Palengke, Covered Basketball Court, Chapel, Health Clinic, Townhouses, 4 Sari-Sari Stores
    const palengke = createPalengke(this.tex);
    palengke.position.set(-56, 0, -94);
    this.scene.add(palengke);
    mergeStaticGroupByMaterial(palengke);
    freezeObjectMatrices(palengke);
    this.addObstacle(-56, -94, 9.2, 6.8, 'Palengke');

    const court = createCoveredBasketballCourt(this.tex);
    court.position.set(56, 0, -94);
    this.scene.add(court);
    mergeStaticGroupByMaterial(court);
    freezeObjectMatrices(court);
    this.addObstacle(56, -94, 9.2, 6.2, 'Basketball Court');

    const chapel = createChapel(this.tex);
    chapel.group.position.set(-56, 0, -18);
    this.scene.add(chapel.group);
    mergeStaticGroupByMaterial(chapel.group);
    freezeObjectMatrices(chapel.group);
    this.townWindowMats.push(...chapel.windowMats);
    this.addObstacle(-56, -18, 5.2, 6.6, 'Barangay Chapel');

    const clinic = createHealthClinic(this.tex);
    clinic.group.position.set(56, 0, -18);
    this.scene.add(clinic.group);
    mergeStaticGroupByMaterial(clinic.group);
    freezeObjectMatrices(clinic.group);
    this.townWindowMats.push(...clinic.windowMats);
    this.addObstacle(56, -18, 6.2, 4.8, 'Health Clinic');

    const th1 = createTownhouse(this.tex, 0xfef3c7, 0xea580c);
    th1.group.position.set(-80, 0, 14);
    this.scene.add(th1.group);
    mergeStaticGroupByMaterial(th1.group);
    freezeObjectMatrices(th1.group);
    this.townWindowMats.push(...th1.windowMats);
    this.addObstacle(-80, 14, 4.8, 4.2, 'Townhouse W');

    const th2 = createTownhouse(this.tex, 0xe0f2fe, 0x0284c7);
    th2.group.position.set(80, 0, -14);
    th2.group.rotation.y = Math.PI;
    this.scene.add(th2.group);
    mergeStaticGroupByMaterial(th2.group);
    freezeObjectMatrices(th2.group);
    this.townWindowMats.push(...th2.windowMats);
    this.addObstacle(80, -14, 4.8, 4.2, 'Townhouse E');

    // 4 Corner Sari-Sari Stores placed cleanly off widened asphalt lanes
    [
      { x: -35.5, z: -60.5, rotY: 0, color: 0xef4444 },
      { x: 35.5, z: -60.5, rotY: 0, color: 0x0284c7 },
      { x: -35.5, z: 60.5, rotY: Math.PI, color: 0xf59e0b },
      { x: 35.5, z: 11.5, rotY: Math.PI, color: 0x10b981 },
    ].forEach((ss) => {
      const store = createSariSariStore(this.tex, ss.color);
      store.position.set(ss.x, 0, ss.z);
      store.rotation.y = ss.rotY;
      this.scene.add(store);
      mergeStaticGroupByMaterial(store);
      freezeObjectMatrices(store);
      this.addObstacle(ss.x, ss.z, 2.7, 2.3, 'Sari-Sari Store');
    });

    // Widened Welcome to Barangay Bacao Highway Arch spanning 16m South Ave cleanly
    const welcomeArch = createWelcomeArch(this.tex);
    welcomeArch.position.set(-38, 0, 72);
    welcomeArch.rotation.y = Math.PI / 2;
    this.scene.add(welcomeArch);
    mergeStaticGroupByMaterial(welcomeArch);
    freezeObjectMatrices(welcomeArch);
    this.addObstacle(-38, 62.4, 1.1, 1.1, 'Welcome Arch North');
    this.addObstacle(-38, 81.6, 1.1, 1.1, 'Welcome Arch South');

    // Colorful overhead Fiesta Banderitas crisscrossing main town streets (merged per ribbon!)
    [
      { x: -24, y: 8.2, z: -42, rotY: 0, len: 24 },
      { x: 24, y: 8.2, z: -42, rotY: 0, len: 24 },
      { x: -24, y: 8.2, z: 42, rotY: 0, len: 24 },
      { x: 24, y: 8.2, z: 42, rotY: 0, len: 24 },
      { x: 0, y: 8.4, z: -26, rotY: Math.PI / 2, len: 28 },
      { x: 0, y: 8.4, z: 26, rotY: Math.PI / 2, len: 28 },
    ].forEach((fb) => {
      const bunting = createFiestaBanderitas(fb.len);
      bunting.position.set(fb.x, fb.y, fb.z);
      bunting.rotation.y = fb.rotY;
      this.scene.add(bunting);
      mergeStaticGroupByMaterial(bunting);
      freezeObjectMatrices(bunting);
    });

    // Lush Trees, Tropical Palms & Fruit-Bearing Mango Trees (merged per tree!)
    const treeSpots = [
      [-108, -96], [-108, -36], [-108, 36], [-108, 96],
      [108, -96], [108, -36], [108, 36], [108, 96],
      [-38, -94], [38, -94], [-38, 94], [38, 94],
      [-12.5, -36], [12.5, -36], [-12.5, 36], [12.5, 36],
      [-80, -18], [80, 18], [-13.5, 84], [13.5, -84],
      [-74, 108], [32, 108], [-32, -108], [32, -108],
    ];
    treeSpots.forEach(([tx, tz], idx) => {
      const mod = idx % 3;
      const tree =
        mod === 1
          ? createPalmTree(this.tex, 1.08 + (idx % 2) * 0.14)
          : mod === 2
            ? createMangoTree(this.tex, 1.15 + (idx % 2) * 0.12)
            : createRobloxTree(this.tex, 1.12 + (idx % 3) * 0.15);
      tree.position.set(tx, 0, tz);
      tree.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.castShadow = false;
      });
      this.scene.add(tree);
      mergeStaticGroupByMaterial(tree);
      freezeObjectMatrices(tree);
      this.addObstacle(tx, tz, 0.95, 0.95, 'Tree');
    });

    // Real Working Night Streetlamps set cleanly behind sidewalk curbs, projecting golden cones & pools onto roads/sidewalks
    const lampSpots: Array<[number, number, number]> = [
      [-15.2, -61.5, 0], [15.2, -61.5, Math.PI],
      [-15.2, -10.5, 0], [15.2, -10.5, Math.PI],
      [-15.2, 61.5, 0], [15.2, 61.5, Math.PI],
      [-64, -82.0, -Math.PI / 2], [64, -82.0, -Math.PI / 2],
      [-64, 62.0, Math.PI / 2], [64, 62.0, Math.PI / 2],
      [-85.5, 22, 0], [85.5, 22, Math.PI],
      [-83.5, 83.4, Math.PI / 2], [-46, 83.4, Math.PI / 2],
      [46, 83.4, Math.PI / 2], [-46, -83.4, -Math.PI / 2],
    ];
    lampSpots.forEach(([lx, lz, rotY]) => {
      const lamp = createStreetLamp(this.tex);
      lamp.group.position.set(lx, 0, lz);
      lamp.group.rotation.y = rotY;
      lamp.worldSpotX = lx + Math.cos(rotY) * 0.92;
      lamp.worldSpotZ = lz - Math.sin(rotY) * 0.92;
      this.scene.add(lamp.group);
      freezeObjectMatrices(lamp.group);
      this.streetLampRigs.push(lamp);
      this.addObstacle(lx, lz, 0.45, 0.45, 'StreetLamp');
    });

    // Single pooled downward Three.js SpotLight snapped dynamically to the closest streetlamp at dusk/night
    const spotPoolCount = 1;
    for (let i = 0; i < spotPoolCount; i++) {
      const light = new THREE.SpotLight(0xffdf9e, 0, 52, Math.PI / 2.25, 0.72, 1.15);
      light.castShadow = false;
      const target = new THREE.Object3D();
      this.scene.add(target);
      light.target = target;
      this.scene.add(light);
      this.streetLampSpotPool.push({ light, target });
    }

    // Park Benches & Market Stalls (set back outside sidewalk/road buffers)
    const benchSpots: Array<[number, number, number]> = [
      [-13.5, -14, -Math.PI / 2],
      [13.5, 14, Math.PI / 2],
      [-34, 82.5, 0],
      [34, -84, Math.PI],
    ];
    benchSpots.forEach(([bx, bz, rotY]) => {
      const bench = createParkBench(this.tex);
      bench.position.set(bx, 0, bz);
      bench.rotation.y = rotY;
      bench.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.castShadow = false;
      });
      this.scene.add(bench);
      mergeStaticGroupByMaterial(bench);
      freezeObjectMatrices(bench);
      this.addObstacle(bx, bz, 1.2, 0.65, 'Bench');
    });

    const stallConfigs = [
      { x: -34, z: -14, rotY: 0, color: 0xef4444 },
      { x: 34, z: 14, rotY: Math.PI, color: 0x0284c7 },
      { x: 34, z: -14, rotY: Math.PI, color: 0xf59e0b },
    ];
    stallConfigs.forEach((sc) => {
      const stall = createMarketStall(this.tex, sc.color);
      stall.position.set(sc.x, 0, sc.z);
      stall.rotation.y = sc.rotY;
      stall.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.castShadow = false;
      });
      this.scene.add(stall);
      mergeStaticGroupByMaterial(stall);
      freezeObjectMatrices(stall);
      this.addObstacle(sc.x, sc.z, 2.0, 1.1, 'MarketStall');
    });
  }

  private buildLandmarksVolcanoTntTahoStable() {
    // 1. Massive Constantly Erupting Mayon Volcano (8s interval) at NW corner
    const volcano = createVolcano(
      this.tex,
      VOLCANO_CONFIG.baseRadius,
      VOLCANO_CONFIG.height
    );
    volcano.group.position.set(VOLCANO_CONFIG.x, 0, VOLCANO_CONFIG.z);
    this.volcanoLavaMat = volcano.lavaMat;
    this.scene.add(volcano.group);
    mergeStaticGroupByMaterial(volcano.group);
    freezeObjectMatrices(volcano.group);
    this.addObstacle(
      VOLCANO_CONFIG.x,
      VOLCANO_CONFIG.z,
      VOLCANO_CONFIG.baseRadius * 0.85,
      VOLCANO_CONFIG.baseRadius * 0.85,
      'Volcano'
    );

    // 2. Philippine Natural & Cultural Landmarks
    // Cascading Mountain Waterfall at North River Source
    const falls = createWaterfallWithPool(this.tex);
    falls.group.position.set(0, 0, -102);
    this.waterfallMat = falls.cascadeMat;
    this.scene.add(falls.group);
    mergeStaticGroupByMaterial(falls.group);
    freezeObjectMatrices(falls.group);
    this.addObstacle(0, -104, 10, 4.5, 'WaterfallCliff');

    // Puerto Princesa Underground River Limestone Karst Cave (East Mid-North)
    const karst = createUndergroundRiverKarst(this.tex);
    karst.position.set(112, 0, -48);
    karst.rotation.y = -Math.PI / 2;
    this.scene.add(karst);
    mergeStaticGroupByMaterial(karst);
    freezeObjectMatrices(karst);
    this.addObstacle(112, -48, 6.5, 9.5, 'UndergroundRiver');

    // Chocolate Hills (NE corner)
    const choco = createChocolateHills(this.tex);
    choco.position.set(102, 0, -102);
    this.scene.add(choco);
    mergeStaticGroupByMaterial(choco);
    freezeObjectMatrices(choco);
    this.addObstacle(102, -102, 16, 12, 'ChocolateHills');

    // Banaue Rice Terraces (SE corner)
    const banaue = createBanaueRiceTerraces(this.tex);
    banaue.position.set(104, 0, 96);
    this.scene.add(banaue);
    mergeStaticGroupByMaterial(banaue);
    freezeObjectMatrices(banaue);
    this.addObstacle(104, 96, 12, 10, 'BanaueTerraces');

    // Vigan Heritage Houses (West Heritage District)
    [-16, 16].forEach((vz) => {
      const vh = createViganHeritageHouse(this.tex);
      vh.group.position.set(-112, 0, vz);
      vh.group.rotation.y = Math.PI / 2;
      this.scene.add(vh.group);
      mergeStaticGroupByMaterial(vh.group);
      freezeObjectMatrices(vh.group);
      this.townWindowMats.push(...vh.windowMats);
      this.addObstacle(-112, vz, 4.8, 5.6, 'ViganHeritage');
    });

    // Intramuros Stone Fortress Gate spanning widened East Main Avenue (walkable/driveable!)
    const intra = createIntramurosGate(this.tex);
    intra.position.set(78, 0, 0);
    intra.rotation.y = Math.PI / 2;
    this.scene.add(intra);
    freezeObjectMatrices(intra);
    this.addObstacle(78, -12.2, 3.2, 3.2, 'IntramurosN');
    this.addObstacle(78, 12.2, 3.2, 3.2, 'IntramurosS');

    // Jose Rizal Monument beside Central Esplanade (clear of Center Ave & Inner Blvd)
    const rizal = createRizalMonument(this.tex);
    rizal.position.set(11.5, 0, -18.5);
    this.scene.add(rizal);
    freezeObjectMatrices(rizal);
    this.addObstacle(11.5, -18.5, 4.0, 4.0, 'RizalMonument');

    // 3. SE Agricultural Rice Fields + Wooden Horse Stable + Grazing Carabaos
    const palayan = createRiceFieldsAndNipa(this.tex);
    palayan.position.set(48, 0, 96);
    palayan.scale.setScalar(1.45);
    this.scene.add(palayan);
    freezeObjectMatrices(palayan);

    const stableBuilt = createHorseAndStable(this.tex);
    stableBuilt.group.position.set(HORSE_STABLE_CONFIG.x, 0, HORSE_STABLE_CONFIG.z);
    stableBuilt.group.rotation.y = HORSE_STABLE_CONFIG.yaw;
    this.horseModel = stableBuilt.horse;
    this.scene.add(stableBuilt.group);
    this.addObstacle(HORSE_STABLE_CONFIG.x, HORSE_STABLE_CONFIG.z, 4.6, 3.8, 'HorseStable');

    // 4 Blocky Roblox Carabaos patrolling pastures & rice fields
    [
      { cx: 46, cz: 94, r: 8.5, ang: 0.4, spd: 0.24 },
      { cx: 64, cz: 108, r: 6.5, ang: 2.1, spd: -0.21 },
      { cx: -74, cz: -84, r: 7.0, ang: 1.0, spd: 0.2 },
      { cx: 82, cz: 62, r: 6.0, ang: 3.4, spd: 0.22 },
    ].forEach((c) => {
      const cb = createCarabao(this.tex, c.cx, c.cz, c.r, c.ang, c.spd);
      this.carabaos.push(cb);
      this.scene.add(cb.group);
    });

    // 4. Interactive Magtataho Vendor calling "Tahooo!"
    this.magtatahoAvatar = createMagtatahoVendor(this.tex);
    this.magtatahoAvatar.group.position.set(MAGTATAHO_CONFIG.x, 0, MAGTATAHO_CONFIG.z);
    this.magtatahoAvatar.group.rotation.y = MAGTATAHO_CONFIG.yaw;
    this.scene.add(this.magtatahoAvatar.group);
    this.addObstacle(MAGTATAHO_CONFIG.x, MAGTATAHO_CONFIG.z, 0.75, 0.75, 'Magtataho');
    this.interactables.push({
      id: MAGTATAHO_CONFIG.id,
      kind: 'magtataho',
      buildingId: 0,
      promptText: MAGTATAHO_CONFIG.promptText,
      x: MAGTATAHO_CONFIG.x,
      y: 2.2,
      z: MAGTATAHO_CONFIG.z,
    });

    // 5. Interactive Classic Roblox TNT / Timebomb
    const tntBuilt = createRobloxTntBomb(this.tex);
    this.tntGroup = tntBuilt.group;
    this.tntBlinkMat = tntBuilt.blinkMat;
    this.tntGroup.position.set(TNT_BOMB_CONFIG.x, 0, TNT_BOMB_CONFIG.z);
    this.scene.add(this.tntGroup);
    this.addObstacle(TNT_BOMB_CONFIG.x, TNT_BOMB_CONFIG.z, 1.3, 1.3, 'TNT');
    this.interactables.push({
      id: TNT_BOMB_CONFIG.id,
      kind: 'tnt',
      buildingId: 0,
      promptText: TNT_BOMB_CONFIG.promptText,
      x: TNT_BOMB_CONFIG.x,
      y: 2.2,
      z: TNT_BOMB_CONFIG.z,
    });

    // 6. Red & Black Hostile Attacker NPC (hidden until spawned manually or every 20 mins)
    this.attackerAvatar = createAttackerNpc(this.tex);
    this.attackerAvatar.group.visible = false;
    this.scene.add(this.attackerAvatar.group);
  }

  private buildTownPedestrians() {
    const routes = createTownPedestrianRoutes(30);
    routes.forEach((cfg) => {
      const av = createRobloxAvatar(this.tex, {
        shirtColor: cfg.shirtColor,
        pantsColor: cfg.pantsColor,
        skinColor: cfg.skinColor,
        hatColor: cfg.hatColor,
        hatStyle: cfg.id % 4 === 0 ? 'cap' : cfg.id % 4 === 1 ? 'beanie' : cfg.id % 4 === 2 ? 'spiky' : 'none',
        hasGlasses: cfg.id % 5 === 0,
        scale: 0.9,
        castShadows: false,
      });
      const start = cfg.spawnPos ?? cfg.waypoints[0];
      const nextWp = cfg.waypoints[cfg.initialWpIdx % cfg.waypoints.length];
      const initYaw = Math.atan2(-(nextWp.x - start.x), -(nextWp.z - start.z));
      const groundY = getSidewalkGroundY(start.x, start.z);
      av.group.position.set(start.x, groundY, start.z);
      av.group.rotation.y = initYaw;
      this.scene.add(av.group);

      this.pedestrians.push({
        id: cfg.id,
        avatar: av,
        origShirtColor: cfg.shirtColor,
        origPantsColor: cfg.pantsColor,
        origSkinColor: cfg.skinColor,
        homeSpawn: { x: start.x, z: start.z },
        waypoints: cfg.waypoints,
        wpIdx: cfg.initialWpIdx,
        x: start.x,
        y: groundY,
        z: start.z,
        yaw: initYaw,
        speed: cfg.speed,
        walkPhase: cfg.id * 0.7,
        mode: 'walk',
        stateTimer: 0,
        bumpCooldown: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        spinX: 0,
        spinZ: 0,
        recoverTimer: 0,
        bubbleText: null,
        bubbleTimer: 0,
        bubbleKind: 'casual',
        nextCasualTimer: 2.5 + (cfg.id % 7) * 1.4,
      });
    });
  }

  private buildFlyingBirds() {
    const colors = [0xf59e0b, 0x38bdf8, 0xec4899, 0x22c55e, 0xeab308, 0x6366f1];
    for (let i = 0; i < 14; i++) {
      const built = createFlyingBird(colors[i % colors.length]);
      const angle = (i / 14) * Math.PI * 2;
      const cx = (i % 3 - 1) * 34;
      const cz = ((Math.floor(i / 3) % 3) - 1) * 28;
      const radiusX = 24 + (i % 4) * 11;
      const radiusZ = 20 + (i % 3) * 12;
      const altitude = 18 + (i % 5) * 4.2;

      built.group.position.set(
        cx + Math.cos(angle) * radiusX,
        altitude,
        cz + Math.sin(angle) * radiusZ
      );
      this.scene.add(built.group);

      this.birds.push({
        ...built,
        centerX: cx,
        centerZ: cz,
        radiusX,
        radiusZ,
        altitude,
        angle,
        angularSpeed: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 4) * 0.06),
        flapPhase: i * 1.1,
        respawnTimer: 0,
        alive: true,
      });
    }
  }

  private buildVehiclesAndSignposts() {
    const signConfigs = [
      {
        x: -33.5,
        z: -10.5,
        rotY: Math.PI * 0.15,
        lines: ['↖ 1. BAHAY NG PANIMULA', 'Panimula sa Aralin'],
      },
      {
        x: 33.5,
        z: -10.5,
        rotY: -Math.PI * 0.15,
        lines: ['↗ 2. BULWAGAN NG KAHULUGAN', 'Dr. Bartle & B. Nebiu'],
      },
      {
        x: -33.5,
        z: 10.5,
        rotY: Math.PI * 0.85,
        lines: ['↙ 3. CITY HALL / OPISINA', 'Jeremy & Lynn Miner'],
      },
      {
        x: 33.5,
        z: 10.5,
        rotY: -Math.PI * 0.85,
        lines: ['↘ 4. PAARALAN AT MUSEO', 'Leah Grace L. Delgado'],
      },
      {
        x: -74,
        z: 61.5,
        rotY: Math.PI * 0.9,
        lines: ['↙ BAHAY KO — START', '[F] Car Hood Sniper!'],
      },
    ];
    signConfigs.forEach((sc) => {
      const post = createDirectionalSignpost(this.tex, sc.lines, sc.rotY);
      post.position.set(sc.x, 0, sc.z);
      this.scene.add(post);
      this.addObstacle(sc.x, sc.z, 0.55, 0.55, 'Signpost');
    });

    const outerLoop = [
      { x: -96, z: -72 },
      { x: 96, z: -72 },
      { x: 96, z: 72 },
      { x: -96, z: 72 },
    ];
    const innerLoop = [
      { x: -24, z: -72 },
      { x: 24, z: -72 },
      { x: 24, z: 72 },
      { x: -24, z: 72 },
    ];
    const reverseOuter = [...outerLoop].reverse();
    const reverseInner = [...innerLoop].reverse();

    const addTraffic = (
      built: { group: THREE.Group; headlightMat: THREE.MeshStandardMaterial },
      route: Array<{ x: number; z: number }>,
      progress: number,
      speed: number
    ) => {
      this.scene.add(built.group);
      this.movingHeadlightMats.push(built.headlightMat);
      this.vehicles.push({ group: built.group, route, progress, speed, headlightMat: built.headlightMat });
    };

    addTraffic(createJeepney(this.tex, 0xef4444), outerLoop, 0.08, 15);
    addTraffic(createJeepney(this.tex, 0x2563eb), reverseOuter, 0.52, 14);
    addTraffic(createTricycle(this.tex, 0x10b981), reverseOuter, 0.25, 11.5);
    addTraffic(createTricycle(this.tex, 0xf97316), innerLoop, 0.65, 11);
    addTraffic(createMotorcycle(this.tex, 0xdc2626), innerLoop, 0.15, 19);
    addTraffic(createMotorcycle(this.tex, 0x16a34a), reverseInner, 0.78, 18.5);

    // Interactive Road-Following "Para Po!" TODA Tricycle
    this.tricycleModel = createRideableTricycle(this.tex, 0x10b981);
    this.tricycleModel.group.position.set(this.tricycleState.x, 0.12, this.tricycleState.z);
    this.tricycleModel.group.rotation.y = this.tricycleState.yaw;
    this.scene.add(this.tricycleModel.group);

    this.tricycleInteractable = {
      id: 'rideable-tricycle',
      kind: 'tricycle',
      buildingId: 0,
      promptText: 'Press E — Sakay sa Tricycle',
      x: 9999,
      y: 2.8,
      z: 9999,
    };
    this.interactables.push(this.tricycleInteractable);
  }

  private buildSkyClouds() {
    [
      { x: -78, y: 38, z: -64, s: 2.5, spd: 1.4 },
      { x: 48, y: 42, z: -52, s: 2.9, spd: 1.1 },
      { x: -34, y: 36, z: 62, s: 2.3, spd: 1.5 },
      { x: 78, y: 40, z: 44, s: 2.6, spd: 1.2 },
    ].forEach((c) => {
      const cg = createLowPolyCloud(c.s);
      cg.position.set(c.x, c.y, c.z);
      this.scene.add(cg);
      this.clouds.push({ group: cg, speed: c.spd });
    });
  }

  private buildVfxPool() {
    // Shared geometries for zero-GC particles
    const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
    const sphereGeo = new THREE.IcosahedronGeometry(0.65, 1);
    for (let i = 0; i < 110; i++) {
      const isSphere = i % 2 === 0;
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(isSphere ? sphereGeo : cubeGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.vfxParticles.push({
        mesh,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 12,
        age: 0,
        maxAge: 1,
        startScale: 1,
        endScale: 0.1,
        spinSpeed: 2,
      });
    }

    // Shockwave rings
    const ringGeo = new THREE.RingGeometry(0.7, 1.0, 28);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwaves.push({ mesh, active: false, age: 0, maxAge: 0.8, maxRadius: 16 });
    }

    // Bullet tracer beams
    const tracerGeo = new THREE.CylinderGeometry(0.075, 0.075, 1, 6);
    tracerGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(tracerGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.tracers.push({ mesh, active: false, age: 0, maxAge: 0.28 });
    }

    // River water ripples
    const rippleGeo = new THREE.RingGeometry(0.45, 0.72, 16);
    rippleGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.set((i % 2 === 0 ? -1.8 : 1.8), 0.18, -110 + i * 24);
      this.scene.add(mesh);
      this.riverRipples.push({ mesh, speed: 6 + (i % 3) * 1.5 });
    }

    // Single pooled dynamic explosion PointLight
    this.flashLight = new THREE.PointLight(0xff7722, 0, 75, 1.5);
    this.flashLight.position.set(0, -100, 0);
    this.scene.add(this.flashLight);

    // Muzzle flash sprite
    this.muzzleFlashMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    this.muzzleFlashMesh.visible = false;
    this.scene.add(this.muzzleFlashMesh);
  }

  private spawnVfxParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    gravity: number,
    maxAge: number,
    startScale: number,
    endScale: number,
    spinSpeed = 2.5
  ) {
    const slot = this.vfxParticles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.gravity = gravity;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.spinSpeed = spinSpeed;
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.92;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(startScale);
    slot.mesh.visible = true;
  }

  private spawnShockwave(x: number, y: number, z: number, maxRadius: number, colorHex: number) {
    const slot = this.shockwaves.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.85;
    slot.maxRadius = maxRadius;
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.9;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(1);
    slot.mesh.visible = true;
  }

  public spawnTracerBeam(
    sx: number,
    sy: number,
    sz: number,
    ex: number,
    ey: number,
    ez: number
  ) {
    const slot = this.tracers.find((t) => !t.active);
    if (!slot) return;
    const len = Math.hypot(ex - sx, ey - sy, ez - sz);
    if (len < 0.2) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.28;
    slot.mesh.position.set((sx + ex) / 2, (sy + ey) / 2, (sz + ez) / 2);
    slot.mesh.lookAt(ex, ey, ez);
    slot.mesh.scale.set(1, 1, len);
    (slot.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
    slot.mesh.visible = true;
  }

  private triggerExplosionFx(
    x: number,
    y: number,
    z: number,
    scale: number,
    isVolcano = false
  ) {
    // Flash PointLight
    this.flashLight.position.set(x, y + 3.0, z);
    this.flashIntensity = 18 * scale;
    this.flashLight.color.setHex(isVolcano ? 0xff4500 : 0xffaa33);
    this.cameraShake = Math.min(2.2, this.cameraShake + 0.65 * scale);

    this.spawnShockwave(x, Math.max(0.25, y), z, 14 * scale, 0xfef08a);

    // Fireball + rising smoke plumes + flying Roblox brick debris + glowing lava chunks
    const count = isVolcano ? 26 : 22;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (4 + Math.random() * 14) * scale;
      const up = (8 + Math.random() * 16) * scale;
      const isSmoke = i % 3 === 0;
      const isDebris = i % 4 === 1;
      const color = isSmoke
        ? 0x475569
        : isDebris
          ? [0xef4444, 0xfacc15, 0x334155][i % 3]
          : i % 2 === 0
            ? 0xff5500
            : 0xfde047;
      this.spawnVfxParticle(
        x + (Math.random() - 0.5) * 2.5,
        y + 1.0,
        z + (Math.random() - 0.5) * 2.5,
        Math.cos(ang) * spd,
        up,
        Math.sin(ang) * spd,
        color,
        isSmoke ? -3.2 : 24,
        isSmoke ? 2.4 : 1.35,
        isSmoke ? 1.8 * scale : 0.85 * scale,
        isSmoke ? 5.2 * scale : 0.2,
        isDebris ? 7 : 1.5
      );
    }

    const distToPlayer = Math.hypot(this.playerPos.x - x, this.playerPos.z - z);
    if (distToPlayer < 130) {
      robloxAudio.playExplosion(Math.max(0.35, 1 - distToPlayer / 140));
    }
  }

  public setFreezeTime(freeze: boolean) {
    this.freezeTime = freeze;
    this.callbacks.onClockSyncedEmit?.(this.dayNightProgress, this.freezeTime);
  }

  public toggleDayNight() {
    const currentlyNight = this.dayNightProgress >= 0.5;
    // Jump cleanly between High Noon (0.25) and Midnight (0.78)
    this.dayNightProgress = currentlyNight ? 0.25 : 0.78;
    const state = computeDayNightState(this.dayNightProgress);
    this.applyDayNightLighting(state, true);
    this.callbacks.onClockSyncedEmit?.(this.dayNightProgress, this.freezeTime);
    this.renderImmediate();
  }

  public toggleHeadlights() {
    const autoOn = this.dayNightProgress >= 0.5;
    const currentOn = this.manualHeadlightsOverride ?? autoOn;
    this.manualHeadlightsOverride = !currentOn;
    this.syncCarHeadlights(autoOn);
    robloxAudio.playClick(1.15);
    this.renderImmediate();
  }

  private syncCarHeadlights(autoNightOn: boolean) {
    const active = this.manualHeadlightsOverride ?? autoNightOn;
    this.carModel.leftHeadSpot.visible = active;
    if (this.carModel.rightHeadSpot) {
      this.carModel.rightHeadSpot.visible = active;
    }
    this.carModel.headlightGlowMat.emissiveIntensity = active ? 3.5 : 0.55;
    this.carModel.taillightGlowMat.emissiveIntensity = active ? 2.4 : 0.45;
    if (this.tricycleModel) {
      this.tricycleModel.headlightSpot.visible = active;
      this.tricycleModel.headlightGlowMat.emissiveIntensity = active ? 3.2 : 0.65;
    }
    if (active !== this.lastHeadlightsOn) {
      this.lastHeadlightsOn = active;
      this.callbacks.onHeadlightsChange(active);
    }
  }

  public toggleSniperRifle(forceValue?: boolean) {
    const next = forceValue !== undefined ? forceValue : !this.rifleEquipped;
    if (next === this.rifleEquipped) return;
    this.rifleEquipped = next;
    if (!next) {
      this.setScoped(false);
    } else {
      // Cancel emote if equipping rifle
      this.setEmote(null);
      // Pop open the car hood visually when taking the rifle!
      this.hoodOpenAmount = 1.0;
      robloxAudio.playHoodPop();
    }
    this.playerAvatar.equippedRifleGroup.visible =
      this.rifleEquipped && !this.isDrivingCar && !this.isRidingTricycle();
    this.carModel.hoodSniperRifle.visible = !this.rifleEquipped;
    this.callbacks.onWeaponStateChange(this.rifleEquipped, this.isScoped, this.birdsHit);
    this.renderImmediate();
  }

  public setScoped(scoped: boolean) {
    const next =
      this.rifleEquipped && !this.isDrivingCar && !this.isRidingTricycle() && !this.modalOpen
        ? scoped
        : false;
    if (next === this.isScoped) return;
    this.isScoped = next;
    if (next) {
      this.focusedNpcId = null;
      this.isCameraZoomingToScreen = false;
    } else {
      this.camPitch = clampCameraPitch(this.camPitch, false);
    }
    this.playerAvatar.group.visible = !this.isScoped && !this.isDrivingCar;
    this.camera.fov = this.isScoped ? 26 : this.baseFov;
    this.camera.updateProjectionMatrix();
    this.callbacks.onWeaponStateChange(this.rifleEquipped, this.isScoped, this.birdsHit);
    this.renderImmediate();
  }

  public setEmote(emote: EmoteId | null) {
    if (emote === this.activeEmote) {
      if (emote === 'para' && !this.isRidingTricycle() && !this.isDrivingCar) {
        this.hailTricycleToPlayer();
      }
      return;
    }
    const prevEmote = this.activeEmote;
    this.activeEmote = emote;
    this.emoteTime = 0;
    this.hussBounceIndex = -1;
    this.hussExplosionFired = false;
    this.hussExplosionAutoRun = false;
    this.indeumLastBeat = 1;

    robloxAudio.stopAllEmoteAudio();
    if (emote === 'dorobo') {
      robloxAudio.startDoroboMusic();
    } else if (emote === 'huss') {
      robloxAudio.startHussAudio();
    } else if (emote === 'indeum') {
      robloxAudio.startInDeUmAudio();
    }

    if (emote !== null && this.rifleEquipped) {
      this.toggleSniperRifle(false);
    }
    if (emote === 'para' && !this.isRidingTricycle() && !this.isDrivingCar) {
      this.hailTricycleToPlayer();
      robloxAudio.playPop();
    }
    if (emote === null) {
      if (prevEmote === 'worm' && this.isGrounded) {
        // Cheerful hop back onto feet when ending The Worm
        this.playerVelY = 4.6;
        this.isGrounded = false;
      }
      // Reset all articulated bone pivots cleanly
      this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
      this.playerAvatar.bodyRoot.position.set(0, 0, 0);
      this.playerAvatar.torsoGroup.rotation.set(0, 0, 0);
      this.playerAvatar.leftArmPivot.rotation.set(0, 0, 0);
      this.playerAvatar.leftElbowPivot.rotation.set(0, 0, 0);
      this.playerAvatar.rightArmPivot.rotation.set(0, 0, 0);
      this.playerAvatar.rightElbowPivot.rotation.set(0, 0, 0);
      this.playerAvatar.leftLegPivot.rotation.set(0, 0, 0);
      this.playerAvatar.leftKneePivot.rotation.set(0, 0, 0);
      this.playerAvatar.rightLegPivot.rotation.set(0, 0, 0);
      this.playerAvatar.rightKneePivot.rotation.set(0, 0, 0);
      this.playerAvatar.headGroup.rotation.set(0, 0, 0);
    } else if (this.isGrounded && !this.isDrivingCar && !this.isRidingTricycle()) {
      this.playerVelX = 0;
      this.playerVelZ = 0;
      this.applyEmoteAnimation(this.playerAvatar, emote, 0.18);
    }
    this.callbacks.onEmoteChange(this.activeEmote);
    this.renderImmediate();
  }

  private fireSniperRifle() {
    if (
      !this.rifleEquipped ||
      this.isDrivingCar ||
      this.isRidingTricycle() ||
      this.modalOpen ||
      this.cutsceneActive
    )
      return;
    if (this.shootCooldown > 0) return;
    this.shootCooldown = 0.28;
    robloxAudio.playSniperShot();
    this.cameraShake = Math.min(1.5, this.cameraShake + 0.16);

    // Sync camera matrix with current camYaw/camPitch before computing shot ray
    this.updateCamera(0.016);
    this.camera.updateMatrixWorld(true);

    // Compute world muzzle start and aim ray through screen center (or pointer when unscoped)
    const ndc = this.isScoped || this.shiftLock ? _fireNdc.set(0, 0) : this.pointerVec;
    this.raycaster.setFromCamera(ndc, this.camera);
    const ray = this.raycaster.ray;

    _fireRight
      .setFromMatrixColumn(this.camera.matrixWorld, 0)
      .normalize();
    _fireUp
      .setFromMatrixColumn(this.camera.matrixWorld, 1)
      .normalize();

    const start = this.isScoped
      ? _fireStart
          .copy(ray.origin)
          .addScaledVector(ray.direction, 2.05)
          .addScaledVector(_fireRight, 0.22)
          .addScaledVector(_fireUp, -0.20)
      : _fireStart.set(
          this.playerPos.x - Math.sin(this.playerYaw) * 1.15,
          this.playerPos.y + 1.9 * this.avatarScale,
          this.playerPos.z - Math.cos(this.playerYaw) * 1.15
        );
    this.muzzleFlashMesh.position.copy(start);
    this.muzzleFlashMesh.scale.setScalar(this.isScoped ? 0.16 : 1.0);
    this.muzzleFlashMesh.visible = true;
    this.muzzleFlashTimer = 0.08;

    let hitKind: 'attacker' | 'pedestrian-attacker' | 'bird' | 'pedestrian' | null = null;
    let hitBird: FlyingBirdModel | null = null;
    let hitPed: TownPedestrianState | null = null;
    let bestT = 280;
    let bestPoint: THREE.Vector3 | null = null;

    // 1. Hostile Red & Black Attacker NPC
    if (this.attackerActive) {
      _fireSphere.radius = 1.8;
      _fireSphere.center.set(this.attackerPos.x, 1.85, this.attackerPos.z);
      const res = ray.intersectSphere(_fireSphere, _fireHit);
      if (res) {
        const dist = ray.origin.distanceTo(res);
        if (dist < bestT) {
          bestT = dist;
          hitKind = 'attacker';
          bestPoint = _fireEnd.copy(res);
        }
      }
    }

    // 2. Flying Birds
    _fireSphere.radius = 2.6;
    for (const b of this.birds) {
      if (!b.alive) continue;
      _fireSphere.center.copy(b.group.position);
      const res = ray.intersectSphere(_fireSphere, _fireHit);
      if (res) {
        const dist = ray.origin.distanceTo(res);
        if (dist < bestT) {
          bestT = dist;
          hitKind = 'bird';
          hitBird = b;
          bestPoint = _fireEnd.copy(res);
        }
      }
    }

    // 3. Walking & Angry Attacker Town Pedestrians
    for (const ped of this.pedestrians) {
      if (ped.mode === 'flung' || ped.mode === 'recover') continue;
      _fireSphere.radius = ped.mode === 'attacker' ? 1.85 : 1.4;
      _fireSphere.center.set(ped.x, ped.y + 1.65, ped.z);
      const res = ray.intersectSphere(_fireSphere, _fireHit);
      if (res) {
        const dist = ray.origin.distanceTo(res);
        if (dist < bestT) {
          bestT = dist;
          hitKind = ped.mode === 'attacker' ? 'pedestrian-attacker' : 'pedestrian';
          hitPed = ped;
          bestPoint = _fireEnd.copy(res);
        }
      }
    }

    let groundImpactPoint: THREE.Vector3 | null = null;
    if (!bestPoint && ray.direction.y < -0.02 && ray.origin.y > 0.1) {
      const groundT = (0.08 - ray.origin.y) / ray.direction.y;
      if (groundT > 1.5 && groundT < 180) {
        groundImpactPoint = _fireEnd.copy(ray.origin).addScaledVector(ray.direction, groundT);
      }
    }

    const end = bestPoint
      ? bestPoint
      : groundImpactPoint
        ? groundImpactPoint
        : _fireEnd.copy(ray.origin).addScaledVector(ray.direction, 165);

    this.spawnTracerBeam(start.x, start.y, start.z, end.x, end.y, end.z);
    this.callbacks.onLocalTracerFired?.({
      sx: start.x,
      sy: start.y,
      sz: start.z,
      ex: end.x,
      ey: end.y,
      ez: end.z,
    });

    if (hitKind === 'attacker') {
      this.attackerActive = false;
      this.attackerAvatar.group.visible = false;
      this.attackersDefeated += 1;
      robloxAudio.playHitMarker();
      this.triggerExplosionFx(this.attackerPos.x, 1.5, this.attackerPos.z, 1.45, false);
      this.syncAttackerHudState();
      this.emitScreenProjections();
    } else if (hitKind === 'pedestrian-attacker' && hitPed) {
      this.triggerExplosionFx(hitPed.x, hitPed.y + 1.5, hitPed.z, 1.45, false);
      this.attackersDefeated += 1;
      robloxAudio.playHitMarker();
      setAvatarAngryAttackerAppearance(
        hitPed.avatar,
        this.tex,
        false,
        hitPed.origShirtColor,
        hitPed.origPantsColor,
        hitPed.origSkinColor
      );
      hitPed.avatar.group.scale.setScalar(0.9);
      hitPed.mode = 'recover';
      hitPed.recoverTimer = 3.5;
      hitPed.bumpCooldown = 4.5;
      hitPed.bubbleText = null;
      hitPed.bubbleTimer = 0;
      hitPed.x = hitPed.homeSpawn.x;
      hitPed.z = hitPed.homeSpawn.z;
      hitPed.y = getSidewalkGroundY(hitPed.x, hitPed.z);
      hitPed.wpIdx = 1;
      hitPed.avatar.group.visible = false;
      this.syncAttackerHudState();
      this.emitScreenProjections();
    } else if (hitKind === 'bird' && hitBird) {
      hitBird.alive = false;
      hitBird.respawnTimer = 3.5;
      hitBird.group.visible = false;
      this.birdsHit += 1;
      robloxAudio.playHitMarker();
      this.callbacks.onWeaponStateChange(this.rifleEquipped, this.isScoped, this.birdsHit);

      const bPos = hitBird.group.position;
      for (let i = 0; i < 16; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 3 + Math.random() * 8;
        this.spawnVfxParticle(
          bPos.x,
          bPos.y,
          bPos.z,
          Math.cos(ang) * spd,
          2 + Math.random() * 6,
          Math.sin(ang) * spd,
          i % 2 === 0 ? 0xf8fafc : 0xfacc15,
          9,
          1.4,
          0.42,
          0.08,
          6
        );
      }
    } else if (hitKind === 'pedestrian' && hitPed) {
      hitPed.mode = 'flung';
      hitPed.vx = ray.direction.x * 16;
      hitPed.vy = 11.5;
      hitPed.vz = ray.direction.z * 16;
      hitPed.spinX = 8.5;
      hitPed.spinZ = 6.2;
      hitPed.recoverTimer = 2.0;
      hitPed.bubbleText = 'Aray!';
      hitPed.bubbleKind = 'annoyed';
      hitPed.bubbleTimer = 1.6;
      robloxAudio.playHitMarker();
      robloxAudio.playOof();
      for (let k = 0; k < 8; k++) {
        this.spawnVfxParticle(
          hitPed.x,
          1.2,
          hitPed.z,
          (Math.random() - 0.5) * 6,
          2 + Math.random() * 4,
          (Math.random() - 0.5) * 6,
          0xf8fafc,
          4,
          0.7,
          0.65,
          1.4,
          1
        );
      }
    } else if (groundImpactPoint) {
      for (let k = 0; k < 6; k++) {
        this.spawnVfxParticle(
          groundImpactPoint.x,
          groundImpactPoint.y + 0.15,
          groundImpactPoint.z,
          (Math.random() - 0.5) * 5,
          2.2 + Math.random() * 4,
          (Math.random() - 0.5) * 5,
          k % 2 === 0 ? 0xfef08a : 0x94a3b8,
          14,
          0.45,
          0.26,
          0.05,
          3
        );
      }
    }

    this.renderImmediate();
  }

  public updateRemotePlayers(players: RemotePlayerState[]) {
    const activeIds = new Set(players.map((p) => p.peerId));
    this.remoteAvatars.forEach((entry, id) => {
      if (!activeIds.has(id)) {
        this.scene.remove(entry.avatar.group);
        this.remoteAvatars.delete(id);
      }
    });

    players.forEach((p) => {
      const role = p.adminRole ?? getAdminRole(p.username);
      let entry = this.remoteAvatars.get(p.peerId);
      if (!entry) {
        const av = createRobloxAvatar(this.tex, {
          appearance: p.appearance,
          adminRole: role,
          scale: 0.94 * (p.inCar ? 1 : p.avatarScale || 1),
        });
        av.group.position.set(p.x, p.y, p.z);
        av.group.rotation.y = p.yaw;
        this.scene.add(av.group);
        entry = { state: p, avatar: av, walkPhase: 0, emoteTime: 0 };
        this.remoteAvatars.set(p.peerId, entry);
      } else {
        entry.state = p;
        entry.avatar.group.scale.setScalar(0.94 * (p.inCar ? 1 : p.avatarScale || 1));
      }
      entry.avatar.tahoCupMesh.visible = p.tahoCup;
      entry.avatar.equippedRifleGroup.visible = p.rifleEquipped && !p.inCar;
    });
  }

  private applyDayNightLighting(dn: DayNightState, forceEmit = false) {
    (this.scene.background as THREE.Color).setHex(dn.skyHex);
    (this.scene.fog as THREE.FogExp2).color.setHex(dn.fogHex);

    this.dirLight.intensity = dn.sunIntensity * 1.08;
    this.hemiLight.intensity = dn.hemiIntensity * 1.26;
    this.lastLitProgress = this.dayNightProgress;

    const orbitR = 220;
    const sunX = Math.cos(dn.sunAngle) * orbitR;
    const sunY = Math.sin(dn.sunAngle) * orbitR;
    const sunZ = -55;
    this.sunMesh.position.set(sunX, sunY, sunZ);
    this.sunMesh.visible = sunY > -20;

    this.moonMesh.position.set(-sunX, -sunY, sunZ);
    this.moonMesh.visible = -sunY > -20;

    if (dn.sunElevation > 0.02) {
      this.sunOffsetX = sunX * 0.55;
      this.sunOffsetY = Math.max(24, sunY * 0.65);
      this.sunOffsetZ = 75;
      this.dirLight.color.setHex(dn.twilightFactor > 0.35 ? 0xffb37a : 0xfff5dc);
    } else {
      // Soft moonlight from opposite arc
      this.sunOffsetX = -sunX * 0.45;
      this.sunOffsetY = Math.max(30, -sunY * 0.55);
      this.sunOffsetZ = 70;
      this.dirLight.color.setHex(0x93c5fd);
    }
    const snapX = this.viewMode === 'explore' ? Math.round(this.playerPos.x / 4) * 4 : 0;
    const snapZ = this.viewMode === 'explore' ? Math.round(this.playerPos.z / 4) * 4 : 0;
    this.dirLight.target.position.set(snapX, 0, snapZ);
    this.dirLight.target.updateMatrixWorld();
    this.dirLight.position.set(
      snapX + this.sunOffsetX,
      this.sunOffsetY,
      snapZ + this.sunOffsetZ
    );

    this.starMat.opacity = dn.starOpacity;

    // Night & Twilight illumination on pooled real SpotLight streetlamps + glowing halos, light cones & ground pools
    const lampActive = Math.max(dn.nightGlow, dn.twilightFactor * 0.85);
    this.currentLampActive = lampActive;
    const lampVisible = lampActive > 0.02;
    const lampEmissive = 0.15 + lampActive * 2.4;
    const coneOp = lampActive * 0.085;
    const haloOp = lampActive * 0.24;
    const poolOp = lampActive * 0.28;
    this.streetLampRigs.forEach((rig) => {
      rig.bulbMat.emissiveIntensity = lampEmissive;
      rig.coneMat.opacity = coneOp;
      rig.haloMat.opacity = haloOp;
      rig.poolMat.opacity = poolOp;
      rig.coneMesh.visible = lampVisible;
      rig.haloMesh.visible = lampVisible;
      rig.poolMesh.visible = lampVisible;
    });
    this.updateStreetLampSpotPool();

    const winEmissive = 0.08 + dn.nightGlow * 1.45;
    this.buildingMeshes.forEach((bm) => {
      bm.windowMats.forEach((wm) => {
        wm.emissiveIntensity = winEmissive;
      });
    });
    this.townWindowMats.forEach((wm) => {
      wm.emissiveIntensity = winEmissive;
    });

    const trafficHeadEmissive = dn.isNight ? 2.8 : 0.45;
    this.movingHeadlightMats.forEach((hm) => {
      hm.emissiveIntensity = trafficHeadEmissive;
    });

    this.syncCarHeadlights(dn.isNight);

    if (forceEmit || dn.clockLabel !== this.lastDayNightClock) {
      this.lastDayNightClock = dn.clockLabel;
      this.callbacks.onDayNightUpdate(dn);
    }
  }

  public setViewMode(mode: CameraViewMode, immediate = false) {
    this.viewMode = mode;
    document.body.dataset.view = mode;
    this.isCameraZoomingToScreen = false;
    this.focusedNpcId = null;

    if (mode === 'isometric') {
      this.isoControls.enabled = true;
      this.setShiftLock(false);
      this.setScoped(false);
      this.buildingMeshes.forEach((bm) => {
        bm.roofGroup.visible = true;
      });
      this.camera.position.set(130, 128, 138);
      this.isoControls.target.set(0, 2, 0);
      this.isoControls.update();
      this.renderImmediate();
    } else {
      this.isoControls.enabled = false;
      if (immediate) {
        this.camTargetPos.set(
          this.playerPos.x,
          this.playerPos.y + 2.0,
          this.playerPos.z
        );
        this.snapExploreCamera();
        this.renderImmediate();
      }
    }
  }

  private clampCameraInsideActiveRoom(camPos: THREE.Vector3) {
    if (this.currentInsideBuildingId === null || this.avatarScale > 1.35) return;
    const b =
      this.currentInsideBuildingId === 0
        ? STARTER_HOUSE
        : BUILDINGS.find((item) => item.id === this.currentInsideBuildingId);
    if (!b) return;
    const minX = b.center.x - b.width / 2 + 0.9;
    const maxX = b.center.x + b.width / 2 - 0.9;
    const minZ = b.center.z - b.depth / 2 + 0.9;
    const maxZ = b.center.z + b.depth / 2 - 0.9;
    const inDoorGap = Math.abs(camPos.x - b.center.x) < b.doorWidth / 2 - 0.5;

    camPos.x = Math.max(minX, Math.min(maxX, camPos.x));
    if (b.doorSide === 'south') {
      camPos.z = Math.max(minZ, inDoorGap ? camPos.z : Math.min(maxZ, camPos.z));
    } else {
      camPos.z = Math.min(maxZ, inDoorGap ? camPos.z : Math.max(minZ, camPos.z));
    }
  }

  private getEffectiveCamDistance(): number {
    if (this.isDrivingCar) return Math.max(this.camDistance, 16.5);
    if (this.isRidingTricycle()) return Math.max(this.camDistance, 12.5);
    if (this.currentInsideBuildingId !== null && this.avatarScale <= 1.35) {
      return Math.min(this.camDistance, 5.4);
    }
    return this.camDistance * (1 + Math.max(0, this.avatarScale - 1) * 0.65);
  }

  private computePitchPreservingCamPos(effectiveDist: number): THREE.Vector3 {
    const offX = Math.sin(this.camYaw) * Math.cos(this.camPitch);
    const offY = Math.sin(this.camPitch);
    const offZ = Math.cos(this.camYaw) * Math.cos(this.camPitch);
    let dist = effectiveDist;
    // Preserve full upward pitch up to +88 deg by shortening boom distance along the ray instead of flattening y
    if (offY < -0.005 && this.camTargetPos.y + offY * dist < 0.75) {
      const safeDist = (0.75 - this.camTargetPos.y) / offY;
      dist = Math.max(0.85, Math.min(effectiveDist, safeDist));
    }
    return _pitchedPos.set(
      this.camTargetPos.x + offX * dist,
      Math.max(0.55, this.camTargetPos.y + offY * dist),
      this.camTargetPos.z + offZ * dist
    );
  }

  private snapExploreCamera() {
    const pos = this.computePitchPreservingCamPos(this.getEffectiveCamDistance());
    this.camera.position.copy(pos);
    this.clampCameraInsideActiveRoom(this.camera.position);
    this.camera.lookAt(this.camTargetPos);
  }

  public startWakeUpCutscene() {
    if (this.isDrivingCar) this.exitCar();
    if (this.isRidingTricycle()) this.exitTricycle();
    this.setEmote(null);
    this.focusedNpcId = null;
    this.isCameraZoomingToScreen = false;
    this.clickTarget = null;
    this.clickRing.visible = false;

    this.playerPos.set(STARTER_HOUSE.wakeUpPos.x, 0, STARTER_HOUSE.wakeUpPos.z);
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerVelY = 0;
    this.isGrounded = true;
    this.playerYaw = STARTER_HOUSE.wakeUpYaw;
    this.camYaw = 0;
    this.camPitch = 0.25;
    this.camDistance = 9.5;

    this.playerAvatar.group.visible = true;
    this.playerAvatar.group.position.copy(this.playerPos);
    this.playerAvatar.group.rotation.y = this.playerYaw;

    this.setViewMode('explore', false);
    this.currentInsideBuildingId = STARTER_HOUSE.id;
    this.buildingMeshes.forEach((bm) => {
      bm.roofGroup.visible = bm.buildingId !== STARTER_HOUSE.id;
    });

    this.camera.position.set(
      STARTER_HOUSE.center.x - 5.8,
      3.3,
      STARTER_HOUSE.center.z + 5.2
    );
    this.camTargetPos.set(
      STARTER_HOUSE.center.x + 1.8,
      1.7,
      STARTER_HOUSE.center.z - 6.5
    );
    this.camera.lookAt(this.camTargetPos);

    this.cutsceneActive = true;
    this.cutsceneKind = 'wakeup';
    this.cutsceneBuildingId = STARTER_HOUSE.id;
    this.cutsceneTimer = 0;
    this.cutsceneSwapped = true;

    this.callbacks.onStartCutscene({
      kind: 'wakeup',
      buildingId: STARTER_HOUSE.id,
      title: 'Bahay Ko — Simulan ang Paglalakbay',
    });
    robloxAudio.playTeleport();
    this.renderImmediate();
  }

  private startHouseWalkInCutscene(buildingId: number) {
    const b = BUILDINGS.find((item) => item.id === buildingId);
    if (!b) return;
    if (this.isDrivingCar) this.exitCar();
    if (this.isRidingTricycle()) this.exitTricycle();
    this.setScoped(false);
    this.toggleSniperRifle(false);
    this.setEmote(null);
    this.playerAvatar.group.visible = true;

    this.focusedNpcId = null;
    this.isCameraZoomingToScreen = false;
    this.clickTarget = null;
    this.clickRing.visible = false;

    this.cutsceneActive = true;
    this.cutsceneKind = 'house';
    this.cutsceneBuildingId = buildingId;
    this.lastCutsceneBuildingId = buildingId;
    this.cutsceneTimer = 0;
    this.cutsceneSwapped = true;

    const frame = computeHouseCutsceneFrame(
      0,
      b.center.x,
      b.center.z,
      b.width,
      b.depth,
      b.doorSide
    );
    this.playerPos.set(b.center.x, 0, b.center.z + frame.avatarZOffset);
    this.playerYaw = b.doorSide === 'south' ? 0 : Math.PI;
    this.camYaw = this.playerYaw;
    this.playerAvatar.group.position.copy(this.playerPos);
    this.playerAvatar.group.rotation.y = this.playerYaw;
    this.currentInsideBuildingId = buildingId;
    this.buildingMeshes.forEach((bm) => {
      // Keep roof visible at start so camera flies through exterior portico & swinging doors, then opens interior
      bm.roofGroup.visible = true;
    });
    this.camera.position.set(frame.camPos.x, frame.camPos.y, frame.camPos.z);
    this.camTargetPos.set(frame.camTarget.x, frame.camTarget.y, frame.camTarget.z);
    this.camera.lookAt(this.camTargetPos);

    this.callbacks.onBuildingChange(buildingId);
    this.callbacks.onStartCutscene({
      kind: 'house',
      buildingId,
      title: b.lessonTitle,
    });
    robloxAudio.playTeleport();
    this.renderImmediate();
  }

  public endCutscene() {
    if (!this.cutsceneActive) return;
    this.cutsceneActive = false;
    if (this.cutsceneKind === 'house') {
      const b = BUILDINGS.find((item) => item.id === this.cutsceneBuildingId);
      if (b) {
        const insideZ =
          b.doorSide === 'south' ? b.center.z + 1.4 : b.center.z - 1.4;
        this.playerPos.set(b.center.x, 0, insideZ);
        this.playerVelX = 0;
        this.playerVelY = 0;
        this.playerVelZ = 0;
        this.isGrounded = true;
        this.playerYaw = b.doorSide === 'south' ? 0 : Math.PI;
        this.camYaw = this.playerYaw;
        this.camPitch = 0.24;
        this.camDistance = 6.2;
        this.camera.fov = this.baseFov;
        this.camera.updateProjectionMatrix();
        this.playerAvatar.group.visible = true;
        this.playerAvatar.group.position.copy(this.playerPos);
        this.playerAvatar.group.rotation.y = this.playerYaw;
        this.currentInsideBuildingId = b.id;
        this.buildingMeshes.forEach((bm) => {
          bm.roofGroup.visible = bm.buildingId !== b.id;
          if (bm.buildingId === b.id) {
            this.setBuildingDoorsAngle(bm, b.doorSide, 1.85);
          }
        });
        this.camTargetPos.set(
          this.playerPos.x,
          this.playerPos.y + 2.0,
          this.playerPos.z
        );
        this.snapExploreCamera();
      }
      robloxAudio.stopIntroVoiceover();
    } else if (this.cutsceneKind === 'wakeup') {
      this.playerPos.set(STARTER_HOUSE.center.x, 0, STARTER_HOUSE.center.z - 1.8);
      this.playerYaw = 0;
      this.camYaw = 0;
      this.camPitch = 0.28;
      this.camDistance = 9.5;
      this.playerAvatar.group.position.copy(this.playerPos);
      this.playerAvatar.group.rotation.y = this.playerYaw;
      this.camTargetPos.set(
        this.playerPos.x,
        this.playerPos.y + 2.0 * this.avatarScale,
        this.playerPos.z
      );
      this.snapExploreCamera();
    }
    this.callbacks.onEndCutscene();
    this.renderImmediate();
  }

  private setBuildingDoorsAngle(
    bm: WalkInBuildingMeshes,
    doorSide: 'north' | 'south',
    angleRad: number
  ) {
    if (!bm.leftDoorPivot || !bm.rightDoorPivot) return;
    const sign = doorSide === 'south' ? 1 : -1;
    bm.leftDoorPivot.rotation.y = sign * angleRad;
    bm.rightDoorPivot.rotation.y = -sign * angleRad;
  }

  private placeAvatarInsideDoorwayForWalkIn(buildingId: number) {
    const b = BUILDINGS.find((item) => item.id === buildingId);
    if (!b) return;
    const doorZ =
      b.doorSide === 'south' ? b.center.z + b.depth / 2 : b.center.z - b.depth / 2;
    const startZ = b.doorSide === 'south' ? doorZ - 1.2 : doorZ + 1.2;
    this.playerPos.set(b.center.x, 0, startZ);
    this.playerYaw = b.doorSide === 'south' ? 0 : Math.PI;
    this.camYaw = this.playerYaw;
    this.playerAvatar.group.position.copy(this.playerPos);
    this.playerAvatar.group.rotation.y = this.playerYaw;

    this.currentInsideBuildingId = buildingId;
    this.buildingMeshes.forEach((bm) => {
      bm.roofGroup.visible = bm.buildingId !== buildingId;
    });

    const sideX = b.center.x + b.width * 0.32;
    const sideZ = b.center.z + (b.doorSide === 'south' ? 0.5 : -0.5);
    this.camera.position.set(sideX, 3.25, sideZ);
    this.camTargetPos.set(b.center.x, 1.9, b.center.z);
    this.camera.lookAt(this.camTargetPos);
  }

  public teleportToBuilding(buildingId: number) {
    if (this.isDrivingCar) this.exitCar();
    if (this.isRidingTricycle()) this.exitTricycle();
    this.setScoped(false);
    this.toggleSniperRifle(false);
    this.setEmote(null);
    this.playerAvatar.group.visible = true;
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();

    if (buildingId === 0) {
      this.playerPos.set(STARTER_HOUSE.spawnPos.x, 0, STARTER_HOUSE.spawnPos.z);
      this.playerVelY = 0;
      this.isGrounded = true;
      this.playerYaw = STARTER_HOUSE.spawnYaw;
      this.camYaw = -Math.PI / 2;
      this.camPitch = 0.36;
      this.camDistance = 12.0;
      this.clickTarget = null;
      this.clickRing.visible = false;
      this.playerAvatar.group.position.copy(this.playerPos);
      this.playerAvatar.group.rotation.y = this.playerYaw;
      this.setViewMode('explore', true);
      robloxAudio.playTeleport();
      return;
    }

    const b = BUILDINGS.find((item) => item.id === buildingId);
    if (!b) return;
    this.playerPos.set(b.spawnPos.x, 0, b.spawnPos.z);
    this.playerVelY = 0;
    this.isGrounded = true;
    this.playerYaw = b.spawnYaw;
    this.camYaw = b.doorSide === 'south' ? 0 : Math.PI;
    this.camPitch = 0.36;
    this.camDistance = 11.5;
    this.clickTarget = null;
    this.clickRing.visible = false;
    this.playerAvatar.group.position.copy(this.playerPos);
    this.playerAvatar.group.rotation.y = this.playerYaw;
    this.setViewMode('explore', false);
    this.startHouseWalkInCutscene(buildingId);
  }

  public isRidingTricycle(): boolean {
    return this.tricycleStatus === 'riding_auto' || this.tricycleStatus === 'riding_drive';
  }

  private hailTricycleToPlayer() {
    const stop = findNearestRoadStop(this.playerPos.x, this.playerPos.z);
    const snapStart = findNearestRoadStop(this.tricycleState.x, this.tricycleState.z);
    const route = computeShortestRoadPath(snapStart.x, snapStart.z, stop);
    if (Math.hypot(this.tricycleState.x - snapStart.x, this.tricycleState.z - snapStart.z) > 1.2) {
      route.unshift({ x: snapStart.x, z: snapStart.z });
    }
    // Pull over cleanly onto the curb lane closest to the player (staying inside asphalt edges)
    if (route.length > 0) {
      const last = route[route.length - 1];
      const dz = this.playerPos.z - last.z;
      const dx = this.playerPos.x - last.x;
      if (Math.abs(dz) >= Math.abs(dx) && Math.abs(dz) > 1.0) {
        route.push({ x: last.x, z: last.z + Math.sign(dz) * 4.8 });
      } else if (Math.abs(dx) > 1.0) {
        route.push({ x: last.x + Math.sign(dx) * 4.4, z: last.z });
      }
    }
    this.tricyclePath = route;
    this.tricyclePathIdx = 0;
    this.tricycleStatus = 'approaching';
    this.tricycleWaitTimer = 28;
  }

  public enterTricycle() {
    if (this.isRidingTricycle()) return;
    if (this.isDrivingCar) this.exitCar();
    if (this.flyMode) this.setAdminPowerState({ flyMode: false });

    this.setScoped(false);
    this.toggleSniperRifle(false);
    this.setEmote(null);
    this.clickTarget = null;
    this.clickRing.visible = false;
    this.focusedNpcId = null;
    this.isCameraZoomingToScreen = false;

    this.tricycleModel.sidecarSeatAnchor.add(this.playerAvatar.group);
    this.playerAvatar.group.visible = true;
    this.playerAvatar.group.position.set(0, 0, 0);
    this.playerAvatar.group.rotation.set(0, 0, 0);
    this.playerAvatar.group.scale.setScalar(0.94 / TRICYCLE_WORLD_SCALE);
    this.playerAvatar.bodyRoot.position.set(0, 0, 0);
    this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
    this.playerAvatar.bodyRoot.scale.set(1, 1, 1);
    this.playerAvatar.torsoGroup.rotation.set(0, 0, 0);
    this.playerAvatar.leftLegPivot.rotation.set(Math.PI / 2.3, 0, 0);
    this.playerAvatar.rightLegPivot.rotation.set(Math.PI / 2.3, 0, 0);
    this.playerAvatar.leftKneePivot.rotation.set(-Math.PI / 2.3, 0, 0);
    this.playerAvatar.rightKneePivot.rotation.set(-Math.PI / 2.3, 0, 0);
    this.playerAvatar.leftArmPivot.rotation.set(0.55, 0, 0);
    this.playerAvatar.rightArmPivot.rotation.set(0.55, 0, 0);
    this.playerAvatar.leftElbowPivot.rotation.set(0.32, 0, 0);
    this.playerAvatar.rightElbowPivot.rotation.set(0.32, 0, 0);

    // Sync patrol index to nearest loop corner so Auto Tour flows smoothly onward
    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < this.tricyclePatrolLoop.length; i++) {
      const pt = this.tricyclePatrolLoop[i];
      const d = Math.hypot(pt.x - this.tricycleState.x, pt.z - this.tricycleState.z);
      if (d < bestD) {
        bestD = d;
        bestIdx = (i + 1) % this.tricyclePatrolLoop.length;
      }
    }
    this.tricyclePatrolIdx = bestIdx;
    this.tricycleStatus = 'riding_auto';
    this.tricycleInteractable.x = 9999;
    this.tricycleInteractable.z = 9999;

    this.playerPos.set(this.tricycleState.x, 0.4, this.tricycleState.z);
    this.camTargetPos.set(this.tricycleState.x, 2.2, this.tricycleState.z);
    this.snapExploreCamera();

    this.callbacks.onTricycleModeChange?.('auto');
    robloxAudio.playPop();
    this.renderImmediate();
  }

  public toggleTricycleDriveMode() {
    if (!this.isRidingTricycle()) return;
    if (this.tricycleStatus === 'riding_auto') {
      this.tricycleStatus = 'riding_drive';
      this.callbacks.onTricycleModeChange?.('drive');
    } else {
      // Snap route back toward nearest road loop intersection
      const roadStop = findNearestRoadStop(this.tricycleState.x, this.tricycleState.z);
      let bestIdx = 0;
      let bestD = Infinity;
      for (let i = 0; i < this.tricyclePatrolLoop.length; i++) {
        const pt = this.tricyclePatrolLoop[i];
        const d = Math.hypot(pt.x - roadStop.x, pt.z - roadStop.z);
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      this.tricyclePatrolIdx = bestIdx;
      this.tricycleStatus = 'riding_auto';
      this.callbacks.onTricycleModeChange?.('auto');
    }
    robloxAudio.playClick(1.1);
  }

  public exitTricycle() {
    if (!this.isRidingTricycle()) return;
    this.tricycleState.speed = 0;

    this.scene.add(this.playerAvatar.group);
    // Step cleanly out onto the right sidewalk side of the passenger sidecar
    const exitRawX = this.tricycleState.x + Math.cos(this.tricycleState.yaw) * 3.8;
    const exitRawZ = this.tricycleState.z - Math.sin(this.tricycleState.yaw) * 3.8;
    const resolved = resolveObstacleCollision(
      exitRawX,
      exitRawZ,
      0.72,
      this.obstacles,
      ISLAND_HALF_EXTENT
    );
    this.playerPos.set(resolved.x, 0, resolved.z);
    this.playerYaw = this.tricycleState.yaw;
    this.playerAvatar.group.visible = !this.isScoped;
    this.playerAvatar.group.position.copy(this.playerPos);
    this.playerAvatar.group.rotation.set(0, this.playerYaw, 0);
    this.playerAvatar.group.scale.setScalar(0.94 * this.avatarScale);
    this.playerAvatar.bodyRoot.position.set(0, 0, 0);
    this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
    this.playerAvatar.bodyRoot.scale.set(1, 1, 1);
    this.playerAvatar.torsoGroup.rotation.set(0, 0, 0);
    this.playerAvatar.leftLegPivot.rotation.set(0, 0, 0);
    this.playerAvatar.leftKneePivot.rotation.set(0, 0, 0);
    this.playerAvatar.rightLegPivot.rotation.set(0, 0, 0);
    this.playerAvatar.rightKneePivot.rotation.set(0, 0, 0);
    this.playerAvatar.leftArmPivot.rotation.set(0, 0, 0);
    this.playerAvatar.leftElbowPivot.rotation.set(0, 0, 0);
    this.playerAvatar.rightArmPivot.rotation.set(0, 0, 0);
    this.playerAvatar.rightElbowPivot.rotation.set(0, 0, 0);
    this.playerAvatar.equippedRifleGroup.visible = this.rifleEquipped;

    // Return tricycle back to road patrol cleanly
    const stop = findNearestRoadStop(this.tricycleState.x, this.tricycleState.z);
    if (Math.hypot(this.tricycleState.x - stop.x, this.tricycleState.z - stop.z) > 1.2) {
      this.tricycleState.x = stop.x;
      this.tricycleState.z = stop.z;
    }
    this.tricycleStatus = 'patrol';
    this.tricycleInteractable.x = 9999;
    this.tricycleInteractable.z = 9999;

    this.camTargetPos.set(this.playerPos.x, this.playerPos.y + 2.1, this.playerPos.z);
    this.snapExploreCamera();

    this.callbacks.onTricycleModeChange?.(null);
    robloxAudio.playClick(0.9);
    this.renderImmediate();
  }

  public enterCar() {
    if (this.isDrivingCar) return;
    if (this.isRidingTricycle()) this.exitTricycle();
    if (this.flyMode) this.setAdminPowerState({ flyMode: false });
    this.isDrivingCar = true;
    this.setScoped(false);
    this.setEmote(null);
    this.playerAvatar.equippedRifleGroup.visible = false;
    this.playerAvatar.group.visible = true;
    this.clickTarget = null;
    this.clickRing.visible = false;
    this.focusedNpcId = null;
    this.isCameraZoomingToScreen = false;

    this.carModel.seatAnchor.add(this.playerAvatar.group);
    this.playerAvatar.group.position.set(0, 0, 0);
    this.playerAvatar.group.rotation.set(0, 0, 0);
    this.playerAvatar.group.scale.setScalar(0.94 / CAR_WORLD_SCALE);
    this.playerAvatar.bodyRoot.position.set(0, 0, 0);
    this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
    this.playerAvatar.bodyRoot.scale.set(1, 1, 1);
    this.playerAvatar.torsoGroup.rotation.set(0, 0, 0);
    // +X pitch swings downward limbs FORWARD toward -Z steering wheel & dashboard
    this.playerAvatar.leftLegPivot.rotation.set(Math.PI / 2.2, 0, 0);
    this.playerAvatar.rightLegPivot.rotation.set(Math.PI / 2.2, 0, 0);
    this.playerAvatar.leftKneePivot.rotation.set(-Math.PI / 2.2, 0, 0);
    this.playerAvatar.rightKneePivot.rotation.set(-Math.PI / 2.2, 0, 0);
    this.playerAvatar.leftArmPivot.rotation.set(0.95, 0, 0);
    this.playerAvatar.rightArmPivot.rotation.set(0.95, 0, 0);
    this.playerAvatar.leftElbowPivot.rotation.set(0.35, 0, 0);
    this.playerAvatar.rightElbowPivot.rotation.set(0.35, 0, 0);

    this.playerPos.set(this.carState.x, 0.4, this.carState.z);
    this.camTargetPos.set(this.carState.x, 2.8, this.carState.z);
    this.snapExploreCamera();

    this.callbacks.onDrivingChange(true);
    robloxAudio.startCarEngine();
    this.renderImmediate();
  }

  public honkCarHorn() {
    if (!this.isDrivingCar) return;
    robloxAudio.playCarHorn();
  }

  public exitCar() {
    if (!this.isDrivingCar) return;
    this.isDrivingCar = false;
    this.carState.speed = 0;
    robloxAudio.stopCarEngine();

    this.scene.add(this.playerAvatar.group);
    const exitRawX = this.carState.x - Math.cos(this.carState.yaw) * 4.2;
    const exitRawZ = this.carState.z + Math.sin(this.carState.yaw) * 4.2;
    const resolved = resolveObstacleCollision(
      exitRawX,
      exitRawZ,
      0.7,
      this.obstacles,
      ISLAND_HALF_EXTENT
    );
    this.playerPos.set(resolved.x, 0, resolved.z);
    this.playerYaw = this.carState.yaw;
    this.playerAvatar.group.visible = !this.isScoped;
    this.playerAvatar.group.position.copy(this.playerPos);
    this.playerAvatar.group.rotation.set(0, this.playerYaw, 0);
    this.playerAvatar.group.scale.setScalar(0.94 * this.avatarScale);
    this.playerAvatar.bodyRoot.position.set(0, 0, 0);
    this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
    this.playerAvatar.bodyRoot.scale.set(1, 1, 1);
    this.playerAvatar.torsoGroup.rotation.set(0, 0, 0);
    this.playerAvatar.leftLegPivot.rotation.set(0, 0, 0);
    this.playerAvatar.leftKneePivot.rotation.set(0, 0, 0);
    this.playerAvatar.rightLegPivot.rotation.set(0, 0, 0);
    this.playerAvatar.rightKneePivot.rotation.set(0, 0, 0);
    this.playerAvatar.leftArmPivot.rotation.set(0, 0, 0);
    this.playerAvatar.leftElbowPivot.rotation.set(0, 0, 0);
    this.playerAvatar.rightArmPivot.rotation.set(0, 0, 0);
    this.playerAvatar.rightElbowPivot.rotation.set(0, 0, 0);
    this.playerAvatar.equippedRifleGroup.visible = this.rifleEquipped;

    this.carInteractable.x = this.carState.x;
    this.carInteractable.z = this.carState.z;

    this.camTargetPos.set(this.playerPos.x, this.playerPos.y + 2.1, this.playerPos.z);
    this.snapExploreCamera();

    this.callbacks.onDrivingChange(false);
    robloxAudio.playClick(0.9);
    this.renderImmediate();
  }

  public focusOnPowerPointScreen(deckId: string) {
    const deck = POWERPOINT_DECKS[deckId];
    if (!deck) return;
    this.focusedNpcId = null;
    this.setScoped(false);
    this.isCameraZoomingToScreen = true;
    const forwardX = Math.sin(deck.screenPos.rotY);
    const forwardZ = Math.cos(deck.screenPos.rotY);
    this.screenZoomTarget.set(
      deck.screenPos.x,
      deck.screenPos.y,
      deck.screenPos.z
    );
    this.screenZoomPos.set(
      deck.screenPos.x + forwardX * 4.8,
      deck.screenPos.y + 0.3,
      deck.screenPos.z + forwardZ * 4.8
    );
  }

  public clearPowerPointScreenZoom() {
    this.isCameraZoomingToScreen = false;
  }

  public focusOnNpc(npcId: string) {
    const entry = this.npcModels.find((n) => n.info.id === npcId);
    if (!entry) return;
    this.isCameraZoomingToScreen = false;
    this.setScoped(false);
    this.focusedNpcId = npcId;
    this.talkingNpcId = npcId;

    const dx = this.playerPos.x - entry.info.pos.x;
    const dz = this.playerPos.z - entry.info.pos.z;
    const dist = Math.hypot(dx, dz);
    const faceYaw = dist > 0.2 ? Math.atan2(-dx, -dz) : entry.baseYaw;
    entry.avatar.group.rotation.y = faceYaw;

    const dirX = dist > 0.2 ? dx / dist : -Math.sin(entry.baseYaw);
    const dirZ = dist > 0.2 ? dz / dist : -Math.cos(entry.baseYaw);
    this.npcZoomTarget.set(entry.info.pos.x, 2.35, entry.info.pos.z);
    this.npcZoomPos.set(
      entry.info.pos.x + dirX * 3.3,
      2.55,
      entry.info.pos.z + dirZ * 3.3
    );
  }

  public setNpcTalking(npcId: string | null) {
    this.talkingNpcId = npcId;
  }

  public clearNpcFocus() {
    this.focusedNpcId = null;
    this.talkingNpcId = null;
  }

  public setFov(deg: number) {
    this.baseFov = clampFov(deg);
    if (!this.isScoped) {
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
    }
  }

  public setShiftLock(enabled: boolean) {
    if (this.viewMode !== 'explore' && enabled) return;
    if (enabled && (this.modalOpen || this.cutsceneActive)) return;
    this.shiftLock = enabled;
    this.hasPointerSample = false;
    if (enabled) {
      this.clickTarget = null;
      this.clickRing.visible = false;
      this.playerYaw += shortestAngleDiff(this.camYaw, this.playerYaw) * 0.55;
      try {
        const res = this.renderer.domElement.requestPointerLock?.() as unknown as
          | Promise<void>
          | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Fallback smoothly uses cursor-delta look inside restricted iframes
          });
        }
      } catch {
        // Fallback smoothly uses cursor-delta look without pointer lock
      }
    } else if (document.pointerLockElement === this.renderer.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
    this.callbacks.onShiftLockChange(enabled);
  }

  private onPointerLockChange = () => {
    this.pointerLockActive = document.pointerLockElement === this.renderer.domElement;
    this.hasPointerSample = false;
  };

  private onPointerLockError = () => {
    this.pointerLockActive = false;
    this.hasPointerSample = false;
  };

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) {
      this.keysPressed.clear();
      this.rightMouseDragging = false;
      this.leftMouseDragging = false;
      if (this.isScoped) this.setScoped(false);
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public setRenderPaused(paused: boolean) {
    if (this.destroyed || this.renderPaused === paused) return;
    this.renderPaused = paused;
    if (paused) {
      this.keysPressed.clear();
      this.rightMouseDragging = false;
      this.leftMouseDragging = false;
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
    } else {
      this.lastTime = performance.now();
      this.renderImmediate();
      this.scheduleNextTick();
    }
  }

  public leaveWorldReset() {
    if (this.isDrivingCar) this.exitCar();
    if (this.isRidingTricycle()) this.exitTricycle();
    this.setScoped(false);
    this.toggleSniperRifle(false);
    this.setShiftLock(false);
    if (this.flyMode) this.setAdminPowerState({ flyMode: false });
    this.setEmote(null);
    this.flashSpeedTimer = 0;
    this.hussExplosionAutoRun = false;
    robloxAudio.stopAllEmoteAudio();
    robloxAudio.stopCarEngine();
    this.clearNpcFocus();
    this.clearPowerPointScreenZoom();
    this.cutsceneActive = false;
    this.clickTarget = null;
    this.clickRing.visible = false;
    this.playerPos.set(STARTER_HOUSE.spawnPos.x, 0, STARTER_HOUSE.spawnPos.z);
    this.playerVelX = 0;
    this.playerVelY = 0;
    this.playerVelZ = 0;
    this.playerYaw = STARTER_HOUSE.spawnYaw;
    this.camYaw = STARTER_HOUSE.spawnYaw;
    this.camPitch = 0.36;
    this.setViewMode('isometric', true);
    this.setModalOpen(true);
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  private interactWithPedestrian(pedId: number) {
    const ped = this.pedestrians.find((p) => p.id === pedId);
    if (!ped || ped.mode === 'attacker' || ped.mode === 'flung' || ped.mode === 'recover') {
      return;
    }
    const dx = this.playerPos.x - ped.x;
    const dz = this.playerPos.z - ped.z;
    if (Math.hypot(dx, dz) > 0.1) {
      ped.yaw = Math.atan2(-dx, -dz);
    }
    ped.mode = 'chatting';
    ped.stateTimer = 2.6;
    ped.bubbleKind = 'casual';
    ped.bubbleText =
      FRIENDLY_PEDESTRIAN_CHAT_LINES[
        (ped.id + Math.floor(this.elapsedTime)) % FRIENDLY_PEDESTRIAN_CHAT_LINES.length
      ];
    ped.bubbleTimer = 3.2;
    robloxAudio.playBahVoiceBlip(330, ped.id);
    this.emitScreenProjections();
  }

  public setGraphicsQuality(high: boolean) {
    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.enabled = high;
      this.dirLight.castShadow = high;
      const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches;
      this.renderer.setPixelRatio(
        high ? Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.0 : 1.15) : 1
      );
    }
  }

  public setCameraSensitivity(val: number) {
    this.sensitivity = val;
    this.isoControls.rotateSpeed = 0.7 * val;
    this.isoControls.zoomSpeed = 0.9 * val;
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);

    const dom = this.renderer.domElement;
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onWindowMouseUp);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
  }

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private isNearCarHood(): boolean {
    const hoodX = this.carState.x - Math.sin(this.carState.yaw) * 3.3;
    const hoodZ = this.carState.z - Math.cos(this.carState.yaw) * 3.3;
    return (
      Math.hypot(this.playerPos.x - hoodX, this.playerPos.z - hoodZ) <= 7.0 ||
      Math.hypot(this.playerPos.x - this.carState.x, this.playerPos.z - this.carState.z) <= 7.6
    );
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.modalOpen) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    this.keysPressed.add(e.code);

    if (
      (e.code === 'ShiftLeft' || e.code === 'ShiftRight') &&
      !e.repeat &&
      this.viewMode === 'explore'
    ) {
      this.setShiftLock(!this.shiftLock);
      robloxAudio.playClick(this.shiftLock ? 1.2 : 0.85);
    }

    if (e.code === 'Space') {
      if (this.triggerJump()) {
        e.preventDefault();
      }
    }

    // [G] Admin Fly Mode Toggle
    if (
      e.code === 'KeyG' &&
      !e.repeat &&
      this.adminRole !== null &&
      this.viewMode === 'explore' &&
      !this.isDrivingCar &&
      !this.isRidingTricycle() &&
      !this.cutsceneActive
    ) {
      e.preventDefault();
      this.setAdminPowerState({ flyMode: !this.flyMode });
      robloxAudio.playClick(this.flyMode ? 1.3 : 0.85);
    }

    // [H] Car Horn while driving
    if (e.code === 'KeyH' && !e.repeat && this.viewMode === 'explore' && this.isDrivingCar) {
      e.preventDefault();
      robloxAudio.playCarHorn();
    }

    // [L] Car & Tricycle Headlights Toggle
    if (e.code === 'KeyL' && !e.repeat && this.viewMode === 'explore') {
      this.toggleHeadlights();
    }

    // [1] or [F] near car hood -> Pop Hood & Equip Sniper Rifle
    if (!e.repeat && this.viewMode === 'explore' && !this.cutsceneActive && !this.isRidingTricycle()) {
      if (e.code === 'Digit1') {
        this.toggleSniperRifle();
        return;
      }
      if (e.code === 'KeyF' && (this.rifleEquipped || this.isNearCarHood())) {
        this.toggleSniperRifle();
        return;
      }
      if (e.code === 'KeyQ' && this.rifleEquipped && !this.isDrivingCar) {
        this.setScoped(!this.isScoped);
        robloxAudio.playClick(this.isScoped ? 1.25 : 0.9);
        return;
      }
    }

    if (e.code === 'KeyE' && this.viewMode === 'explore' && !this.cutsceneActive) {
      if (this.triggerInteract()) {
        e.preventDefault();
      }
    }
  };

  public setMobileMoveInput(forward: number, right: number) {
    this.mobileMoveForward = Math.max(-1, Math.min(1, forward));
    this.mobileMoveRight = Math.max(-1, Math.min(1, right));
  }

  public setMobileFlyVertical(dir: number) {
    this.mobileFlyVertical = Math.max(-1, Math.min(1, dir));
  }

  public triggerJump(): boolean {
    if (
      this.modalOpen ||
      this.viewMode !== 'explore' ||
      this.isDrivingCar ||
      this.isRidingTricycle() ||
      this.cutsceneActive ||
      this.flyMode ||
      !this.isGrounded
    ) {
      return false;
    }
    this.setEmote(null);
    this.playerVelY = 11.4 * Math.sqrt(this.jumpMultiplier);
    this.isGrounded = false;
    this.squashScaleY = 1.24;
    this.squashScaleXZ = 0.84;
    robloxAudio.playJump();
    return true;
  }

  public triggerToggleScope() {
    if (this.modalOpen || this.viewMode !== 'explore' || this.cutsceneActive) return;
    if (this.rifleEquipped && !this.isDrivingCar && !this.isRidingTricycle()) {
      this.setScoped(!this.isScoped);
      robloxAudio.playClick(this.isScoped ? 1.25 : 0.9);
    }
  }

  public triggerFireSniper() {
    if (
      !this.modalOpen &&
      this.viewMode === 'explore' &&
      this.rifleEquipped &&
      !this.isDrivingCar &&
      !this.isRidingTricycle() &&
      !this.cutsceneActive
    ) {
      // Aim through screen center for touch mobile shots
      this.pointerVec.set(0, 0);
      this.fireSniperRifle();
    }
  }

  public triggerInteract(): boolean {
    if (this.modalOpen || this.viewMode !== 'explore' || this.cutsceneActive) {
      return false;
    }
    if (this.isDrivingCar) {
      this.exitCar();
      return true;
    }
    if (this.isRidingTricycle()) {
      this.exitTricycle();
      return true;
    }
    let hit =
      this.nearestTarget ??
      findNearestInteractable(
        this.playerPos.x,
        this.playerPos.z,
        this.interactables,
        8.0
      )?.target ??
      null;
    if (
      !hit &&
      this.tricycleStatus === 'stopped' &&
      Math.hypot(this.playerPos.x - this.tricycleState.x, this.playerPos.z - this.tricycleState.z) <= 13.5
    ) {
      hit = this.tricycleInteractable;
    }
    if (!hit && this.currentInsideBuildingId === null) {
      hit = this.findNearestTalkingPedestrianTarget();
    }
    if (hit) {
      this.handleInteractSelection(hit);
      return true;
    }
    return false;
  }

  private findNearestTalkingPedestrianTarget(): InteractableTarget | null {
    let bestPed: TownPedestrianState | null = null;
    let bestDistSq = 5.2 * 5.2;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.mode !== 'walk' && ped.mode !== 'annoyed' && ped.mode !== 'chatting') continue;
      const dx = ped.x - this.playerPos.x;
      const dz = ped.z - this.playerPos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestPed = ped;
      }
    }
    if (!bestPed) return null;
    return {
      id: `pedestrian-${bestPed.id}`,
      kind: 'pedestrian',
      buildingId: 0,
      pedestrianId: bestPed.id,
      promptText: 'Press E — Kausapin ang Mamamayan',
      x: bestPed.x,
      y: bestPed.y + 2.2,
      z: bestPed.z,
    };
  }

  public handleInteractSelection(target: InteractableTarget) {
    if (target.kind === 'car') {
      this.enterCar();
    } else if (target.kind === 'tricycle') {
      this.enterTricycle();
    } else if (target.kind === 'pedestrian' && target.pedestrianId !== undefined) {
      this.interactWithPedestrian(target.pedestrianId);
    } else if (target.kind === 'magtataho') {
      this.tahoBoostTimer = MAGTATAHO_CONFIG.boostDurationSec;
      this.playerAvatar.tahoCupMesh.visible = true;
      robloxAudio.playTahoBell();
      this.callbacks.onTahoBoostChange(Math.ceil(this.tahoBoostTimer));
    } else if (target.kind === 'tnt') {
      if (this.tntState === 'ready') {
        this.tntState = 'armed';
        this.tntTimer = TNT_BOMB_CONFIG.fuseSec;
        this.tntTickSoundAccum = 0;
        robloxAudio.playFuseTick();
      }
    } else {
      if (target.kind === 'powerpoint' && target.deckId) {
        this.focusOnPowerPointScreen(target.deckId);
      } else if (target.kind === 'npc' && target.npcId) {
        this.focusOnNpc(target.npcId);
      }
      this.callbacks.onInteract(target);
      robloxAudio.playPop();
    }
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  private onBlur = () => {
    this.keysPressed.clear();
    this.mobileMoveForward = 0;
    this.mobileMoveRight = 0;
    this.mobileFlyVertical = 0;
    this.rightMouseDragging = false;
    this.leftMouseDragging = false;
    this.leftButtonWasDown = false;
    this.activeTouchPointerId = null;
    this.hasPointerSample = false;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.keysPressed.clear();
      this.mobileMoveForward = 0;
      this.mobileMoveRight = 0;
      this.mobileFlyVertical = 0;
      this.rightMouseDragging = false;
      this.leftMouseDragging = false;
      this.leftButtonWasDown = false;
      this.activeTouchPointerId = null;
      this.hasPointerSample = false;
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (
      e.button === 0 &&
      !this.modalOpen &&
      this.viewMode === 'explore' &&
      this.rifleEquipped &&
      !this.isDrivingCar &&
      !this.cutsceneActive
    ) {
      this.leftButtonWasDown = true;
      this.fireSniperRifle();
    }
  };

  private onWindowMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.leftButtonWasDown = false;
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.modalOpen || this.viewMode !== 'explore') return;

    if (e.pointerType === 'touch') {
      this.activeTouchPointerId = e.pointerId;
      this.touchMovedCamera = false;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      this.hasPointerSample = true;
      return;
    }

    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastPointerPos = { x: e.clientX, y: e.clientY };
    this.hasPointerSample = true;

    // Re-capture Pointer Lock cleanly if Shift-Lock is ON and user clicked back into the 3D canvas
    if (
      this.shiftLock &&
      !this.pointerLockActive &&
      document.pointerLockElement !== this.renderer.domElement
    ) {
      try {
        const res = this.renderer.domElement.requestPointerLock?.() as unknown as
          | Promise<void>
          | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // Fallback cursor-delta look remains active
      }
    }

    if (e.button === 2) {
      if (this.rifleEquipped && !this.isDrivingCar && !this.cutsceneActive) {
        this.setScoped(true);
      } else {
        this.rightMouseDragging = true;
      }
    } else if (e.button === 0) {
      if (this.rifleEquipped && !this.isDrivingCar && !this.cutsceneActive) {
        if (!this.leftButtonWasDown) {
          this.leftButtonWasDown = true;
          this.fireSniperRifle();
        }
        return;
      }
      this.leftMouseDragging = true;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.modalOpen || this.viewMode !== 'explore') return;

    if (e.pointerType === 'touch') {
      if (this.activeTouchPointerId !== e.pointerId) return;
      const dx = this.hasPointerSample ? e.clientX - this.lastPointerPos.x : 0;
      const dy = this.hasPointerSample ? e.clientY - this.lastPointerPos.y : 0;
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      this.hasPointerSample = true;

      const dragDistSq =
        (e.clientX - this.pointerDownPos.x) ** 2 +
        (e.clientY - this.pointerDownPos.y) ** 2;
      if (dragDistSq > 36) {
        this.touchMovedCamera = true;
      }
      if (this.touchMovedCamera) {
        const rotSpeed = (this.isScoped ? 0.0085 : 0.0072) * this.sensitivity;
        this.camYaw -= dx * rotSpeed;
        this.camPitch = clampCameraPitch(this.camPitch + dy * rotSpeed, this.isScoped);
      }
      return;
    }

    const pointerLocked =
      this.pointerLockActive ||
      document.pointerLockElement === this.renderer.domElement;

    if (pointerLocked) {
      this.pointerVec.set(0, 0);
    } else {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    // Catch chorded Left-Click while Right-Click is held even if browser suppresses secondary pointerdown
    const leftDownNow = (e.buttons & 1) !== 0;
    if (
      leftDownNow &&
      !this.leftButtonWasDown &&
      this.rifleEquipped &&
      !this.isDrivingCar &&
      !this.cutsceneActive
    ) {
      this.leftButtonWasDown = true;
      this.fireSniperRifle();
    } else if (!leftDownNow) {
      this.leftButtonWasDown = false;
    }

    const rawDx = this.hasPointerSample ? e.clientX - this.lastPointerPos.x : 0;
    const rawDy = this.hasPointerSample ? e.clientY - this.lastPointerPos.y : 0;
    this.lastPointerPos = { x: e.clientX, y: e.clientY };
    this.hasPointerSample = true;

    const dx = pointerLocked ? e.movementX : rawDx;
    const dy = pointerLocked ? e.movementY : rawDy;

    const dragDistSq =
      (e.clientX - this.pointerDownPos.x) ** 2 +
      (e.clientY - this.pointerDownPos.y) ** 2;

    if (
      pointerLocked ||
      this.rightMouseDragging ||
      this.shiftLock ||
      this.isScoped ||
      (this.leftMouseDragging && dragDistSq > 25)
    ) {
      const nextLook = applyMouseLookDelta(
        this.camYaw,
        this.camPitch,
        dx,
        dy,
        this.sensitivity,
        this.isScoped
      );
      this.camYaw = nextLook.camYaw;
      this.camPitch = nextLook.camPitch;
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      if (this.activeTouchPointerId !== e.pointerId) return;
      this.activeTouchPointerId = null;
      if (this.touchMovedCamera) {
        this.touchMovedCamera = false;
        return;
      }
    } else {
      if (e.button === 2) {
        this.rightMouseDragging = false;
        if (this.rifleEquipped && this.isScoped) {
          this.setScoped(false);
        }
        return;
      }
      if (e.button === 0) {
        this.leftMouseDragging = false;
        this.leftButtonWasDown = false;
      }
    }

    if (
      this.modalOpen ||
      this.viewMode !== 'explore' ||
      this.cutsceneActive ||
      this.isDrivingCar ||
      this.isRidingTricycle() ||
      this.rifleEquipped ||
      this.shiftLock
    ) {
      return;
    }

    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerVec, this.camera);

    // 1. Check direct click on a Named NPC avatar!
    const npcGroups = this.npcModels.map((n) => n.avatar.group);
    const npcHits = this.raycaster.intersectObjects(npcGroups, true);
    if (npcHits.length > 0) {
      const npcId = npcHits[0].object.userData.npcId as string | undefined;
      if (npcId) {
        const target = this.interactables.find((t) => t.npcId === npcId);
        if (target) {
          this.focusOnNpc(npcId);
          this.callbacks.onInteract(target);
          robloxAudio.playPop();
          return;
        }
      }
    }

    // 2. Otherwise click-to-walk on ground
    const hits = this.raycaster.intersectObject(this.groundMesh, false);
    if (hits.length > 0) {
      const p = hits[0].point;
      const clamped = resolveObstacleCollision(
        p.x,
        p.z,
        0.72,
        this.obstacles,
        ISLAND_HALF_EXTENT
      );
      this.clickTarget = new THREE.Vector2(clamped.x, clamped.z);
      this.clickRing.position.set(clamped.x, 0.16, clamped.z);
      this.clickRing.visible = true;
      robloxAudio.playClick(1.1);
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.modalOpen || this.viewMode !== 'explore') return;
    e.preventDefault();
    const step = e.deltaY * 0.012 * this.sensitivity;
    this.camDistance = Math.max(4.5, Math.min(32.0, this.camDistance + step));
  };

  private handleResize() {
    if (this.destroyed) return;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private applyEmoteAnimation(avatar: ArticulatedAvatar, emote: EmoteId, t: number) {
    if (emote === 'dorobo') {
      // Exact 10.3s 12-Keyframe "Dorobo Dance" choreography using +X forward rotations
      const p = evaluateDoroboDancePose(t);
      avatar.bodyRoot.position.set(p.hipX, p.hipY, 0);
      avatar.bodyRoot.rotation.set(0, p.bodyYaw, 0);
      avatar.torsoGroup.rotation.set(p.torsoPitch, 0, p.torsoRoll);
      avatar.headGroup.rotation.set(p.headPitch, p.headYaw, p.headRoll);

      avatar.leftArmPivot.rotation.set(p.leftArm.x, p.leftArm.y, p.leftArm.z);
      avatar.leftElbowPivot.rotation.set(p.leftArm.elbowX, 0, 0);

      avatar.rightArmPivot.rotation.set(p.rightArm.x, p.rightArm.y, p.rightArm.z);
      avatar.rightElbowPivot.rotation.set(p.rightArm.elbowX, 0, 0);

      avatar.leftLegPivot.rotation.set(p.leftLeg.x, 0, p.leftLeg.z);
      avatar.leftKneePivot.rotation.set(p.leftLeg.kneeX, 0, 0);

      avatar.rightLegPivot.rotation.set(p.rightLeg.x, 0, p.rightLeg.z);
      avatar.rightKneePivot.rotation.set(p.rightLeg.kneeX, 0, 0);
      return;
    }

    if (emote === 'worm') {
      // Prone traveling sine-wave floor breakdance ("The Worm")
      const w = evaluateWormDancePose(t);
      avatar.bodyRoot.position.set(0, w.hipY, w.hipZ);
      avatar.bodyRoot.rotation.set(w.bodyPitchX, 0, 0);
      avatar.torsoGroup.rotation.set(w.torsoPitchX, 0, 0);
      avatar.headGroup.rotation.set(w.headPitchX, 0, 0);
      avatar.leftArmPivot.rotation.set(w.leftArmX, 0, -0.18);
      avatar.rightArmPivot.rotation.set(w.rightArmX, 0, 0.18);
      avatar.leftElbowPivot.rotation.set(w.elbowX, 0, 0);
      avatar.rightElbowPivot.rotation.set(w.elbowX, 0, 0);
      avatar.leftLegPivot.rotation.set(w.legPitchX, 0, -0.06);
      avatar.rightLegPivot.rotation.set(w.legPitchX, 0, 0.06);
      avatar.leftKneePivot.rotation.set(w.kneePitchX, 0, 0);
      avatar.rightKneePivot.rotation.set(w.kneePitchX, 0, 0);
      return;
    }

    if (emote === 'huss') {
      const h = evaluateHussEmotePose(t);
      avatar.bodyRoot.position.set(0, h.hipY, 0);
      avatar.bodyRoot.rotation.set(0, h.bodyYaw, 0);
      avatar.torsoGroup.rotation.set(h.torsoPitch, 0, h.torsoRoll);
      avatar.headGroup.rotation.set(h.headPitch, h.headYaw, 0);
      avatar.leftArmPivot.rotation.set(h.leftArm.x, h.leftArm.y, h.leftArm.z);
      avatar.leftElbowPivot.rotation.set(h.leftArm.elbowX, 0, 0);
      avatar.rightArmPivot.rotation.set(h.rightArm.x, h.rightArm.y, h.rightArm.z);
      avatar.rightElbowPivot.rotation.set(h.rightArm.elbowX, 0, 0);
      avatar.leftLegPivot.rotation.set(h.leftLeg.x, 0, h.leftLeg.z);
      avatar.leftKneePivot.rotation.set(h.leftLeg.kneeX, 0, 0);
      avatar.rightLegPivot.rotation.set(h.rightLeg.x, 0, h.rightLeg.z);
      avatar.rightKneePivot.rotation.set(h.rightLeg.kneeX, 0, 0);
      return;
    }

    if (emote === 'indeum') {
      const idu = evaluateInDeUmPose(t);
      avatar.bodyRoot.position.set(0, idu.hipY, 0);
      avatar.bodyRoot.rotation.set(0, 0, 0);
      avatar.torsoGroup.rotation.set(idu.torsoPitch, 0, idu.torsoRoll);
      avatar.headGroup.rotation.set(idu.headPitch, 0, idu.headRoll);
      avatar.leftArmPivot.rotation.set(idu.leftArm.x, idu.leftArm.y, idu.leftArm.z);
      avatar.leftElbowPivot.rotation.set(idu.leftArm.elbowX, 0, 0);
      avatar.rightArmPivot.rotation.set(idu.rightArm.x, idu.rightArm.y, idu.rightArm.z);
      avatar.rightElbowPivot.rotation.set(idu.rightArm.elbowX, 0, 0);
      avatar.leftLegPivot.rotation.set(idu.leftLeg.x, 0, idu.leftLeg.z);
      avatar.leftKneePivot.rotation.set(idu.leftLeg.kneeX, 0, 0);
      avatar.rightLegPivot.rotation.set(idu.rightLeg.x, 0, idu.rightLeg.z);
      avatar.rightKneePivot.rotation.set(idu.rightLeg.kneeX, 0, 0);
      return;
    }

    // Reset extra sub-pivots for non-Dorobo/non-Worm emotes
    avatar.bodyRoot.position.x = 0;
    avatar.bodyRoot.position.z = 0;
    avatar.torsoGroup.rotation.set(0, 0, 0);
    avatar.leftKneePivot.rotation.set(0, 0, 0);
    avatar.rightKneePivot.rotation.set(0, 0, 0);
    avatar.leftElbowPivot.rotation.set(0, 0, 0);
    avatar.rightElbowPivot.rotation.set(0, 0, 0);

    if (emote === 'wave') {
      avatar.bodyRoot.position.y = Math.abs(Math.sin(t * 4)) * 0.06;
      avatar.bodyRoot.rotation.set(0, 0, 0);
      avatar.rightArmPivot.rotation.set(2.55, 0, 0.35 + Math.sin(t * 9) * 0.45);
      avatar.rightElbowPivot.rotation.x = 0.28;
      avatar.leftArmPivot.rotation.set(-0.08, 0, -0.15);
      avatar.leftLegPivot.rotation.set(0, 0, 0);
      avatar.rightLegPivot.rotation.set(0, 0, 0);
      avatar.headGroup.rotation.set(0, 0, Math.sin(t * 4.5) * 0.1);
      return;
    }

    if (emote === 'cheer') {
      const jump = Math.abs(Math.sin(t * 7.2));
      avatar.bodyRoot.position.y = jump * 0.45;
      avatar.bodyRoot.rotation.set(0, 0, 0);
      avatar.leftArmPivot.rotation.set(2.75, 0, -0.22 - Math.sin(t * 8) * 0.18);
      avatar.leftElbowPivot.rotation.x = 0.22;
      avatar.rightArmPivot.rotation.set(2.75, 0, 0.22 + Math.sin(t * 8) * 0.18);
      avatar.rightElbowPivot.rotation.x = 0.22;
      avatar.leftLegPivot.rotation.set(jump * 0.22, 0, -0.12);
      avatar.rightLegPivot.rotation.set(jump * 0.22, 0, 0.12);
      avatar.headGroup.rotation.set(-0.18, 0, 0);
      return;
    }

    if (emote === 'para') {
      // Classic Filipino commuter hailing gesture: right arm raised forward-up (+X)!
      avatar.bodyRoot.position.y = Math.abs(Math.sin(t * 4.5)) * 0.05;
      avatar.bodyRoot.rotation.set(0, 0, 0);
      avatar.rightArmPivot.rotation.set(2.38 + Math.sin(t * 5.4) * 0.16, 0, 0.24);
      avatar.rightElbowPivot.rotation.x = 0.26;
      avatar.leftArmPivot.rotation.set(0.08, 0, -0.14);
      avatar.leftLegPivot.rotation.set(0, 0, 0);
      avatar.rightLegPivot.rotation.set(0, 0, 0);
      avatar.headGroup.rotation.set(-0.08, Math.sin(t * 2.5) * 0.1, 0);
      return;
    }

    // 'point' — Presenting Barangay Bacao Breakwater
    avatar.bodyRoot.position.y = 0;
    avatar.bodyRoot.rotation.set(0, -0.18, 0);
    avatar.rightArmPivot.rotation.set(1.55, 0, 0.1);
    avatar.leftArmPivot.rotation.set(0.35, 0, -0.2);
    avatar.leftLegPivot.rotation.set(0, 0, -0.08);
    avatar.rightLegPivot.rotation.set(0, 0, 0.08);
    avatar.headGroup.rotation.set(0, 0.16, 0);
  }

  private updateCar(dt: number) {
    let throttle = 0;
    let steer = 0;
    if (!this.modalOpen && !this.cutsceneActive && this.viewMode === 'explore') {
      if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp'))
        throttle += 1;
      if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown'))
        throttle -= 1;
      if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight'))
        steer += 1;
      if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft'))
        steer -= 1;
      throttle = Math.max(-1, Math.min(1, throttle + this.mobileMoveForward));
      steer = Math.max(-1, Math.min(1, steer + this.mobileMoveRight));
    }

    this.prevCarSpeed = this.carState.speed;
    this.carState = stepCarPhysics(
      this.carState,
      throttle,
      steer,
      dt,
      this.obstacles,
      ISLAND_HALF_EXTENT - 2,
      3.2,
      this.carSpeedMultiplier
    );

    // Subtle suspension pitch & roll tilt
    const accelDelta = (this.carState.speed - this.prevCarSpeed) / Math.max(dt, 0.01);
    const targetPitch = Math.max(-0.07, Math.min(0.07, accelDelta * 0.0022));
    const targetRoll = this.carState.steerAngle * Math.min(1, Math.abs(this.carState.speed) / 14) * 0.14;
    this.carBodyPitch = dampValue(this.carBodyPitch, targetPitch, 10, dt);
    this.carBodyRoll = dampValue(this.carBodyRoll, targetRoll, 10, dt);

    this.carModel.group.position.set(
      this.carState.x,
      PARKED_CAR_CONFIG.y,
      this.carState.z
    );
    this.carModel.group.rotation.y = this.carState.yaw;
    this.carModel.chassisGroup.rotation.x = this.carBodyPitch;
    this.carModel.chassisGroup.rotation.z = this.carBodyRoll;

    this.carModel.frontLeftPivot.rotation.y = this.carState.steerAngle;
    this.carModel.frontRightPivot.rotation.y = this.carState.steerAngle;
    this.carModel.frontLeftWheel.rotation.x = -this.carState.wheelSpin;
    this.carModel.frontRightWheel.rotation.x = -this.carState.wheelSpin;
    this.carModel.rearLeftWheel.rotation.x = -this.carState.wheelSpin;
    this.carModel.rearRightWheel.rotation.x = -this.carState.wheelSpin;

    this.playerPos.set(this.carState.x, 0.4, this.carState.z);
    this.carInteractable.x = this.carState.x;
    this.carInteractable.z = this.carState.z;

    robloxAudio.updateCarEngine(
      this.carState.speed,
      throttle,
      this.modalOpen || this.renderPaused || this.viewMode !== 'explore'
    );

    if (!this.rightMouseDragging && !this.leftMouseDragging && !this.shiftLock) {
      let diff = this.carState.yaw - this.camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.camYaw += diff * (1 - Math.exp(-3.2 * dt));
    }
  }

  private driveTricycleAlongWaypoints(
    waypoints: Array<{ x: number; z: number }>,
    idxRef: 'path' | 'patrol',
    speed: number,
    dt: number,
    loop: boolean
  ): boolean {
    if (waypoints.length === 0) return true;
    const idx = idxRef === 'path' ? this.tricyclePathIdx : this.tricyclePatrolIdx;
    const target = waypoints[idx % waypoints.length];
    const dx = target.x - this.tricycleState.x;
    const dz = target.z - this.tricycleState.z;
    const dist = Math.hypot(dx, dz);
    const step = speed * dt;

    if (dist <= Math.max(0.75, step)) {
      this.tricycleState.x = target.x;
      this.tricycleState.z = target.z;
      if (idx + 1 >= waypoints.length) {
        if (loop) {
          this.tricyclePatrolIdx = 0;
          return false;
        }
        this.tricycleState.speed = 0;
        return true;
      }
      if (idxRef === 'path') this.tricyclePathIdx += 1;
      else this.tricyclePatrolIdx += 1;
      return false;
    }

    this.tricycleState.x += (dx / dist) * step;
    this.tricycleState.z += (dz / dist) * step;
    const targetYaw = Math.atan2(-dx, -dz);
    let diff = targetYaw - this.tricycleState.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.tricycleState.yaw += diff * (1 - Math.exp(-12 * dt));
    this.tricycleState.speed = speed;
    this.tricycleState.steerAngle = Math.max(-0.4, Math.min(0.4, -diff * 0.55));
    this.tricycleState.wheelSpin += step / 0.35;
    return false;
  }

  private updateTricycle(dt: number) {
    if (!this.tricycleModel) return;

    if (this.tricycleStatus === 'patrol') {
      this.driveTricycleAlongWaypoints(this.tricyclePatrolLoop, 'patrol', 13.5, dt, true);
      this.tricycleInteractable.x = 9999;
      this.tricycleInteractable.z = 9999;
    } else if (this.tricycleStatus === 'approaching') {
      const arrived = this.driveTricycleAlongWaypoints(this.tricyclePath, 'path', 42.0, dt, false);
      if (arrived) {
        this.tricycleStatus = 'stopped';
        this.tricycleWaitTimer = 26;
        this.tricycleState.speed = 0;
        this.tricycleState.steerAngle = 0;
        this.tricycleInteractable.x = this.tricycleState.x;
        this.tricycleInteractable.z = this.tricycleState.z;
        robloxAudio.playPop();
      } else {
        this.tricycleInteractable.x = 9999;
        this.tricycleInteractable.z = 9999;
      }
    } else if (this.tricycleStatus === 'stopped') {
      this.tricycleState.speed = 0;
      this.tricycleInteractable.x = this.tricycleState.x;
      this.tricycleInteractable.z = this.tricycleState.z;
      this.tricycleWaitTimer -= dt;
      const distPlayer = Math.hypot(
        this.playerPos.x - this.tricycleState.x,
        this.playerPos.z - this.tricycleState.z
      );
      if (this.tricycleWaitTimer <= 0 && distPlayer > 22 && this.activeEmote !== 'para') {
        this.tricycleStatus = 'patrol';
        this.tricycleInteractable.x = 9999;
        this.tricycleInteractable.z = 9999;
      }
    } else if (this.tricycleStatus === 'riding_auto') {
      // Auto-switch to manual drive if player presses WASD while riding
      const anyDriveKey =
        !this.modalOpen &&
        !this.cutsceneActive &&
        this.viewMode === 'explore' &&
        (this.keysPressed.has('KeyW') ||
          this.keysPressed.has('ArrowUp') ||
          this.keysPressed.has('KeyS') ||
          this.keysPressed.has('ArrowDown') ||
          this.keysPressed.has('KeyA') ||
          this.keysPressed.has('ArrowLeft') ||
          this.keysPressed.has('KeyD') ||
          this.keysPressed.has('ArrowRight') ||
          Math.abs(this.mobileMoveForward) > 0.25 ||
          Math.abs(this.mobileMoveRight) > 0.25);
      if (anyDriveKey) {
        this.tricycleStatus = 'riding_drive';
        this.callbacks.onTricycleModeChange?.('drive');
      } else {
        this.driveTricycleAlongWaypoints(this.tricyclePatrolLoop, 'patrol', 15.0, dt, true);
        this.playerPos.set(this.tricycleState.x, 0.4, this.tricycleState.z);
        if (!this.rightMouseDragging && !this.leftMouseDragging && !this.shiftLock && this.activeTouchPointerId === null) {
          let diff = this.tricycleState.yaw - this.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.camYaw += diff * (1 - Math.exp(-3.0 * dt));
        }
      }
    }

    if (this.tricycleStatus === 'riding_drive') {
      let throttle = 0;
      let steer = 0;
      if (!this.modalOpen && !this.cutsceneActive && this.viewMode === 'explore') {
        if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) throttle += 1;
        if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) throttle -= 1;
        if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) steer += 1;
        if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) steer -= 1;
        throttle = Math.max(-1, Math.min(1, throttle + this.mobileMoveForward));
        steer = Math.max(-1, Math.min(1, steer + this.mobileMoveRight));
      }
      this.tricycleState = stepCarPhysics(
        this.tricycleState,
        throttle,
        steer,
        dt,
        this.obstacles,
        ISLAND_HALF_EXTENT - 2,
        2.1
      );
      this.playerPos.set(this.tricycleState.x, 0.4, this.tricycleState.z);
      if (!this.rightMouseDragging && !this.leftMouseDragging && !this.shiftLock) {
        let diff = this.tricycleState.yaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-3.2 * dt));
      }
    }

    this.tricycleModel.group.position.set(this.tricycleState.x, 0.12, this.tricycleState.z);
    this.tricycleModel.group.rotation.y = this.tricycleState.yaw;
    this.tricycleModel.frontWheelPivot.rotation.y = this.tricycleState.steerAngle;
    this.tricycleModel.wheels.forEach((w) => {
      w.rotation.x = -this.tricycleState.wheelSpin;
    });
  }

  private updatePlayer(dt: number) {
    if (this.tahoBoostTimer > 0) {
      this.tahoBoostTimer = Math.max(0, this.tahoBoostTimer - dt);
      const sec = Math.ceil(this.tahoBoostTimer);
      if (sec !== this.lastTahoReported) {
        this.lastTahoReported = sec;
        this.callbacks.onTahoBoostChange(sec);
      }
      if (this.tahoBoostTimer === 0) {
        this.playerAvatar.tahoCupMesh.visible = false;
      }
    }

    if (this.isDrivingCar) {
      this.updateCar(dt);
      return;
    }

    if (this.isRidingTricycle()) {
      return;
    }

    if (this.cutsceneActive) {
      let walkDist = 0;
      if (this.cutsceneKind === 'house') {
        const b = BUILDINGS.find((item) => item.id === this.cutsceneBuildingId);
        if (b) {
          const frame = computeHouseCutsceneFrame(
            this.cutsceneTimer,
            b.center.x,
            b.center.z,
            b.width,
            b.depth,
            b.doorSide
          );
          const nextZ = b.center.z + frame.avatarZOffset;
          walkDist = Math.abs(nextZ - this.playerPos.z);
          this.playerPos.z = nextZ;
        }
      } else if (this.cutsceneKind === 'wakeup' && this.cutsceneTimer > 1.2) {
        if (this.playerPos.z > STARTER_HOUSE.center.z + 0.5) {
          const speed = 2.6;
          this.playerPos.z -= speed * dt;
          walkDist = speed * dt;
        }
      }

      if (walkDist > 0.001) {
        this.walkPhase += walkDist * 2.3;
        const swing = Math.sin(this.walkPhase) * 0.72;
        this.playerAvatar.leftLegPivot.rotation.x = swing;
        this.playerAvatar.rightLegPivot.rotation.x = -swing;
        this.playerAvatar.leftArmPivot.rotation.x = -swing * 0.8;
        this.playerAvatar.rightArmPivot.rotation.x = swing * 0.8;
      } else {
        this.playerAvatar.leftLegPivot.rotation.x = dampValue(
          this.playerAvatar.leftLegPivot.rotation.x, 0, 10, dt
        );
        this.playerAvatar.rightLegPivot.rotation.x = dampValue(
          this.playerAvatar.rightLegPivot.rotation.x, 0, 10, dt
        );
        this.playerAvatar.leftArmPivot.rotation.x = dampValue(
          this.playerAvatar.leftArmPivot.rotation.x, 0, 10, dt
        );
        this.playerAvatar.rightArmPivot.rotation.x = dampValue(
          this.playerAvatar.rightArmPivot.rotation.x, 0, 10, dt
        );
      }

      this.playerAvatar.group.position.copy(this.playerPos);
      this.playerAvatar.group.rotation.y = this.playerYaw;
      return;
    }

    let moveForward = 0;
    let moveRight = 0;
    if (!this.modalOpen && this.viewMode === 'explore') {
      if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp'))
        moveForward += 1;
      if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown'))
        moveForward -= 1;
      if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight'))
        moveRight += 1;
      if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft'))
        moveRight -= 1;
      moveForward = Math.max(-1, Math.min(1, moveForward + this.mobileMoveForward));
      moveRight = Math.max(-1, Math.min(1, moveRight + this.mobileMoveRight));
    }

    if (this.flashSpeedTimer > 0) {
      this.flashSpeedTimer = Math.max(0, this.flashSpeedTimer - dt);
    }

    const brakingBack =
      !this.modalOpen &&
      this.viewMode === 'explore' &&
      (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown') || this.mobileMoveForward < -0.2);

    if (
      this.hussExplosionAutoRun &&
      (this.flashSpeedTimer <= 0 || brakingBack || this.flyMode)
    ) {
      this.hussExplosionAutoRun = false;
      if (this.activeEmote === 'huss') {
        this.setEmote(null);
      }
    }

    const hasManualMove = Math.abs(moveForward) > 0.04 || Math.abs(moveRight) > 0.04;
    if (!hasManualMove && this.hussExplosionAutoRun && this.flashSpeedTimer > 0 && !this.modalOpen && this.viewMode === 'explore') {
      moveForward = 1;
    }

    const boostMul =
      (this.tahoBoostTimer > 0 ? MAGTATAHO_CONFIG.speedMultiplier : 1) *
      (this.flashSpeedTimer > 0 ? HUSS_FLASH_SPEED_MULTIPLIER : 1) *
      this.speedMultiplier;
    const maxWalkSpeed = (this.flyMode ? 26 : 14.5) * boostMul;
    let targetVx = 0;
    let targetVz = 0;
    let flyTargetVy = 0;

    const isHussStage3Running =
      this.activeEmote === 'huss' && this.hussExplosionAutoRun && this.flashSpeedTimer > 0;

    if (Math.abs(moveForward) > 0.04 || Math.abs(moveRight) > 0.04) {
      if (this.activeEmote !== null && !isHussStage3Running) this.setEmote(null);
      this.clickTarget = null;
      this.clickRing.visible = false;

      const camFwdX = -Math.sin(this.camYaw);
      const camFwdZ = -Math.cos(this.camYaw);
      const dir = computeCameraRelativeMovement(
        moveForward,
        moveRight,
        camFwdX,
        camFwdZ
      );
      targetVx = dir.x * maxWalkSpeed;
      targetVz = dir.z * maxWalkSpeed;
      if (this.flyMode) {
        flyTargetVy = -Math.sin(this.camPitch) * moveForward * maxWalkSpeed;
      }
    } else if (this.clickTarget && this.viewMode === 'explore' && !this.flyMode) {
      this.hussExplosionAutoRun = false;
      if (this.activeEmote !== null) this.setEmote(null);
      const dx = this.clickTarget.x - this.playerPos.x;
      const dz = this.clickTarget.y - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.45) {
        this.clickTarget = null;
        this.clickRing.visible = false;
      } else {
        targetVx = (dx / dist) * maxWalkSpeed;
        targetVz = (dz / dist) * maxWalkSpeed;
      }
    }

    if (this.flyMode && !this.modalOpen && this.viewMode === 'explore') {
      if (this.keysPressed.has('Space')) flyTargetVy += 20;
      if (
        this.keysPressed.has('KeyC') ||
        this.keysPressed.has('ControlLeft') ||
        this.keysPressed.has('ControlRight')
      ) {
        flyTargetVy -= 20;
      }
      if (this.mobileFlyVertical !== 0) {
        flyTargetVy += this.mobileFlyVertical * 20;
      }
    }

    // Dynamic FOV boost when Admin Super Speed or Huss 10x Flash Speed is active and moving
    if (!this.isScoped && !this.cutsceneActive) {
      const effectiveSpeedMul = this.speedMultiplier * (this.flashSpeedTimer > 0 ? HUSS_FLASH_SPEED_MULTIPLIER : 1);
      const movingFast = effectiveSpeedMul > 1.1 && (moveForward !== 0 || moveRight !== 0 || this.hussExplosionAutoRun);
      const desiredFov = movingFast
        ? clampFov(this.baseFov + Math.min(20, (effectiveSpeedMul - 1) * 3.5))
        : this.baseFov;
      if (Math.abs(this.camera.fov - desiredFov) > 0.25) {
        this.camera.fov = dampValue(this.camera.fov, desiredFov, 10, dt);
        this.camera.updateProjectionMatrix();
      }
    }

    // Snappy Roblox velocity acceleration & friction damping
    const accelLambda = targetVx !== 0 || targetVz !== 0 ? 16 : 18;
    this.playerVelX = dampValue(this.playerVelX, targetVx, accelLambda, dt);
    this.playerVelZ = dampValue(this.playerVelZ, targetVz, accelLambda, dt);

    const nextX = this.playerPos.x + this.playerVelX * dt;
    const nextZ = this.playerPos.z + this.playerVelZ * dt;

    let resolved: { x: number; z: number };
    if (this.noclip) {
      resolved = {
        x: Math.max(-ISLAND_HALF_EXTENT + 1, Math.min(ISLAND_HALF_EXTENT - 1, nextX)),
        z: Math.max(-ISLAND_HALF_EXTENT + 1, Math.min(ISLAND_HALF_EXTENT - 1, nextZ)),
      };
    } else {
      const colRadius = 0.68 * Math.min(1.8, Math.max(0.7, this.avatarScale));
      const moveSteps =
        this.flashSpeedTimer > 0
          ? Math.max(4, Math.min(24, Math.ceil((Math.hypot(this.playerVelX, this.playerVelZ) * dt) / 0.6)))
          : 1;
      const stepDt = dt / moveSteps;
      let rx = this.playerPos.x;
      let rz = this.playerPos.z;
      for (let s = 0; s < moveSteps; s++) {
        const r = resolveObstacleCollision(
          rx + this.playerVelX * stepDt,
          rz + this.playerVelZ * stepDt,
          colRadius,
          this.obstacles,
          ISLAND_HALF_EXTENT
        );
        rx = r.x;
        rz = r.z;
      }
      resolved = { x: rx, z: rz };
      for (let i = 0; i < this.pedestrians.length; i++) {
        const ped = this.pedestrians[i];
        if (ped.mode === 'flung' || ped.mode === 'recover' || ped.mode === 'attacker') continue;
        const dx = resolved.x - ped.x;
        const dz = resolved.z - ped.z;
        const dist = Math.hypot(dx, dz);
        const minSep = 1.25;
        if (dist < minSep && dist > 1e-4) {
          const push = minSep - dist;
          resolved = {
            x: resolved.x + (dx / dist) * push,
            z: resolved.z + (dz / dist) * push,
          };
          // 90% Annoyed "Hey! / Ouch!" vs 10% Red-and-Black Angry Attacker NPC on body collision
          if (ped.mode === 'walk' && ped.bumpCooldown <= 0) {
            const reaction = pickPedestrianCollisionReaction(Math.random());
            if (reaction === 'attacker') {
              ped.mode = 'attacker';
              ped.bumpCooldown = 6.0;
              ped.bubbleKind = 'attacker';
              ped.bubbleText =
                ANGRY_PEDESTRIAN_LINES[ped.id % ANGRY_PEDESTRIAN_LINES.length];
              ped.bubbleTimer = 4.2;
              ped.avatar.group.scale.setScalar(1.06);
              setAvatarAngryAttackerAppearance(
                ped.avatar,
                this.tex,
                true,
                ped.origShirtColor,
                ped.origPantsColor,
                ped.origSkinColor
              );
              this.spawnShockwave(ped.x, ped.y + 0.3, ped.z, 5.5, 0xef4444);
              robloxAudio.playError();
              robloxAudio.playBahVoiceBlip(185, ped.id);
              this.syncAttackerHudState();
            } else {
              ped.mode = 'annoyed';
              ped.stateTimer = 1.9;
              ped.bumpCooldown = 3.5;
              ped.yaw = Math.atan2(dx, dz);
              ped.bubbleKind = 'annoyed';
              ped.bubbleText =
                ANNOYED_PEDESTRIAN_LINES[
                  (ped.id + Math.floor(this.elapsedTime * 3)) %
                    ANNOYED_PEDESTRIAN_LINES.length
                ];
              ped.bubbleTimer = 2.4;
              robloxAudio.playBahVoiceBlip(260, ped.id);
            }
          }
        }
      }
    }

    const stepDist = Math.hypot(
      resolved.x - this.playerPos.x,
      resolved.z - this.playerPos.z
    );
    this.playerPos.x = resolved.x;
    this.playerPos.z = resolved.z;

    const velMag = Math.hypot(this.playerVelX, this.playerVelZ);
    if (this.shiftLock || this.isScoped) {
      const diff = shortestAngleDiff(this.camYaw, this.playerYaw);
      this.playerYaw += diff * (1 - Math.exp(-32 * dt));
    } else if (velMag > 0.8) {
      const targetYaw = Math.atan2(-this.playerVelX, -this.playerVelZ);
      const diff = shortestAngleDiff(targetYaw, this.playerYaw);
      this.playerYaw += diff * (1 - Math.exp(-15 * dt));
    }

    // 3D Flight vs Ground Gravity & Sidewalk Step Height
    const groundFloorY =
      this.currentInsideBuildingId !== null ? 0 : getSidewalkGroundY(this.playerPos.x, this.playerPos.z);
    if (this.flyMode) {
      this.playerVelY = dampValue(this.playerVelY, flyTargetVy, 12, dt);
      this.playerPos.y = Math.max(groundFloorY + 0.4, Math.min(115, this.playerPos.y + this.playerVelY * dt));
      this.isGrounded = false;
    } else if (!this.isGrounded || this.playerVelY !== 0) {
      this.playerVelY -= 30 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= groundFloorY) {
        this.playerPos.y = groundFloorY;
        this.playerVelY = 0;
        this.isGrounded = true;
        this.squashScaleY = 0.82;
        this.squashScaleXZ = 1.16;
      }
    } else {
      this.playerPos.y = dampValue(this.playerPos.y, groundFloorY, 18, dt);
    }

    this.squashScaleY = dampValue(this.squashScaleY, 1, 14, dt);
    this.squashScaleXZ = dampValue(this.squashScaleXZ, 1, 14, dt);
    this.playerAvatar.bodyRoot.scale.set(
      this.squashScaleXZ,
      this.squashScaleY,
      this.squashScaleXZ
    );

    if (this.flyMode) {
      // Hovering Superman / Roblox Flight Pose (+X swings arms forward-up)
      this.playerAvatar.bodyRoot.position.set(0, Math.sin(this.elapsedTime * 5) * 0.14, 0);
      this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
      this.playerAvatar.torsoGroup.rotation.set(velMag > 1.5 ? 0.28 : 0.08, 0, 0);
      this.playerAvatar.leftArmPivot.rotation.set(2.15, 0, -0.22);
      this.playerAvatar.leftElbowPivot.rotation.set(0.32, 0, 0);
      this.playerAvatar.rightArmPivot.rotation.set(this.rifleEquipped ? 1.5 : 2.15, 0, 0.22);
      this.playerAvatar.rightElbowPivot.rotation.set(0.28, 0, 0);
      this.playerAvatar.leftLegPivot.rotation.set(-0.22, 0, -0.08);
      this.playerAvatar.leftKneePivot.rotation.set(-0.15, 0, 0);
      this.playerAvatar.rightLegPivot.rotation.set(-0.18, 0, 0.08);
      this.playerAvatar.rightKneePivot.rotation.set(-0.15, 0, 0);
      this.playerAvatar.headGroup.rotation.set(-0.12, 0, 0);
    } else if (
      this.activeEmote === 'huss' &&
      this.hussExplosionAutoRun &&
      this.flashSpeedTimer > 0
    ) {
      this.emoteTime += dt;
      if (this.isGrounded) {
        this.applyEmoteAnimation(this.playerAvatar, 'huss', this.emoteTime);
      } else {
        this.playerAvatar.leftArmPivot.rotation.set(2.1, 0, -0.2);
        this.playerAvatar.rightArmPivot.rotation.set(2.1, 0, 0.2);
      }
      if (this.emoteTime >= HUSS_STAGE3_END_SEC || this.flashSpeedTimer <= 0) {
        this.hussExplosionAutoRun = false;
        this.setEmote(null);
      }
    } else if (this.activeEmote !== null && this.isGrounded && velMag < 1.2) {
      this.emoteTime += dt;
      this.applyEmoteAnimation(this.playerAvatar, this.activeEmote, this.emoteTime);
      if (this.activeEmote === 'worm') {
        this.wormDustCooldown = Math.max(0, this.wormDustCooldown - dt);
        const wPose = evaluateWormDancePose(this.emoteTime);
        if (wPose.bounceIntensity > 0.32 && this.wormDustCooldown <= 0) {
          this.wormDustCooldown = 0.22;
          for (let k = 0; k < 2; k++) {
            this.spawnVfxParticle(
              this.playerPos.x + (Math.random() - 0.5) * 0.9,
              this.playerPos.y + 0.14,
              this.playerPos.z + (Math.random() - 0.5) * 0.9,
              (Math.random() - 0.5) * 2.2,
              1.6 + Math.random() * 1.4,
              (Math.random() - 0.5) * 2.2,
              k === 0 ? 0xfef3c7 : 0xfacc15,
              7.5,
              0.45,
              0.24,
              0.04,
              4
            );
          }
        }
      } else if (this.activeEmote === 'huss') {
        if (this.emoteTime >= HUSS_STAGE1_END_SEC && this.emoteTime < HUSS_STAGE2_END_SEC) {
          const bIdx = Math.floor((this.emoteTime - HUSS_STAGE1_END_SEC) * 3.0);
          if (bIdx !== this.hussBounceIndex) {
            this.hussBounceIndex = bIdx;
            robloxAudio.playBasketballBounce();
          }
        } else if (this.emoteTime >= HUSS_STAGE2_END_SEC && !this.hussExplosionFired) {
          this.hussExplosionFired = true;
          this.flashSpeedTimer = HUSS_FLASH_DURATION_SEC;
          this.hussExplosionAutoRun = true;
          this.clickTarget = null;
          this.clickRing.visible = false;
          this.cameraShake = Math.min(2.0, this.cameraShake + 0.55);
          this.flashIntensity = 12;
          this.flashLight.position.set(this.playerPos.x, this.playerPos.y + 1.8, this.playerPos.z);
          this.flashLight.color.setHex(0xff7722);
          const launchSpeed = 14.5 * this.speedMultiplier * HUSS_FLASH_SPEED_MULTIPLIER;
          this.playerVelX = -Math.sin(this.camYaw) * launchSpeed;
          this.playerVelZ = -Math.cos(this.camYaw) * launchSpeed;
          this.playerYaw = this.camYaw;
          this.emoteFx.spawnHussExplosion(this.playerPos.x, this.playerPos.y, this.playerPos.z);
          robloxAudio.playHussExplosion();
        } else if (this.emoteTime >= HUSS_STAGE3_END_SEC) {
          this.hussExplosionAutoRun = false;
          this.setEmote(null);
        }
      } else if (this.activeEmote === 'indeum') {
        const iPose = evaluateInDeUmPose(this.emoteTime);
        if (iPose.beat === 2 && this.indeumLastBeat !== 2) {
          this.emoteFx.spawnRing(this.playerPos.x, this.playerPos.y, this.playerPos.z, 0x38bdf8, 4.4, 0.48);
        }
        this.indeumLastBeat = iPose.beat;
      }
    } else if (stepDist > 0.002 && this.isGrounded) {
      this.walkPhase += stepDist * (2.0 / Math.max(0.5, this.avatarScale));
      const swing = Math.sin(this.walkPhase) * 0.72;
      this.playerAvatar.bodyRoot.position.set(0, Math.abs(Math.sin(this.walkPhase)) * 0.08, 0);
      this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
      this.playerAvatar.torsoGroup.rotation.set(0, 0, 0);
      this.playerAvatar.headGroup.rotation.set(0, 0, 0);
      this.playerAvatar.leftLegPivot.rotation.set(swing, 0, 0);
      this.playerAvatar.leftKneePivot.rotation.set(0, 0, 0);
      this.playerAvatar.rightLegPivot.rotation.set(-swing, 0, 0);
      this.playerAvatar.rightKneePivot.rotation.set(0, 0, 0);
      // +X lifts Taho cup & Sniper Rifle cleanly in FRONT (-Z)
      this.playerAvatar.leftArmPivot.rotation.set(
        this.tahoBoostTimer > 0 ? 1.15 : -swing * 0.8,
        0,
        0
      );
      this.playerAvatar.leftElbowPivot.rotation.set(this.tahoBoostTimer > 0 ? 0.55 : 0, 0, 0);
      this.playerAvatar.rightArmPivot.rotation.set(
        this.rifleEquipped ? 1.45 : swing * 0.8,
        0,
        0
      );
      this.playerAvatar.rightElbowPivot.rotation.set(this.rifleEquipped ? 0.2 : 0, 0, 0);
    } else if (!this.isGrounded) {
      this.playerAvatar.bodyRoot.position.set(0, 0, 0);
      this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
      this.playerAvatar.torsoGroup.rotation.set(0, 0, 0);
      this.playerAvatar.headGroup.rotation.set(0, 0, 0);
      this.playerAvatar.leftArmPivot.rotation.set(2.1, 0, 0);
      this.playerAvatar.leftElbowPivot.rotation.set(0.2, 0, 0);
      this.playerAvatar.rightArmPivot.rotation.set(this.rifleEquipped ? 1.55 : 2.1, 0, 0);
      this.playerAvatar.rightElbowPivot.rotation.set(0.2, 0, 0);
      this.playerAvatar.leftLegPivot.rotation.set(0.25, 0, 0);
      this.playerAvatar.leftKneePivot.rotation.set(0, 0, 0);
      this.playerAvatar.rightLegPivot.rotation.set(-0.25, 0, 0);
      this.playerAvatar.rightKneePivot.rotation.set(0, 0, 0);
    } else {
      this.playerAvatar.bodyRoot.position.set(0, dampValue(this.playerAvatar.bodyRoot.position.y, 0, 12, dt), 0);
      this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
      this.playerAvatar.torsoGroup.rotation.x = dampValue(this.playerAvatar.torsoGroup.rotation.x, 0, 12, dt);
      this.playerAvatar.torsoGroup.rotation.z = dampValue(this.playerAvatar.torsoGroup.rotation.z, 0, 12, dt);
      this.playerAvatar.headGroup.rotation.set(0, 0, 0);
      this.playerAvatar.leftLegPivot.rotation.set(dampValue(this.playerAvatar.leftLegPivot.rotation.x, 0, 12, dt), 0, 0);
      this.playerAvatar.leftKneePivot.rotation.set(0, 0, 0);
      this.playerAvatar.rightLegPivot.rotation.set(dampValue(this.playerAvatar.rightLegPivot.rotation.x, 0, 12, dt), 0, 0);
      this.playerAvatar.rightKneePivot.rotation.set(0, 0, 0);
      this.playerAvatar.leftArmPivot.rotation.set(
        dampValue(this.playerAvatar.leftArmPivot.rotation.x, this.tahoBoostTimer > 0 ? 1.15 : 0, 12, dt),
        0,
        0
      );
      this.playerAvatar.leftElbowPivot.rotation.set(this.tahoBoostTimer > 0 ? 0.55 : 0, 0, 0);
      this.playerAvatar.rightArmPivot.rotation.set(
        dampValue(this.playerAvatar.rightArmPivot.rotation.x, this.rifleEquipped ? 1.48 : 0, 12, dt),
        0,
        0
      );
      this.playerAvatar.rightElbowPivot.rotation.set(this.rifleEquipped ? 0.2 : 0, 0, 0);
    }

    // Admin Gold / Pink-Gold Crown Sparkles + Cloud Fly Trail
    if (this.adminRole !== null) {
      this.adminSparkleAccum += dt;
      if (this.adminSparkleAccum >= 0.09) {
        this.adminSparkleAccum = 0;
        const sparkleColor =
          this.adminRole === 'mai'
            ? Math.random() > 0.45
              ? 0xf472b6
              : 0xfde047
            : 0xfacc15;
        this.spawnVfxParticle(
          this.playerPos.x + (Math.random() - 0.5) * 1.4 * this.avatarScale,
          this.playerPos.y + 1.4 * this.avatarScale + Math.random() * 1.2 * this.avatarScale,
          this.playerPos.z + (Math.random() - 0.5) * 1.4 * this.avatarScale,
          (Math.random() - 0.5) * 1.5,
          1.2 + Math.random() * 1.4,
          (Math.random() - 0.5) * 1.5,
          this.flyMode ? 0xf8fafc : sparkleColor,
          -1.0,
          0.65,
          this.flyMode ? 0.55 : 0.24,
          0.04,
          3.5
        );
      }
    }

    this.playerAvatar.group.position.copy(this.playerPos);
    this.playerAvatar.group.rotation.y = this.playerYaw;

    // Check interior building status
    let insideId: number | null = null;
    if (isPointInsideBuilding(this.playerPos.x, this.playerPos.z, STARTER_HOUSE, 0.25)) {
      insideId = STARTER_HOUSE.id;
    } else {
      for (const b of BUILDINGS) {
        if (isPointInsideBuilding(this.playerPos.x, this.playerPos.z, b, 0.25)) {
          insideId = b.id;
          break;
        }
      }
    }

    if (insideId !== this.currentInsideBuildingId) {
      this.currentInsideBuildingId = insideId;
      if (insideId !== null && insideId > 0) {
        this.callbacks.onBuildingChange(insideId);
        if (this.lastCutsceneBuildingId !== insideId) {
          this.startHouseWalkInCutscene(insideId);
        }
      }
    }

    if (this.lastCutsceneBuildingId !== null && insideId === null) {
      const prevB = BUILDINGS.find((b) => b.id === this.lastCutsceneBuildingId);
      if (prevB) {
        const dist = Math.hypot(
          this.playerPos.x - prevB.center.x,
          this.playerPos.z - prevB.center.z
        );
        if (dist > prevB.depth / 2 + 4.0) {
          this.lastCutsceneBuildingId = null;
        }
      }
    }

    if (this.viewMode === 'explore') {
      this.buildingMeshes.forEach((bm) => {
        bm.roofGroup.visible = bm.buildingId !== insideId;
        const bInfo = BUILDINGS.find((item) => item.id === bm.buildingId);
        if (bInfo && bm.leftDoorPivot && bm.rightDoorPivot) {
          const dZ =
            bInfo.doorSide === 'south'
              ? bInfo.center.z + bInfo.depth / 2
              : bInfo.center.z - bInfo.depth / 2;
          const nearDoor =
            insideId === bInfo.id ||
            Math.hypot(this.playerPos.x - bInfo.center.x, this.playerPos.z - dZ) < 10.5;
          const targetAngle = nearDoor ? 1.85 : 0;
          const sign = bInfo.doorSide === 'south' ? 1 : -1;
          bm.leftDoorPivot.rotation.y = dampValue(
            bm.leftDoorPivot.rotation.y,
            sign * targetAngle,
            8,
            dt
          );
          bm.rightDoorPivot.rotation.y = dampValue(
            bm.rightDoorPivot.rotation.y,
            -sign * targetAngle,
            8,
            dt
          );
        }
      });
    }

    if (this.clickRing.visible) {
      const s = 1 + Math.sin(this.elapsedTime * 6) * 0.12;
      this.clickRing.scale.setScalar(s);
    }
  }

  private updatePedestrians(dt: number) {
    const carActive = this.isDrivingCar && Math.abs(this.carState.speed) > 3.2;
    const carRadius = 2.25;

    // Non-merging crowd avoidance, yielding, and sidewalk separation step for all walking pedestrians
    if (this.crowdAgentsCache.length !== this.pedestrians.length) {
      this.crowdAgentsCache = this.pedestrians.map((p) => ({
        id: p.id,
        x: p.x,
        z: p.z,
        yaw: p.yaw,
        speed: p.speed,
        walkPhase: p.walkPhase,
        waypoints: p.waypoints,
        wpIdx: p.wpIdx,
        walking: p.mode === 'walk',
        ignoringSeparation: p.mode === 'flung' || p.mode === 'recover',
      }));
    } else {
      for (let i = 0; i < this.pedestrians.length; i++) {
        const p = this.pedestrians[i];
        const a = this.crowdAgentsCache[i];
        a.x = p.x;
        a.z = p.z;
        a.yaw = p.yaw;
        a.wpIdx = p.wpIdx;
        a.walkPhase = p.walkPhase;
        a.walking = p.mode === 'walk';
        a.ignoringSeparation = p.mode === 'flung' || p.mode === 'recover';
      }
    }
    stepWalkingPedestrians(this.crowdAgentsCache, dt, this.obstacles, 1.32);
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (p.mode === 'walk') {
        const a = this.crowdAgentsCache[i];
        p.x = a.x;
        p.z = a.z;
        p.yaw = a.yaw;
        p.wpIdx = a.wpIdx;
        p.walkPhase = a.walkPhase;
      }
    }

    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];

      if (ped.bumpCooldown > 0) {
        ped.bumpCooldown = Math.max(0, ped.bumpCooldown - dt);
      }
      if (ped.bubbleTimer > 0) {
        ped.bubbleTimer = Math.max(0, ped.bubbleTimer - dt);
        if (ped.bubbleTimer === 0) ped.bubbleText = null;
      }

      if (ped.mode === 'walk') {
        ped.y = getSidewalkGroundY(ped.x, ped.z);

        const dPlayerSq =
          (ped.x - this.playerPos.x) ** 2 + (ped.z - this.playerPos.z) ** 2;

        // Occasional casual Tagalog/English stroll dialogue when player is nearby
        ped.nextCasualTimer -= dt;
        if (ped.nextCasualTimer <= 0) {
          ped.nextCasualTimer = 6.5 + ((ped.id * 1.9 + this.elapsedTime) % 7);
          if (dPlayerSq < 28 * 28 && ped.bubbleTimer <= 0) {
            ped.bubbleKind = 'casual';
            ped.bubbleText =
              CASUAL_PEDESTRIAN_LINES[
                (ped.id + Math.floor(this.elapsedTime)) % CASUAL_PEDESTRIAN_LINES.length
              ];
            ped.bubbleTimer = 2.8;
          }
        }

        // Pedestrian LOD: skip trig limb animations & hide very distant pedestrians in explore view
        const visibleInView = this.viewMode === 'isometric' || dPlayerSq <= 118 * 118;
        if (ped.avatar.group.visible !== visibleInView) {
          ped.avatar.group.visible = visibleInView;
        }
        if (visibleInView && dPlayerSq <= 68 * 68) {
          const swing = Math.sin(ped.walkPhase) * 0.65;
          ped.avatar.leftLegPivot.rotation.x = swing;
          ped.avatar.rightLegPivot.rotation.x = -swing;
          ped.avatar.leftArmPivot.rotation.x = -swing * 0.7;
          ped.avatar.rightArmPivot.rotation.x = swing * 0.7;
        }
        if (visibleInView) {
          ped.avatar.group.position.set(ped.x, ped.y, ped.z);
          ped.avatar.group.rotation.set(0, ped.yaw, 0);
        }

        // Comedic zero-gore Car Hit Check!
        if (carActive) {
          const cdx = ped.x - this.carState.x;
          const cdz = ped.z - this.carState.z;
          if (cdx * cdx + cdz * cdz <= carRadius * carRadius) {
            const fling = computePedestrianFlingVelocity(
              this.carState.x,
              this.carState.z,
              this.carState.speed,
              this.carState.yaw,
              ped.x,
              ped.z
            );
            ped.mode = 'flung';
            ped.vx = fling.vx;
            ped.vy = fling.vy;
            ped.vz = fling.vz;
            ped.spinX = fling.spinX;
            ped.spinZ = fling.spinZ;
            ped.recoverTimer = 2.0;
            robloxAudio.playOof();

            for (let k = 0; k < 7; k++) {
              this.spawnVfxParticle(
                ped.x,
                1.1,
                ped.z,
                (Math.random() - 0.5) * 6,
                2 + Math.random() * 4,
                (Math.random() - 0.5) * 6,
                0xf8fafc,
                4,
                0.7,
                0.65,
                1.4,
                1
              );
            }
          }
        }
      } else if (ped.mode === 'annoyed' || ped.mode === 'chatting') {
        ped.stateTimer -= dt;
        const pdx = this.playerPos.x - ped.x;
        const pdz = this.playerPos.z - ped.z;
        if (Math.hypot(pdx, pdz) > 0.15) {
          ped.yaw = Math.atan2(-pdx, -pdz);
        }
        ped.y = getSidewalkGroundY(ped.x, ped.z);
        ped.avatar.leftLegPivot.rotation.x = dampValue(ped.avatar.leftLegPivot.rotation.x, 0, 12, dt);
        ped.avatar.rightLegPivot.rotation.x = dampValue(ped.avatar.rightLegPivot.rotation.x, 0, 12, dt);
        ped.avatar.leftArmPivot.rotation.x = Math.sin(this.elapsedTime * 7) * 0.25;
        ped.avatar.rightArmPivot.rotation.x =
          ped.mode === 'annoyed' ? 1.15 + Math.sin(this.elapsedTime * 10) * 0.25 : 0.65;
        ped.avatar.group.position.set(ped.x, ped.y, ped.z);
        ped.avatar.group.rotation.set(0, ped.yaw, 0);
        if (ped.stateTimer <= 0) {
          ped.mode = 'walk';
          ped.avatar.leftArmPivot.rotation.x = 0;
          ped.avatar.rightArmPivot.rotation.x = 0;
        }
      } else if (ped.mode === 'attacker') {
        const dx = this.playerPos.x - ped.x;
        const dz = this.playerPos.z - ped.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.75) {
          const chaseSpeed = 8.4;
          ped.x += (dx / dist) * chaseSpeed * dt;
          ped.z += (dz / dist) * chaseSpeed * dt;
          ped.y = getSidewalkGroundY(ped.x, ped.z);
          ped.yaw = Math.atan2(-dx, -dz);
          ped.walkPhase += chaseSpeed * dt * 1.9;
          const swing = Math.sin(ped.walkPhase) * 0.72;
          ped.avatar.leftLegPivot.rotation.x = swing;
          ped.avatar.rightLegPivot.rotation.x = -swing;
          ped.avatar.leftArmPivot.rotation.x = 1.2 - swing * 0.45;
          ped.avatar.rightArmPivot.rotation.x = 1.2 + swing * 0.45;
        } else if (!this.isDrivingCar && !this.isRidingTricycle() && !this.cutsceneActive && !this.flyMode && dist > 1e-3) {
          this.playerVelX = (dx / dist) * 14;
          this.playerVelZ = (dz / dist) * 14;
          this.playerVelY = 7.5;
          this.isGrounded = false;
          ped.x -= (dx / dist) * 3.2;
          ped.z -= (dz / dist) * 3.2;
          robloxAudio.playOof();
        }
        ped.avatar.group.position.set(ped.x, ped.y, ped.z);
        ped.avatar.group.rotation.set(0, ped.yaw, 0);
      } else if (ped.mode === 'flung') {
        ped.vy -= 26 * dt;
        ped.x = Math.max(-ISLAND_HALF_EXTENT + 2, Math.min(ISLAND_HALF_EXTENT - 2, ped.x + ped.vx * dt));
        ped.z = Math.max(-ISLAND_HALF_EXTENT + 2, Math.min(ISLAND_HALF_EXTENT - 2, ped.z + ped.vz * dt));
        ped.y += ped.vy * dt;

        ped.avatar.group.rotation.x += ped.spinX * dt;
        ped.avatar.group.rotation.z += ped.spinZ * dt;

        if (ped.y <= 0.45 && ped.vy < 0) {
          ped.y = 0.45;
          if (Math.abs(ped.vy) > 5.5) {
            ped.vy = -ped.vy * 0.35;
            ped.vx *= 0.55;
            ped.vz *= 0.55;
          } else {
            ped.mode = 'recover';
            ped.recoverTimer = 2.0;
            ped.avatar.group.rotation.set(Math.PI / 2, ped.yaw, 0);
          }
        }
        ped.avatar.group.position.set(ped.x, ped.y, ped.z);
      } else {
        // 'recover': lying comedically or respawning cleanly back onto sidewalk route
        ped.recoverTimer -= dt;
        if (ped.recoverTimer <= 0) {
          ped.mode = 'walk';
          ped.y = getSidewalkGroundY(ped.x, ped.z);
          ped.avatar.group.visible = true;
          ped.avatar.group.position.set(ped.x, ped.y, ped.z);
          ped.avatar.group.rotation.set(0, ped.yaw, 0);
        }
      }
    }
  }

  private updateWorldAnimations(dt: number) {
    // 1. Day/Night Cycle progression (10 minutes = 600s) - throttled lighting sweep
    if (!this.freezeTime) {
      this.dayNightProgress = (this.dayNightProgress + dt / DAY_NIGHT_CYCLE_SECONDS) % 1;
    }
    const dnState = computeDayNightState(this.dayNightProgress);
    if (Math.abs(this.dayNightProgress - this.lastLitProgress) >= 0.0006) {
      this.applyDayNightLighting(dnState);
    } else if (this.currentLampActive > 0.02) {
      this.updateStreetLampSpotPool();
    }

    // 2. Ocean / River / Waterfall flow + mist particles
    this.tex.waterTexture.offset.y -= dt * 0.65;
    if (this.waterfallMat.map && this.waterfallMat.map !== this.tex.waterTexture) {
      this.waterfallMat.map.offset.y -= dt * 1.4;
    }
    this.waterfallMistAccum += dt;
    if (this.waterfallMistAccum >= 0.16) {
      this.waterfallMistAccum = 0;
      this.spawnVfxParticle(
        (Math.random() - 0.5) * 8,
        0.9,
        -95.5 + (Math.random() - 0.5) * 2.5,
        (Math.random() - 0.5) * 2.2,
        1.4 + Math.random() * 1.8,
        Math.random() * 1.6,
        0xe0f2fe,
        0.5,
        1.1,
        0.75,
        2.2,
        1.0
      );
    }

    this.riverRipples.forEach((r) => {
      r.mesh.position.z += r.speed * dt;
      if (r.mesh.position.z > 125) r.mesh.position.z = -125;
      const pulse = 0.8 + ((this.elapsedTime * 1.4 + r.speed) % 1.2);
      r.mesh.scale.setScalar(pulse);
    });

    // 3. Car Hood Open Animation
    const targetHood = this.rifleEquipped ? 0.95 : 0;
    this.hoodOpenAmount = dampValue(this.hoodOpenAmount, targetHood, 11, dt);
    this.carModel.hoodPivot.rotation.x = this.hoodOpenAmount;

    // 4. Shoot cooldown & muzzle flash
    if (this.shootCooldown > 0) this.shootCooldown = Math.max(0, this.shootCooldown - dt);
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) this.muzzleFlashMesh.visible = false;
    }

    // 5. Volcano Eruptions (every 8s) & Night-Enhanced Lava Glow
    this.volcanoLavaMat.emissiveIntensity =
      1.2 + dnState.nightGlow * 0.95 + Math.sin(this.elapsedTime * 3.5) * 0.35;
    this.volcanoEruptionTimer -= dt;
    if (this.volcanoEruptionTimer <= 0) {
      this.volcanoEruptionTimer = VOLCANO_CONFIG.eruptionIntervalSec;
      this.triggerExplosionFx(
        VOLCANO_CONFIG.x,
        VOLCANO_CONFIG.height + 1.0,
        VOLCANO_CONFIG.z,
        1.7,
        true
      );
    }

    // 6. Interactive Roblox TNT Bomb
    if (this.tntState === 'armed') {
      this.tntTimer -= dt;
      this.tntTickSoundAccum += dt;
      const blinkFast = Math.sin(this.elapsedTime * 22) > 0;
      this.tntBlinkMat.emissiveIntensity = blinkFast ? 2.5 : 0.25;
      const pulse = 1 + (blinkFast ? 0.08 : 0);
      this.tntGroup.scale.setScalar(pulse);
      if (this.tntTickSoundAccum >= 0.45) {
        this.tntTickSoundAccum = 0;
        robloxAudio.playFuseTick();
      }
      if (this.tntTimer <= 0) {
        this.tntState = 'cooldown';
        this.tntTimer = TNT_BOMB_CONFIG.respawnSec;
        this.tntGroup.visible = false;
        this.tntGroup.scale.setScalar(1);
        this.triggerExplosionFx(TNT_BOMB_CONFIG.x, 1.4, TNT_BOMB_CONFIG.z, 1.35, false);
      }
    } else if (this.tntState === 'cooldown') {
      this.tntTimer -= dt;
      if (this.tntTimer <= 0) {
        this.tntState = 'ready';
        this.tntGroup.visible = true;
      }
    } else {
      this.tntBlinkMat.emissiveIntensity = 0.5 + Math.sin(this.elapsedTime * 3) * 0.25;
    }

    // 7. Magtataho Vendor, Wooden Stable Horse & 4 Grazing Carabaos
    this.magtatahoAvatar.bodyRoot.position.y = Math.abs(Math.sin(this.elapsedTime * 3.2)) * 0.08;
    this.magtatahoAvatar.rightArmPivot.rotation.x = 0.35 + Math.sin(this.elapsedTime * 4) * 0.2;

    this.horseModel.headPivot.rotation.x = Math.sin(this.elapsedTime * 2.2) * 0.16;
    this.horseModel.tailPivot.rotation.z = Math.sin(this.elapsedTime * 3.8) * 0.28;
    this.horseModel.legPivots[0].rotation.x = Math.max(0, Math.sin(this.elapsedTime * 2.5) * 0.22);

    this.carabaos.forEach((cb, idx) => {
      cb.angle += cb.speed * dt;
      const cx = cb.walkCenterX + Math.cos(cb.angle) * cb.walkRadius;
      const cz = cb.walkCenterZ + Math.sin(cb.angle) * cb.walkRadius;
      const dSq = (cx - this.playerPos.x) ** 2 + (cz - this.playerPos.z) ** 2;
      const vis = this.viewMode === 'isometric' || dSq <= 115 * 115;
      if (cb.group.visible !== vis) cb.group.visible = vis;
      if (!vis) return;
      const nextAng = cb.angle + (cb.speed >= 0 ? 0.08 : -0.08);
      const tx = cb.walkCenterX + Math.cos(nextAng) * cb.walkRadius;
      const tz = cb.walkCenterZ + Math.sin(nextAng) * cb.walkRadius;
      cb.group.position.set(cx, 0, cz);
      cb.group.lookAt(tx, 0, tz);
      if (dSq <= 68 * 68) {
        const stride = Math.sin(this.elapsedTime * 4.2 + idx) * 0.26;
        cb.legPivots[0].rotation.x = stride;
        cb.legPivots[1].rotation.x = -stride;
        cb.legPivots[2].rotation.x = -stride;
        cb.legPivots[3].rotation.x = stride;
        cb.headPivot.rotation.x = Math.sin(this.elapsedTime * 1.8 + idx) * 0.14;
        cb.tailPivot.rotation.z = Math.sin(this.elapsedTime * 4.5 + idx) * 0.25;
      }
    });

    // 7B. Hostile Red & Black Attacker NPC (auto 20 min spawn + active chase)
    if (!this.attackerActive) {
      this.attackerSpawnTimer -= dt;
      if (this.attackerSpawnTimer <= 0) {
        this.spawnAttackerNow();
      }
    } else {
      const dx = this.playerPos.x - this.attackerPos.x;
      const dz = this.playerPos.z - this.attackerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.85) {
        const chaseSpeed = 8.4;
        this.attackerPos.x += (dx / dist) * chaseSpeed * dt;
        this.attackerPos.z += (dz / dist) * chaseSpeed * dt;
        this.attackerYaw = Math.atan2(-dx, -dz);
        this.attackerWalkPhase += chaseSpeed * dt * 1.9;
        const swing = Math.sin(this.attackerWalkPhase) * 0.72;
        this.attackerAvatar.leftLegPivot.rotation.x = swing;
        this.attackerAvatar.rightLegPivot.rotation.x = -swing;
        this.attackerAvatar.leftArmPivot.rotation.x = 1.15 - swing * 0.45;
        this.attackerAvatar.rightArmPivot.rotation.x = 1.15 + swing * 0.45;
      } else if (!this.isDrivingCar && !this.cutsceneActive && !this.flyMode && dist > 1e-3) {
        // Gentle comedic bump knockback (zero gore)
        this.playerVelX = (dx / dist) * 14;
        this.playerVelZ = (dz / dist) * 14;
        this.playerVelY = 7.5;
        this.isGrounded = false;
        this.attackerPos.x -= (dx / dist) * 3.5;
        this.attackerPos.z -= (dz / dist) * 3.5;
        robloxAudio.playOof();
      }
      this.attackerAvatar.group.position.copy(this.attackerPos);
      this.attackerAvatar.group.rotation.y = this.attackerYaw;
    }

    // 7C. Snap pooled real streetlamp SpotLights to nearest lamps at night/dusk
    this.updateStreetLampSpotPool();

    // 8. 14 Animated Flying Birds
    this.birds.forEach((b) => {
      if (!b.alive) {
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.alive = true;
          b.group.visible = true;
        }
        return;
      }
      b.angle += b.angularSpeed * dt;
      b.flapPhase += dt * 11;
      const nx = b.centerX + Math.cos(b.angle) * b.radiusX;
      const nz = b.centerZ + Math.sin(b.angle) * b.radiusZ;
      const ny = b.altitude + Math.sin(b.angle * 3) * 1.4;
      const lookX = b.centerX + Math.cos(b.angle + b.angularSpeed * 0.1) * b.radiusX;
      const lookZ = b.centerZ + Math.sin(b.angle + b.angularSpeed * 0.1) * b.radiusZ;
      b.group.position.set(nx, ny, nz);
      b.group.lookAt(lookX, ny, lookZ);
      const flap = Math.sin(b.flapPhase) * 0.65;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    });

    // 9. Update VFX Particle Pool, Shockwaves, Tracers & PointLight Flash
    if (this.flashIntensity > 0.05) {
      this.flashIntensity = dampValue(this.flashIntensity, 0, 7, dt);
      this.flashLight.intensity = this.flashIntensity;
    } else {
      this.flashLight.intensity = 0;
    }
    if (this.cameraShake > 0.005) {
      this.cameraShake = dampValue(this.cameraShake, 0, 8, dt);
    } else {
      this.cameraShake = 0;
    }

    for (let i = 0; i < this.vfxParticles.length; i++) {
      const p = this.vfxParticles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.mesh.position.y < 0.2 && p.vy < 0) {
        p.mesh.position.y = 0.2;
        p.vy *= -0.3;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }
      p.mesh.rotation.x += p.spinSpeed * dt;
      p.mesh.rotation.y += p.spinSpeed * dt;
      const frac = p.age / p.maxAge;
      const s = p.startScale + (p.endScale - p.startScale) * frac;
      p.mesh.scale.setScalar(Math.max(0.05, s));
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - frac);
    }

    for (let i = 0; i < this.shockwaves.length; i++) {
      const s = this.shockwaves[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const frac = s.age / s.maxAge;
      s.mesh.scale.setScalar(1 + frac * s.maxRadius);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - frac));
    }

    for (let i = 0; i < this.tracers.length; i++) {
      const t = this.tracers[i];
      if (!t.active) continue;
      t.age += dt;
      if (t.age >= t.maxAge) {
        t.active = false;
        t.mesh.visible = false;
        continue;
      }
      (t.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t.age / t.maxAge;
    }

    // 10. Giant + Small Waving Philippine Flags (throttled to ~24Hz & culled by distance)
    this.flagWaveAccum += dt;
    if (this.flagWaveAccum >= 0.04) {
      this.flagWaveAccum = 0;
      const iso = this.viewMode === 'isometric';
      if (this.giantFlagMesh && (iso || this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z < 125 * 125)) {
        const posAttr = this.giantFlagMesh.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const edgeRatio = Math.max(0, (x + 7) / 14);
          const wave = Math.sin(this.elapsedTime * 3.8 - x * 0.55) * edgeRatio * 0.92;
          posAttr.setZ(i, wave);
        }
        posAttr.needsUpdate = true;
      }

      if (this.smallFlagMesh && (iso || Math.hypot(this.playerPos.x - 56, this.playerPos.z - 36) < 90)) {
        const posAttr = this.smallFlagMesh.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const wave = Math.sin(this.elapsedTime * 4.5 - x * 2.2) * ((x + 1.4) / 2.8) * 0.18;
          posAttr.setZ(i, wave);
        }
        posAttr.needsUpdate = true;
      }
    }

    this.npcModels.forEach((entry) => {
      const isTalking = entry.info.id === this.talkingNpcId;
      const isFocused = entry.info.id === this.focusedNpcId;
      if (isTalking) {
        entry.avatar.mouthMesh.visible = true;
        entry.avatar.mouthMesh.scale.y = 1 + Math.abs(Math.sin(this.elapsedTime * 28)) * 3.4;
        entry.avatar.headGroup.rotation.x = Math.sin(this.elapsedTime * 10) * 0.08;
        entry.avatar.headGroup.rotation.z = Math.sin(this.elapsedTime * 7) * 0.06;
        entry.avatar.rightArmPivot.rotation.x = 0.45 + Math.sin(this.elapsedTime * 8) * 0.25;
        entry.avatar.leftArmPivot.rotation.x = 0.25 + Math.cos(this.elapsedTime * 6) * 0.18;
      } else {
        entry.avatar.mouthMesh.visible = false;
        entry.avatar.headGroup.rotation.x = dampValue(entry.avatar.headGroup.rotation.x, 0, 10, dt);
        entry.avatar.headGroup.rotation.z = dampValue(entry.avatar.headGroup.rotation.z, 0, 10, dt);
        entry.avatar.rightArmPivot.rotation.x = dampValue(entry.avatar.rightArmPivot.rotation.x, 0, 10, dt);
        entry.avatar.leftArmPivot.rotation.x = dampValue(entry.avatar.leftArmPivot.rotation.x, 0, 10, dt);
        if (!isFocused) {
          entry.avatar.group.rotation.y = dampValue(entry.avatar.group.rotation.y, entry.baseYaw, 6, dt);
        }
      }
    });

    // 11. Ambient Town Traffic & Sky Clouds
    this.vehicles.forEach((v) => {
      const pts = v.route;
      const totalSegs = pts.length;
      v.progress = (v.progress + (v.speed * dt) / 670) % 1;
      const scaled = v.progress * totalSegs;
      const idx = Math.floor(scaled) % totalSegs;
      const nextIdx = (idx + 1) % totalSegs;
      const frac = scaled - Math.floor(scaled);
      const a = pts[idx];
      const b = pts[nextIdx];
      const x = a.x + (b.x - a.x) * frac;
      const z = a.z + (b.z - a.z) * frac;
      v.group.position.set(x, 0.1, z);
      v.group.lookAt(b.x, 0.1, b.z);
    });

    this.clouds.forEach((c) => {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 145) c.group.position.x = -145;
    });

    const hussPose =
      this.activeEmote === 'huss' && !this.isDrivingCar && !this.isRidingTricycle()
        ? evaluateHussEmotePose(this.emoteTime)
        : null;
    this.emoteFx.update(dt, this.elapsedTime, {
      playerX: this.playerPos.x,
      playerY: this.playerPos.y,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      avatarScale: 0.94 * this.avatarScale,
      hSpeed: Math.hypot(this.playerVelX, this.playerVelZ),
      ballVisible: Boolean(hussPose?.ballVisible),
      ballLocalX: hussPose?.ballLocalX ?? 0,
      ballLocalY: hussPose?.ballLocalY ?? 0.8,
      blueAuraActive: Boolean(hussPose && hussPose.stage === 2),
      flashActive: this.flashSpeedTimer > 0 && !this.isDrivingCar && !this.isRidingTricycle(),
    });

    // 12. Remote Multiplayer Avatars Interpolation, Size Scaling, Fly & Emotes
    this.remoteAvatars.forEach((entry) => {
      const s = entry.state;
      const g = entry.avatar.group;
      g.position.x = dampValue(g.position.x, s.x, 14, dt);
      g.position.y = dampValue(g.position.y, s.y, 14, dt);
      g.position.z = dampValue(g.position.z, s.z, 14, dt);
      g.rotation.y = s.yaw;
      g.scale.setScalar(0.94 * (s.inCar ? 1 : s.avatarScale || 1));

      if (s.flyMode) {
        entry.avatar.bodyRoot.position.set(0, 0, 0);
        entry.avatar.bodyRoot.rotation.set(0, 0, 0);
        entry.avatar.torsoGroup.rotation.set(0.18, 0, 0);
        entry.avatar.leftArmPivot.rotation.set(2.1, 0, -0.2);
        entry.avatar.rightArmPivot.rotation.set(2.1, 0, 0.2);
        entry.avatar.leftLegPivot.rotation.set(-0.2, 0, 0);
        entry.avatar.rightLegPivot.rotation.set(-0.2, 0, 0);
      } else if (s.emote) {
        entry.emoteTime += dt;
        this.applyEmoteAnimation(entry.avatar, s.emote, entry.emoteTime);
      } else if (s.walking) {
        entry.walkPhase += dt * 11;
        const sw = Math.sin(entry.walkPhase) * 0.7;
        entry.avatar.torsoGroup.rotation.set(0, 0, 0);
        entry.avatar.leftKneePivot.rotation.set(0, 0, 0);
        entry.avatar.rightKneePivot.rotation.set(0, 0, 0);
        entry.avatar.leftElbowPivot.rotation.set(0, 0, 0);
        entry.avatar.rightElbowPivot.rotation.set(0, 0, 0);
        entry.avatar.leftLegPivot.rotation.set(sw, 0, 0);
        entry.avatar.rightLegPivot.rotation.set(-sw, 0, 0);
        entry.avatar.leftArmPivot.rotation.set(-sw * 0.75, 0, 0);
        entry.avatar.rightArmPivot.rotation.set(sw * 0.75, 0, 0);
      } else {
        entry.avatar.bodyRoot.rotation.set(0, 0, 0);
        entry.avatar.bodyRoot.position.set(0, 0, 0);
        entry.avatar.torsoGroup.rotation.set(0, 0, 0);
        entry.avatar.leftLegPivot.rotation.set(0, 0, 0);
        entry.avatar.leftKneePivot.rotation.set(0, 0, 0);
        entry.avatar.rightLegPivot.rotation.set(0, 0, 0);
        entry.avatar.rightKneePivot.rotation.set(0, 0, 0);
        entry.avatar.leftArmPivot.rotation.set(0, 0, 0);
        entry.avatar.leftElbowPivot.rotation.set(0, 0, 0);
        entry.avatar.rightArmPivot.rotation.set(0, 0, 0);
        entry.avatar.rightElbowPivot.rotation.set(0, 0, 0);
      }
    });

    // 13. Throttled Local Multiplayer State Broadcast (~15Hz)
    this.netBroadcastAccum += dt;
    if (this.netBroadcastAccum >= 0.066) {
      this.netBroadcastAccum = 0;
      const walking = Math.hypot(this.playerVelX, this.playerVelZ) > 0.8;
      this.callbacks.onLocalPlayerBroadcast?.({
        x: this.playerPos.x,
        y: this.playerPos.y,
        z: this.playerPos.z,
        yaw: this.playerYaw,
        walking,
        inCar: this.isDrivingCar,
        carX: this.carState.x,
        carZ: this.carState.z,
        carYaw: this.carState.yaw,
        emote: this.activeEmote,
        tahoCup: this.tahoBoostTimer > 0,
        rifleEquipped: this.rifleEquipped,
        avatarScale: this.avatarScale,
        flyMode: this.flyMode,
      });
    }
  }

  private updateCamera(dt: number) {
    if (this.viewMode === 'isometric') {
      this.isoControls.update();
      return;
    }

    if (this.cutsceneActive) {
      this.cutsceneTimer += dt;
      if (this.cutsceneKind === 'wakeup') {
        const t = Math.min(1, this.cutsceneTimer / 2.8);
        _desiredCamPos.set(
          STARTER_HOUSE.center.x - 5.2 + t * 2.8,
          3.1 + t * 0.4,
          STARTER_HOUSE.center.z + 5.2 - t * 1.8
        );
        _desiredTarget.set(
          this.playerPos.x + 1.4,
          1.7,
          STARTER_HOUSE.center.z - 7.0
        );
        this.camera.position.x = dampValue(this.camera.position.x, _desiredCamPos.x, 3.5, dt);
        this.camera.position.y = dampValue(this.camera.position.y, _desiredCamPos.y, 3.5, dt);
        this.camera.position.z = dampValue(this.camera.position.z, _desiredCamPos.z, 3.5, dt);
        this.camTargetPos.x = dampValue(this.camTargetPos.x, _desiredTarget.x, 3.5, dt);
        this.camTargetPos.y = dampValue(this.camTargetPos.y, _desiredTarget.y, 3.5, dt);
        this.camTargetPos.z = dampValue(this.camTargetPos.z, _desiredTarget.z, 3.5, dt);
        this.camera.lookAt(this.camTargetPos);
        if (this.cutsceneTimer >= 2.85) this.endCutscene();
        return;
      }

      if (!this.cutsceneSwapped && this.cutsceneTimer >= 0.48) {
        this.cutsceneSwapped = true;
        this.placeAvatarInsideDoorwayForWalkIn(this.cutsceneBuildingId);
      }

      const b = BUILDINGS.find((item) => item.id === this.cutsceneBuildingId);
      if (b) {
        const frame = computeHouseCutsceneFrame(
          this.cutsceneTimer,
          b.center.x,
          b.center.z,
          b.width,
          b.depth,
          b.doorSide
        );

        const bm = this.buildingMeshes.find((m) => m.buildingId === b.id);
        if (bm) {
          this.setBuildingDoorsAngle(bm, b.doorSide, frame.doorAngleRad);
          // Hide roof cleanly once camera crosses inside threshold
          bm.roofGroup.visible = this.cutsceneTimer < 1.15;
        }

        this.camera.position.x = dampValue(this.camera.position.x, frame.camPos.x, 8.5, dt);
        this.camera.position.y = dampValue(this.camera.position.y, frame.camPos.y, 8.5, dt);
        this.camera.position.z = dampValue(this.camera.position.z, frame.camPos.z, 8.5, dt);
        this.camTargetPos.x = dampValue(this.camTargetPos.x, frame.camTarget.x, 9.5, dt);
        this.camTargetPos.y = dampValue(this.camTargetPos.y, frame.camTarget.y, 9.5, dt);
        this.camTargetPos.z = dampValue(this.camTargetPos.z, frame.camTarget.z, 9.5, dt);
        this.camera.lookAt(this.camTargetPos);

        if (frame.done || this.cutsceneTimer >= HOUSE_CUTSCENE_DURATION_SEC) {
          this.endCutscene();
        }
      }
      return;
    }

    if (this.focusedNpcId !== null) {
      this.camera.position.x = dampValue(this.camera.position.x, this.npcZoomPos.x, 8.5, dt);
      this.camera.position.y = dampValue(this.camera.position.y, this.npcZoomPos.y, 8.5, dt);
      this.camera.position.z = dampValue(this.camera.position.z, this.npcZoomPos.z, 8.5, dt);
      this.camTargetPos.x = dampValue(this.camTargetPos.x, this.npcZoomTarget.x, 8.5, dt);
      this.camTargetPos.y = dampValue(this.camTargetPos.y, this.npcZoomTarget.y, 8.5, dt);
      this.camTargetPos.z = dampValue(this.camTargetPos.z, this.npcZoomTarget.z, 8.5, dt);
      this.camera.lookAt(this.camTargetPos);
      return;
    }

    if (this.isCameraZoomingToScreen) {
      this.camera.position.x = dampValue(this.camera.position.x, this.screenZoomPos.x, 9, dt);
      this.camera.position.y = dampValue(this.camera.position.y, this.screenZoomPos.y, 9, dt);
      this.camera.position.z = dampValue(this.camera.position.z, this.screenZoomPos.z, 9, dt);
      this.camTargetPos.x = dampValue(this.camTargetPos.x, this.screenZoomTarget.x, 9, dt);
      this.camTargetPos.y = dampValue(this.camTargetPos.y, this.screenZoomTarget.y, 9, dt);
      this.camTargetPos.z = dampValue(this.camTargetPos.z, this.screenZoomTarget.z, 9, dt);
      this.camera.lookAt(this.camTargetPos);
      return;
    }

    // Sniper Scope First-Person Clear View (avatar hidden & eyePos pushed cleanly ahead)
    if (this.isScoped) {
      const lookDirX = -Math.sin(this.camYaw) * Math.cos(this.camPitch);
      const lookDirY = -Math.sin(this.camPitch);
      const lookDirZ = -Math.cos(this.camYaw) * Math.cos(this.camPitch);
      _scopedEye.set(
        this.playerPos.x + lookDirX * 0.65,
        this.playerPos.y + 2.45 * this.avatarScale,
        this.playerPos.z + lookDirZ * 0.65
      );
      _scopedTarget.set(
        _scopedEye.x + lookDirX * 45,
        _scopedEye.y + lookDirY * 45,
        _scopedEye.z + lookDirZ * 45
      );
      this.camera.position.copy(_scopedEye);
      this.camera.lookAt(_scopedTarget);
      return;
    }

    const effectiveDist = this.getEffectiveCamDistance();
    const shoulder = computeShiftLockCameraOffset(
      this.camYaw,
      effectiveDist,
      this.shiftLock,
      this.isDrivingCar,
      this.isRidingTricycle(),
      this.isScoped,
      this.avatarScale
    );
    this.shoulderRightOffset = dampValue(
      this.shoulderRightOffset,
      shoulder.offsetDist,
      18,
      dt
    );
    const shiftX = shoulder.rightX * this.shoulderRightOffset;
    const shiftZ = shoulder.rightZ * this.shoulderRightOffset;

    _desiredTarget.set(
      this.playerPos.x + shiftX,
      this.playerPos.y +
        (this.isDrivingCar ? 2.8 : this.isRidingTricycle() ? 2.2 : 2.1 * this.avatarScale),
      this.playerPos.z + shiftZ
    );
    const followLambda = this.shiftLock ? 32 : 14;
    this.camTargetPos.x = dampValue(this.camTargetPos.x, _desiredTarget.x, followLambda, dt);
    this.camTargetPos.y = dampValue(this.camTargetPos.y, _desiredTarget.y, followLambda, dt);
    this.camTargetPos.z = dampValue(this.camTargetPos.z, _desiredTarget.z, followLambda, dt);

    const pitchedPos = this.computePitchPreservingCamPos(effectiveDist);
    const shakeX = this.cameraShake * (Math.random() - 0.5);
    const shakeY = this.cameraShake * (Math.random() - 0.5);
    _desiredCamPos.set(
      pitchedPos.x + shakeX,
      Math.max(0.55, pitchedPos.y + shakeY),
      pitchedPos.z
    );
    this.clampCameraInsideActiveRoom(_desiredCamPos);

    const camLambda = this.shiftLock ? 34 : 15;
    this.camera.position.x = dampValue(this.camera.position.x, _desiredCamPos.x, camLambda, dt);
    this.camera.position.y = dampValue(this.camera.position.y, _desiredCamPos.y, camLambda, dt);
    this.camera.position.z = dampValue(this.camera.position.z, _desiredCamPos.z, camLambda, dt);
    this.camera.lookAt(this.camTargetPos);
  }

  private renderImmediate() {
    if (this.destroyed) return;
    this.updateCamera(0.016);
    this.renderer.render(this.scene, this.camera);
    this.emitScreenProjections();
  }

  private emitScreenProjections() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w <= 0 || h <= 0) return;

    if (this.viewMode === 'isometric') {
      const sigParts = ['iso'];
      const projected: ProjectedBubble[] = BUILDINGS.map((b) => {
        _projVec.set(b.bubbleOffset.x, b.bubbleOffset.y, b.bubbleOffset.z);
        _projVec.project(this.camera);
        const visible =
          _projVec.z >= -1 &&
          _projVec.z <= 1 &&
          _projVec.x >= -1.05 &&
          _projVec.x <= 1.05 &&
          _projVec.y >= -1.05 &&
          _projVec.y <= 1.05;
        const x = ((_projVec.x + 1) / 2) * w;
        const y = ((-_projVec.y + 1) / 2) * h;
        sigParts.push(`${b.id}:${Math.round(x)}:${Math.round(y)}:${visible ? 1 : 0}`);
        return {
          buildingId: b.id,
          x,
          y,
          visible,
        };
      });
      const nextSig = sigParts.join('|');
      if (nextSig !== this.lastProjSignature) {
        this.lastProjSignature = nextSig;
        this.callbacks.onProjectIsometricBubbles(projected);
        this.nearestTarget = null;
        this.callbacks.onProjectExploreOverlay(null, [], [], [], null);
      }
      return;
    }

    let promptProj: ExplorePromptProjection | null = null;
    if (!this.isDrivingCar && !this.isRidingTricycle() && !this.cutsceneActive && this.focusedNpcId === null) {
      let hitTarget =
        findNearestInteractable(
          this.playerPos.x,
          this.playerPos.z,
          this.interactables,
          8.0
        )?.target ?? null;

      if (
        this.tricycleStatus === 'stopped' &&
        Math.hypot(this.playerPos.x - this.tricycleState.x, this.playerPos.z - this.tricycleState.z) <= 13.5 &&
        (!hitTarget || this.activeEmote === 'para')
      ) {
        hitTarget = this.tricycleInteractable;
      }

      if (!hitTarget && this.currentInsideBuildingId === null) {
        hitTarget = this.findNearestTalkingPedestrianTarget();
      }

      this.nearestTarget = hitTarget;

      if (hitTarget) {
        _projVec.set(hitTarget.x, hitTarget.y, hitTarget.z);
        _projVec.project(this.camera);
        promptProj = {
          target: hitTarget,
          x: ((_projVec.x + 1) / 2) * w,
          y: ((-_projVec.y + 1) / 2) * h,
          visible: _projVec.z >= -1 && _projVec.z <= 1,
        };
      }
    } else {
      this.nearestTarget = null;
    }

    const npcAnchors: ProjectedNpcAnchor[] = this.npcModels.map((n) => {
      _projVec.copy(n.anchor).project(this.camera);
      const inSameBuilding = this.currentInsideBuildingId === n.info.buildingId;
      const isFocused = this.focusedNpcId === n.info.id;
      const visible =
        (isFocused || inSameBuilding) &&
        _projVec.z >= -1 &&
        _projVec.z <= 1 &&
        _projVec.x >= -1.05 &&
        _projVec.x <= 1.05 &&
        _projVec.y >= -1.05 &&
        _projVec.y <= 1.05;
      return {
        npcId: n.info.id,
        buildingId: n.info.buildingId,
        name: n.info.name,
        role: n.info.role,
        x: ((_projVec.x + 1) / 2) * w,
        y: ((-_projVec.y + 1) / 2) * h,
        visible,
      };
    });

    // Project remote player floating nametags
    const remoteTags: ProjectedPlayerTag[] = [];
    this.remoteAvatars.forEach((entry) => {
      const role = entry.state.adminRole ?? getAdminRole(entry.state.username);
      _projVec.set(
        entry.avatar.group.position.x,
        entry.avatar.group.position.y + 3.2 * (entry.state.avatarScale || 1),
        entry.avatar.group.position.z
      );
      _projVec.project(this.camera);
      const visible =
        _projVec.z >= -1 &&
        _projVec.z <= 1 &&
        _projVec.x >= -1.02 &&
        _projVec.x <= 1.02 &&
        _projVec.y >= -1.02 &&
        _projVec.y <= 1.02;
      remoteTags.push({
        id: entry.state.peerId,
        username: entry.state.username,
        isAdmin: entry.state.isAdmin,
        adminRole: role,
        x: ((_projVec.x + 1) / 2) * w,
        y: ((-_projVec.y + 1) / 2) * h,
        visible,
      });
    });

    // Project Magtataho "Tahooo!" callout, TNT fuse timer, Attacker alert, & Talking/Angry Pedestrians
    const callouts: ProjectedWorldCallout[] = [];
    const distTaho = Math.hypot(
      this.playerPos.x - MAGTATAHO_CONFIG.x,
      this.playerPos.z - MAGTATAHO_CONFIG.z
    );
    if (distTaho < 48) {
      _projVec.set(MAGTATAHO_CONFIG.x, 3.35, MAGTATAHO_CONFIG.z).project(this.camera);
      callouts.push({
        id: 'taho-callout',
        text: MAGTATAHO_CONFIG.calloutText,
        x: ((_projVec.x + 1) / 2) * w,
        y: ((-_projVec.y + 1) / 2) * h,
        visible: _projVec.z >= -1 && _projVec.z <= 1,
      });
    }

    if (this.tntState === 'armed') {
      _projVec.set(TNT_BOMB_CONFIG.x, 3.2, TNT_BOMB_CONFIG.z).project(this.camera);
      callouts.push({
        id: 'tnt-fuse',
        text: `💣 TNT: ${this.tntTimer.toFixed(1)}s`,
        x: ((_projVec.x + 1) / 2) * w,
        y: ((-_projVec.y + 1) / 2) * h,
        visible: _projVec.z >= -1 && _projVec.z <= 1,
      });
    }

    if (this.attackerActive) {
      _projVec.set(this.attackerPos.x, 3.6, this.attackerPos.z).project(this.camera);
      callouts.push({
        id: 'attacker-alert',
        text: '⚠️ ATTACKER! Shoot with Sniper [1]!',
        x: ((_projVec.x + 1) / 2) * w,
        y: ((-_projVec.y + 1) / 2) * h,
        visible: _projVec.z >= -1 && _projVec.z <= 1,
      });
    }

    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.mode === 'recover' && !ped.avatar.group.visible) continue;
      if (ped.mode === 'attacker') {
        const text =
          ped.bubbleTimer > 0 && ped.bubbleText
            ? `⚠️ ${ped.bubbleText} · Shoot [1]!`
            : '⚠️ ATTACKER! Shoot with Sniper [1]!';
        _projVec.set(ped.x, ped.y + 3.6, ped.z).project(this.camera);
        callouts.push({
          id: `ped-attacker-${ped.id}`,
          text,
          x: ((_projVec.x + 1) / 2) * w,
          y: ((-_projVec.y + 1) / 2) * h,
          visible: _projVec.z >= -1 && _projVec.z <= 1,
        });
      } else if (ped.bubbleTimer > 0 && ped.bubbleText) {
        const dSq =
          (ped.x - this.playerPos.x) ** 2 + (ped.z - this.playerPos.z) ** 2;
        if (ped.bubbleKind === 'annoyed' || dSq < 34 * 34) {
          _projVec.set(ped.x, ped.y + 3.25, ped.z).project(this.camera);
          callouts.push({
            id: `ped-${ped.bubbleKind}-${ped.id}`,
            text: ped.bubbleText,
            x: ((_projVec.x + 1) / 2) * w,
            y: ((-_projVec.y + 1) / 2) * h,
            visible: _projVec.z >= -1 && _projVec.z <= 1,
          });
        }
      }
    }

    // Emote Speech & Comic Bubbles above local player & remote multiplayer players
    if (!this.isDrivingCar && !this.isRidingTricycle()) {
      let localBubbleId = '';
      let localBubbleText = '';
      if (this.activeEmote === 'para') {
        localBubbleId = 'local-para-bubble';
        localBubbleText = 'Para po! ✋';
      } else if (this.activeEmote === 'huss') {
        const hp = evaluateHussEmotePose(this.emoteTime);
        localBubbleId = hp.stage === 3 ? 'local-boom-bubble' : 'local-huss-bubble';
        localBubbleText = hp.bubbleText;
      } else if (this.flashSpeedTimer > 0) {
        localBubbleId = 'local-boom-bubble';
        localBubbleText = `⚡ 10x FLASH (${this.flashSpeedTimer.toFixed(1)}s)`;
      } else if (this.activeEmote === 'indeum') {
        localBubbleId = 'local-indeum-bubble';
        localBubbleText = evaluateInDeUmPose(this.emoteTime).bubbleText;
      }
      if (localBubbleId && localBubbleText) {
        _projVec
          .set(this.playerPos.x, this.playerPos.y + 3.55 * this.avatarScale, this.playerPos.z)
          .project(this.camera);
        callouts.push({
          id: localBubbleId,
          text: localBubbleText,
          x: ((_projVec.x + 1) / 2) * w,
          y: ((-_projVec.y + 1) / 2) * h,
          visible: _projVec.z >= -1 && _projVec.z <= 1,
        });
      }
    }
    this.remoteAvatars.forEach((entry) => {
      let rId = '';
      let rText = '';
      if (entry.state.emote === 'para') {
        rId = `remote-para-bubble-${entry.state.peerId}`;
        rText = 'Para po! ✋';
      } else if (entry.state.emote === 'huss') {
        const hp = evaluateHussEmotePose(entry.emoteTime);
        rId = hp.stage === 3 ? `remote-boom-bubble-${entry.state.peerId}` : `remote-huss-bubble-${entry.state.peerId}`;
        rText = hp.bubbleText;
      } else if (entry.state.emote === 'indeum') {
        rId = `remote-indeum-bubble-${entry.state.peerId}`;
        rText = evaluateInDeUmPose(entry.emoteTime).bubbleText;
      }
      if (rId && rText) {
        _projVec
          .set(
            entry.avatar.group.position.x,
            entry.avatar.group.position.y + 3.7 * (entry.state.avatarScale || 1),
            entry.avatar.group.position.z
          )
          .project(this.camera);
        callouts.push({
          id: rId,
          text: rText,
          x: ((_projVec.x + 1) / 2) * w,
          y: ((-_projVec.y + 1) / 2) * h,
          visible: _projVec.z >= -1 && _projVec.z <= 1,
        });
      }
    });

    // Dirty-check explore overlay signature so idle frames trigger 0 React renders
    const sigParts = [
      'exp',
      String(this.currentInsideBuildingId ?? 'null'),
      promptProj
        ? `${promptProj.target.id}:${Math.round(promptProj.x)}:${Math.round(promptProj.y)}:${promptProj.visible ? 1 : 0}`
        : 'none',
    ];
    for (let i = 0; i < npcAnchors.length; i++) {
      const a = npcAnchors[i];
      if (a.visible) sigParts.push(`a:${a.npcId}:${Math.round(a.x)}:${Math.round(a.y)}`);
    }
    for (let i = 0; i < remoteTags.length; i++) {
      const t = remoteTags[i];
      if (t.visible) sigParts.push(`r:${t.id}:${Math.round(t.x)}:${Math.round(t.y)}`);
    }
    for (let i = 0; i < callouts.length; i++) {
      const c = callouts[i];
      if (c.visible) sigParts.push(`c:${c.id}:${c.text}:${Math.round(c.x)}:${Math.round(c.y)}`);
    }
    const nextSig = sigParts.join('|');
    if (nextSig !== this.lastProjSignature) {
      this.lastProjSignature = nextSig;
      this.callbacks.onProjectExploreOverlay(
        promptProj,
        npcAnchors,
        remoteTags,
        callouts,
        this.currentInsideBuildingId
      );
    }
  }

  private tick = () => {
    if (this.destroyed || this.renderPaused) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const maxDt = this.isSoftwareGl ? 0.5 : 0.05;
    const dt = Math.min(Math.max(rawDt, 0.001), maxDt);
    this.elapsedTime += dt;

    const subSteps = dt > 0.06 ? Math.min(5, Math.ceil(dt / 0.095)) : 1;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      this.updatePlayer(subDt);
      this.updateTricycle(subDt);
    }
    this.updatePedestrians(dt);
    this.updateWorldAnimations(dt);
    this.updateCamera(dt);

    // Keep tight directional shadow frustum centered around player in 4m quantized steps
    const snapX = this.viewMode === 'explore' ? Math.round(this.playerPos.x / 4) * 4 : 0;
    const snapZ = this.viewMode === 'explore' ? Math.round(this.playerPos.z / 4) * 4 : 0;
    if (snapX !== this.lastShadowSnapX || snapZ !== this.lastShadowSnapZ) {
      this.lastShadowSnapX = snapX;
      this.lastShadowSnapZ = snapZ;
      this.dirLight.target.position.set(snapX, 0, snapZ);
      this.dirLight.target.updateMatrixWorld();
      this.dirLight.position.set(
        snapX + this.sunOffsetX,
        this.sunOffsetY,
        snapZ + this.sunOffsetZ
      );
    }

    this.renderer.render(this.scene, this.camera);

    // Throttle DOM overlay projections to ~12Hz to avoid 60fps React reconciliation overhead
    this.projectionAccum += dt;
    if (this.projectionAccum >= 0.08) {
      this.projectionAccum = 0;
      this.emitScreenProjections();
    }

    this.scheduleNextTick();
  };

  private scheduleNextTick() {
    if (this.destroyed || this.renderPaused) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private updateStreetLampSpotPool() {
    if (this.streetLampSpotPool.length === 0) return;
    if (this.currentLampActive <= 0.02 || this.streetLampRigs.length === 0) {
      if (this.lastSpotLampActive !== 0) {
        this.lastSpotLampActive = 0;
        for (const slot of this.streetLampSpotPool) {
          slot.light.intensity = 0;
        }
      }
      return;
    }
    const refX = this.viewMode === 'isometric' ? this.camera.position.x * 0.35 : this.playerPos.x;
    const refZ = this.viewMode === 'isometric' ? this.camera.position.z * 0.35 : this.playerPos.z;
    const movedSq = (refX - this.lastSpotRefX) ** 2 + (refZ - this.lastSpotRefZ) ** 2;
    const lampDelta = Math.abs(this.currentLampActive - this.lastSpotLampActive);
    if (movedSq < 2.5 * 2.5 && lampDelta <= 0.02) {
      return;
    }
    this.lastSpotRefX = refX;
    this.lastSpotRefZ = refZ;
    this.lastSpotLampActive = this.currentLampActive;

    // Zero-allocation selection of top-N closest streetlamps
    let best0: StreetLampRig | null = null;
    let best1: StreetLampRig | null = null;
    let d0 = Infinity;
    let d1 = Infinity;
    for (let i = 0; i < this.streetLampRigs.length; i++) {
      const rig = this.streetLampRigs[i];
      const d2 = (rig.worldSpotX - refX) ** 2 + (rig.worldSpotZ - refZ) ** 2;
      if (d2 < d0) {
        d1 = d0;
        best1 = best0;
        d0 = d2;
        best0 = rig;
      } else if (d2 < d1) {
        d1 = d2;
        best1 = rig;
      }
    }

    const spotInt = this.currentLampActive * 115;
    for (let i = 0; i < this.streetLampSpotPool.length; i++) {
      const slot = this.streetLampSpotPool[i];
      const pick = i === 0 ? best0 : best1;
      if (!pick) {
        slot.light.intensity = 0;
        continue;
      }
      slot.light.position.set(pick.worldSpotX, 4.82, pick.worldSpotZ);
      slot.target.position.set(pick.worldSpotX, 0, pick.worldSpotZ);
      slot.target.updateMatrixWorld();
      slot.light.intensity = spotInt;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.destroyed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 90);
        }
      };
      this.frameId = window.setTimeout(poll, 8);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  public dispose() {
    this.destroyed = true;
    robloxAudio.stopAllEmoteAudio();
    robloxAudio.stopCarEngine();
    this.emoteFx.dispose();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);

    const dom = this.renderer.domElement;
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onWindowMouseUp);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);

    this.isoControls.dispose();
    this.tex.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
