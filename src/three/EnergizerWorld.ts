import * as THREE from 'three';
import {
  ENERGIZER_BOUNCE_PAD_Z,
  ENERGIZER_BRIDGE_HALF_WIDTH,
  ENERGIZER_FINISH_Z,
  ENERGIZER_SPAWN_POS,
  ENERGIZER_WALLS,
  checkFinishLineCrossed,
  isOnEnergizerBouncePad,
} from '../game/energizerLogic';
import type { EmoteId } from '../data/aralin7Data';
import {
  dampValue,
  DEFAULT_WALK_SPEED_MULTIPLIER,
  evaluateDoroboDancePose,
  evaluateHussEmotePose,
  evaluateInDeUmPose,
  evaluateWormDancePose,
  HUSS_FLASH_DURATION_SEC,
  HUSS_FLASH_SPEED_MULTIPLIER,
  HUSS_STAGE1_END_SEC,
  HUSS_STAGE2_END_SEC,
  HUSS_STAGE3_END_SEC,
  type AvatarAppearance,
  type AdminRole,
} from '../game/logic';
import { robloxAudio } from '../audio/robloxAudio';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import { createRobloxAvatar, type ArticulatedAvatar } from './robloxModels';
import {
  createEnergizerWallTexture,
  createFinishBannerTexture,
} from './world1Decals';
import { mergePlacedGeometries } from './optimizeScene';
import { EmoteFxController } from './emoteFxHelper';

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface EnergizerEmoteBubble {
  visible: boolean;
  text: string;
  x: number;
  y: number;
  variant: 'para' | 'huss' | 'boom' | 'indeum' | 'wrong';
}

export interface EnergizerWorldCallbacks {
  onCrossFinishLine: () => void;
  onWallProximityChange?: (wallIndex: number) => void;
  onEmoteChange?: (emote: EmoteId | null) => void;
  onParaBubbleChange?: (proj: EnergizerEmoteBubble | null) => void;
}

interface WallMeshEntry {
  index: number;
  zPos: number;
  unlocked: boolean;
  group: THREE.Group;
  mat: THREE.MeshStandardMaterial;
  frameMat: THREE.MeshStandardMaterial;
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
}

const _camDesiredPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

export class EnergizerWorld {
  private container: HTMLElement;
  private callbacks: EnergizerWorldCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private tex: ProceduralTexturePack;
  private resizeObserver: ResizeObserver;

  private playerAvatar: ArticulatedAvatar;
  private playerPos = new THREE.Vector3(
    ENERGIZER_SPAWN_POS.x,
    ENERGIZER_SPAWN_POS.y,
    ENERGIZER_SPAWN_POS.z
  );
  private playerVelX = 0;
  private playerVelY = 0;
  private playerVelZ = 0;
  private playerYaw = 0;
  private isGrounded = true;
  private walkPhase = 0;
  private camYaw = 0;
  private camPitch = 0.28;
  private camDist = 11.5;
  private fovDeg = 75;
  private camSens = 1.0;

  private walls: WallMeshEntry[] = [];
  private confettiPool: ConfettiPiece[] = [];
  private clouds: Array<{ mesh: THREE.Object3D; speed: number }> = [];
  private portalRing!: THREE.Mesh;
  private portalInner!: THREE.Mesh;
  private portalPadRing!: THREE.Mesh;
  private bouncePadGroup!: THREE.Group;
  private bouncePadRing!: THREE.Mesh;
  private partyLightsGroup!: THREE.Group;
  private partyCones: THREE.Mesh[] = [];
  private emoteFx!: EmoteFxController;

  private keysPressed = new Set<string>();
  private isOrbitDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activeTouchId: number | null = null;
  private mobileMoveForward = 0;
  private mobileMoveRight = 0;
  private jumpQueued = false;

  private celebrationActive = false;
  private celebrationTime = 0;
  private partyModeActive = false;
  private bounceLaunchActive = false;
  private bounceLaunchTime = 0;
  private bounceStartPos = new THREE.Vector3();
  private finishTriggered = false;
  private modalOpen = false;
  private lastNearestWallIdx = 0;
  private activeEmote: EmoteId | null = null;
  private emoteTime = 0;
  private flashSpeedTimer = 0;
  private hussBounceIndex = -1;
  private hussExplosionFired = false;
  private hussExplosionAutoRun = false;
  private cameraShake = 0;
  private indeumLastBeat = 1;
  private wormDustCooldown = 0;
  private wrongReactionTimer = 0;
  private lastParaVisible = false;
  private lastParaSig = '';

  private frameId = 0;
  private lastTime = performance.now();
  private elapsedTime = 0;
  private destroyed = false;

  constructor(container: HTMLElement, callbacks: EnergizerWorldCallbacks) {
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
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.0 : 1.15)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x63b3ff);
    this.scene.fog = new THREE.FogExp2(0x7cc4ff, 0.0042);

    this.camera = new THREE.PerspectiveCamera(this.fovDeg, width / height, 0.3, 420);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3b82f6, 1.05);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xfffbeb, 1.45);
    dir.position.set(28, 52, 24);
    dir.castShadow = !this.isSoftwareGl;
    dir.shadow.mapSize.set(512, 512);
    dir.shadow.camera.near = 5;
    dir.shadow.camera.far = 160;
    const d = 48;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
    this.scene.add(dir);

    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.tex = createProceduralTextures(maxAniso);

    this.buildSkyBridgeAndWalls(maxAniso);
    this.buildFinishPortal(maxAniso);
    this.buildBouncePadAndPartyLights();
    this.buildSkyClouds();
    this.buildConfettiPool();
    this.emoteFx = new EmoteFxController(this.scene);

    this.playerAvatar = createRobloxAvatar(this.tex, {
      isPlayer: true,
      hasBackpack: true,
      scale: 0.94,
      castShadows: !this.isSoftwareGl,
    });
    this.playerAvatar.group.position.copy(this.playerPos);
    this.scene.add(this.playerAvatar.group);

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.updateCamera(0.016);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  public setLocalAppearance(appearance: AvatarAppearance, adminRole: AdminRole = null) {
    const pos = this.playerAvatar.group.position.clone();
    const rotY = this.playerAvatar.group.rotation.y;
    this.scene.remove(this.playerAvatar.group);
    this.playerAvatar = createRobloxAvatar(this.tex, {
      appearance,
      adminRole,
      scale: 0.94,
      castShadows: !this.isSoftwareGl,
    });
    this.playerAvatar.group.position.copy(pos);
    this.playerAvatar.group.rotation.y = rotY;
    this.scene.add(this.playerAvatar.group);
  }

  public setFov(fov: number) {
    this.fovDeg = Math.max(60, Math.min(100, fov));
    this.camera.fov = this.fovDeg;
    this.camera.updateProjectionMatrix();
  }

  public setCameraSensitivity(sens: number) {
    this.camSens = sens;
  }

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) {
      this.keysPressed.clear();
      this.mobileMoveForward = 0;
      this.mobileMoveRight = 0;
    }
  }

  public setMobileMoveInput(forward: number, right: number) {
    this.mobileMoveForward = Math.max(-1, Math.min(1, forward));
    this.mobileMoveRight = Math.max(-1, Math.min(1, right));
  }

  public triggerJump() {
    this.jumpQueued = true;
  }

  public getActiveEmote(): EmoteId | null {
    return this.activeEmote;
  }

  public triggerWrongGuessReaction() {
    this.wrongReactionTimer = 2.4;
    this.emitParaBubbleProjection();
  }

  public setEmote(emote: EmoteId | null) {
    if (emote === this.activeEmote) {
      if (emote === 'para') robloxAudio.playPop();
      return;
    }
    const prevEmote = this.activeEmote;
    this.activeEmote = emote;
    this.emoteTime = 0;
    this.wormDustCooldown = 0;
    this.hussBounceIndex = -1;
    this.hussExplosionFired = false;
    this.hussExplosionAutoRun = false;
    this.indeumLastBeat = 1;

    if (emote === 'dorobo') {
      robloxAudio.startDoroboMusic();
    } else if (emote === 'huss') {
      robloxAudio.startHussAudio();
    } else if (emote === 'indeum') {
      robloxAudio.startInDeUmAudio();
    } else {
      robloxAudio.stopAllEmoteAudio();
    }

    if (emote === 'para') {
      robloxAudio.playPop();
    } else if (emote !== 'huss' && emote !== 'indeum' && this.lastParaVisible) {
      this.lastParaVisible = false;
      this.lastParaSig = '';
      this.callbacks.onParaBubbleChange?.(null);
    }

    if (emote === null) {
      if (prevEmote === 'worm' && this.isGrounded) {
        this.playerVelY = 4.6;
        this.isGrounded = false;
      }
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
    } else if (this.isGrounded) {
      this.playerVelX = 0;
      this.playerVelZ = 0;
      this.applyEmoteAnimation(this.playerAvatar, emote, 0.18);
    }

    this.callbacks.onEmoteChange?.(this.activeEmote);
  }

  public unlockWall(wallIndex: number) {
    const entry = this.walls[wallIndex];
    if (!entry || entry.unlocked) return;
    entry.unlocked = true;
    entry.mat.transparent = true;
    entry.mat.opacity = 0.25;
    entry.mat.depthWrite = false;
    entry.mat.needsUpdate = true;
    entry.frameMat.color.setHex(0x10b981);
    entry.frameMat.emissive.setHex(0x059669);
    entry.frameMat.emissiveIntensity = 0.45;
    robloxAudio.playWallUnlock();

    if (wallIndex === ENERGIZER_WALLS.length - 1) {
      // Wall #15 Final Boss Celebration: party spotlights + rainbow confetti + Golden Bounce Pad!
      this.partyModeActive = true;
      this.partyLightsGroup.visible = true;
      this.bouncePadGroup.visible = true;
      this.burstConfetti(0, 4.2, entry.zPos, 54);
      this.burstConfetti(0, 2.0, ENERGIZER_BOUNCE_PAD_Z, 28);
      robloxAudio.playPartyHorn();
    } else {
      this.burstConfetti(0, 3.6, entry.zPos, 28);
    }
    this.renderer.render(this.scene, this.camera);
  }

  private buildSkyBridgeAndWalls(maxAniso: number) {
    const totalLen = 356; // from z = +24 to z = -332
    const centerZ = 24 - totalLen / 2;

    // Main bright Roblox Sky-Obby Walkway Deck
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.55,
      metalness: 0.08,
    });
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(ENERGIZER_BRIDGE_HALF_WIDTH * 2, 1.4, totalLen),
      deckMat
    );
    deck.position.set(0, -0.7, centerZ);
    deck.receiveShadow = true;
    deck.matrixAutoUpdate = false;
    deck.updateMatrix();
    this.scene.add(deck);

    // Emerald center runner stripe & neon cyan edge rails
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.04, totalLen - 6),
      new THREE.MeshStandardMaterial({ color: 0x00b06f, roughness: 0.45 })
    );
    runner.position.set(0, 0.02, centerZ);
    runner.matrixAutoUpdate = false;
    runner.updateMatrix();
    this.scene.add(runner);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const railBaseGeo = new THREE.BoxGeometry(0.45, 0.42, totalLen);
    const railGeos = [
      -ENERGIZER_BRIDGE_HALF_WIDTH + 0.25,
      ENERGIZER_BRIDGE_HALF_WIDTH - 0.25,
    ].map((rx) => {
      const g = railBaseGeo.clone();
      g.translate(rx, 0.21, centerZ);
      return g;
    });
    railBaseGeo.dispose();
    const mergedRails = mergePlacedGeometries(railGeos, railMat);
    if (mergedRails) this.scene.add(mergedRails);

    // 10 Solid Guessing Walls
    const wallGeo = new THREE.BoxGeometry(ENERGIZER_BRIDGE_HALF_WIDTH * 1.9, 6.2, 0.9);
    const pillarGeo = new THREE.BoxGeometry(0.65, 6.8, 1.3);

    ENERGIZER_WALLS.forEach((spec, idx) => {
      const g = new THREE.Group();
      g.position.set(0, 0, spec.zPos);

      const tex = createEnergizerWallTexture(spec.id, maxAniso);
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xffffff,
        roughness: 0.35,
        metalness: 0.05,
        transparent: false,
        opacity: 1,
      });

      const frameMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.accentHex),
        emissive: new THREE.Color(spec.accentHex),
        emissiveIntensity: 0.22,
        roughness: 0.35,
      });

      const wallMesh = new THREE.Mesh(wallGeo, faceMat);
      wallMesh.position.set(0, 3.1, 0);
      wallMesh.castShadow = !this.isSoftwareGl;
      wallMesh.receiveShadow = true;
      g.add(wallMesh);

      const leftPillar = new THREE.Mesh(pillarGeo, frameMat);
      leftPillar.position.set(-ENERGIZER_BRIDGE_HALF_WIDTH + 0.32, 3.4, 0);
      const rightPillar = new THREE.Mesh(pillarGeo, frameMat);
      rightPillar.position.set(ENERGIZER_BRIDGE_HALF_WIDTH - 0.32, 3.4, 0);
      const topBeam = new THREE.Mesh(
        new THREE.BoxGeometry(ENERGIZER_BRIDGE_HALF_WIDTH * 2, 0.65, 1.3),
        frameMat
      );
      topBeam.position.set(0, 6.5, 0);
      g.add(leftPillar, rightPillar, topBeam);

      g.matrixAutoUpdate = false;
      g.updateMatrix();
      this.scene.add(g);

      this.walls.push({
        index: idx,
        zPos: spec.zPos,
        unlocked: false,
        group: g,
        mat: faceMat,
        frameMat,
      });
    });
  }

  private buildFinishPortal(maxAniso: number) {
    const podiumGroup = new THREE.Group();
    podiumGroup.position.set(0, 0, ENERGIZER_FINISH_Z);

    // Golden Celebration Podium
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
      metalness: 0.45,
      roughness: 0.25,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.6, 0.55, 28), goldMat);
    base.position.y = 0.14;
    base.receiveShadow = true;
    podiumGroup.add(base);

    // Finish line checkered strip just before podium
    const finishStrip = new THREE.Mesh(
      new THREE.BoxGeometry(ENERGIZER_BRIDGE_HALF_WIDTH * 2, 0.06, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xeab308, emissiveIntensity: 0.5 })
    );
    finishStrip.position.set(0, 0.04, 6.5);
    podiumGroup.add(finishStrip);

    // Golden Archway Pillars + Banner
    const pillarGeo = new THREE.BoxGeometry(1.2, 8.8, 1.2);
    const pLeft = new THREE.Mesh(pillarGeo, goldMat);
    pLeft.position.set(-5.2, 4.4, 0);
    const pRight = new THREE.Mesh(pillarGeo, goldMat);
    pRight.position.set(5.2, 4.4, 0);
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.35, 1.45), goldMat);
    archTop.position.set(0, 8.9, 0);

    const bannerMat = new THREE.MeshBasicMaterial({
      map: createFinishBannerTexture(maxAniso),
    });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.3), bannerMat);
    banner.position.set(0, 8.9, 0.76);
    podiumGroup.add(pLeft, pRight, archTop, banner);

    // Glowing World 2 Portal Ring & Pad
    this.portalPadRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 4.2, 32),
      new THREE.MeshBasicMaterial({
        color: 0x00e68a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.portalPadRing.rotation.x = -Math.PI / 2;
    this.portalPadRing.position.set(0, 0.45, 0);
    podiumGroup.add(this.portalPadRing);

    this.portalRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.3, 0.34, 14, 36),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x00b06f,
        emissiveIntensity: 0.9,
        metalness: 0.3,
        roughness: 0.2,
      })
    );
    this.portalRing.position.set(0, 4.2, -1.2);
    podiumGroup.add(this.portalRing);

    this.portalInner = new THREE.Mesh(
      new THREE.CircleGeometry(3.05, 32),
      new THREE.MeshBasicMaterial({
        color: 0x6ee7b7,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      })
    );
    this.portalInner.position.set(0, 4.2, -1.2);
    podiumGroup.add(this.portalInner);

    this.scene.add(podiumGroup);
  }

  private buildBouncePadAndPartyLights() {
    // Glowing Golden Bounce Pad right past Wall #15
    this.bouncePadGroup = new THREE.Group();
    this.bouncePadGroup.position.set(0, 0, ENERGIZER_BOUNCE_PAD_Z);
    this.bouncePadGroup.visible = false;

    const padBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.6, 0.34, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        metalness: 0.5,
        roughness: 0.22,
      })
    );
    padBase.position.y = 0.17;
    this.bouncePadGroup.add(padBase);

    this.bouncePadRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.75, 0.2, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    this.bouncePadRing.rotation.x = Math.PI / 2;
    this.bouncePadRing.position.y = 0.42;
    this.bouncePadGroup.add(this.bouncePadRing);
    this.scene.add(this.bouncePadGroup);

    // Colorful Party Spotlight Beams across Wall #15 -> Portal
    this.partyLightsGroup = new THREE.Group();
    this.partyLightsGroup.visible = false;
    const beamColors = [0xf43f5e, 0x38bdf8, 0xfacc15, 0xa855f7];
    const coneGeo = new THREE.ConeGeometry(4.2, 18, 16, 1, true);
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(
        coneGeo,
        new THREE.MeshBasicMaterial({
          color: beamColors[i],
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const side = i % 2 === 0 ? -6.5 : 6.5;
      cone.position.set(side, 8.5, -288 - i * 8);
      cone.rotation.z = side > 0 ? 0.38 : -0.38;
      this.partyLightsGroup.add(cone);
      this.partyCones.push(cone);
    }
    this.scene.add(this.partyLightsGroup);
  }

  private buildSkyClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
    });
    const b1 = new THREE.BoxGeometry(8, 2.8, 5);
    const b2 = new THREE.BoxGeometry(8 * 0.7, 2.8 * 0.8, 5 * 0.85);
    b2.translate(4.5, 1.1, 0.8);
    const mergedCloud = mergePlacedGeometries([b1, b2], cloudMat);
    if (!mergedCloud) return;
    const sharedCloudGeo = mergedCloud.geometry;

    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(sharedCloudGeo, cloudMat);
      const side = i % 2 === 0 ? -1 : 1;
      m.position.set(side * (24 + (i % 3) * 18), 14 + (i % 4) * 5, -i * 25 + 10);
      this.scene.add(m);
      this.clouds.push({ mesh: m, speed: 1.4 + (i % 3) * 0.6 });
    }
  }

  private buildConfettiPool() {
    const geo = new THREE.BoxGeometry(0.32, 0.16, 0.32);
    const colors = [0xfacc15, 0x00e68a, 0x38bdf8, 0xf43f5e, 0xa855f7, 0xf97316, 0xffffff];
    for (let i = 0; i < 96; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.confettiPool.push({
        mesh,
        active: false,
        age: 0,
        maxAge: 2,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }
  }

  private burstConfetti(cx: number, cy: number, cz: number, count = 26) {
    let spawned = 0;
    for (let i = 0; i < this.confettiPool.length && spawned < count; i++) {
      const p = this.confettiPool[i];
      if (!p.active) {
        p.active = true;
        p.age = 0;
        p.maxAge = 1.6 + Math.random() * 0.9;
        p.mesh.visible = true;
        p.mesh.position.set(
          cx + (Math.random() - 0.5) * 3,
          cy + Math.random() * 1.2,
          cz + (Math.random() - 0.5) * 2
        );
        p.vx = (Math.random() - 0.5) * 12;
        p.vy = 6 + Math.random() * 9;
        p.vz = (Math.random() - 0.5) * 12;
        spawned++;
      }
    }
  }

  private updatePlayer(dt: number) {
    if (this.flashSpeedTimer > 0) {
      this.flashSpeedTimer = Math.max(0, this.flashSpeedTimer - dt);
    }
    if (this.wrongReactionTimer > 0) {
      this.wrongReactionTimer = Math.max(0, this.wrongReactionTimer - dt);
    }

    if (this.celebrationActive) {
      this.celebrationTime += dt;
      this.playerAvatar.bodyRoot.rotation.x = 0;
      this.playerAvatar.leftArmPivot.rotation.x = 2.6 + Math.sin(this.elapsedTime * 9) * 0.35;
      this.playerAvatar.rightArmPivot.rotation.x = 2.6 - Math.sin(this.elapsedTime * 9) * 0.35;
      this.playerAvatar.bodyRoot.position.y = Math.abs(Math.sin(this.elapsedTime * 7)) * 0.45;
      return;
    }

    if (this.bounceLaunchActive) {
      // Celebratory Golden Bounce Pad launch arc + mid-air front flip onto Finish Portal!
      this.bounceLaunchTime += dt;
      const dur = 1.05;
      const u = Math.min(1, this.bounceLaunchTime / dur);
      const x = this.bounceStartPos.x * (1 - u);
      const z = this.bounceStartPos.z + (ENERGIZER_FINISH_Z - this.bounceStartPos.z) * u;
      const arcY = Math.sin(u * Math.PI) * 9.5 + u * 0.42;
      this.playerPos.set(x, arcY, z);
      this.playerAvatar.group.position.copy(this.playerPos);
      this.playerAvatar.bodyRoot.rotation.set(-u * Math.PI * 2, 0, 0);
      this.playerAvatar.leftArmPivot.rotation.set(2.5, 0, -0.35);
      this.playerAvatar.rightArmPivot.rotation.set(2.5, 0, 0.35);
      this.playerYaw = 0;
      this.playerAvatar.group.rotation.y = 0;

      if (u >= 1 && !this.finishTriggered) {
        this.bounceLaunchActive = false;
        this.playerAvatar.bodyRoot.rotation.set(0, 0, 0);
        this.finishTriggered = true;
        this.celebrationActive = true;
        this.celebrationTime = 0;
        this.burstConfetti(0, 2.6, ENERGIZER_FINISH_Z, 72);
        robloxAudio.playVictoryFanfare();
        this.callbacks.onCrossFinishLine();
      }
      return;
    }

    if (this.modalOpen) return;

    let fwd = this.mobileMoveForward;
    let right = this.mobileMoveRight;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) fwd += 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) fwd -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) right += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) right -= 1;

    const brakingBack = this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown') || this.mobileMoveForward < -0.2;
    if (this.hussExplosionAutoRun && (this.flashSpeedTimer <= 0 || brakingBack)) {
      this.hussExplosionAutoRun = false;
      if (this.activeEmote === 'huss') {
        this.setEmote(null);
      }
    }

    const manualLen = Math.hypot(fwd, right);
    if (!manualLen && this.hussExplosionAutoRun && this.flashSpeedTimer > 0) {
      fwd = 1;
    }

    const len = Math.hypot(fwd, right);
    if (len > 1) {
      fwd /= len;
      right /= len;
    }

    const flashMul = this.flashSpeedTimer > 0 ? HUSS_FLASH_SPEED_MULTIPLIER : 1;
    const speed = 15.5 * DEFAULT_WALK_SPEED_MULTIPLIER * flashMul;
    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    // Forward vector on XZ: (-sinY, -cosY), Right vector: (cosY, -sinY)
    const moveX = (-sinY * fwd + cosY * right) * speed;
    const moveZ = (-cosY * fwd - sinY * right) * speed;

    this.playerVelX = dampValue(this.playerVelX, moveX, 16, dt);
    this.playerVelZ = dampValue(this.playerVelZ, moveZ, 16, dt);

    const isHussStage3Running =
      this.activeEmote === 'huss' && this.hussExplosionAutoRun && this.flashSpeedTimer > 0;
    if (manualLen > 0.05 && this.activeEmote !== null && !isHussStage3Running) {
      this.setEmote(null);
    }

    if ((this.keysPressed.has('Space') || this.jumpQueued) && this.isGrounded) {
      if (this.activeEmote !== null && !isHussStage3Running) {
        this.setEmote(null);
      }
      this.playerVelY = 12.2;
      this.isGrounded = false;
      robloxAudio.playJump();
    }
    this.jumpQueued = false;

    this.playerVelY -= 32 * dt;
    const moveSteps =
      this.flashSpeedTimer > 0
        ? Math.max(4, Math.min(24, Math.ceil((Math.hypot(this.playerVelX, this.playerVelZ) * dt) / 0.6)))
        : 1;
    const stepDt = dt / moveSteps;
    let nextX = this.playerPos.x;
    let nextZ = this.playerPos.z;
    const halfMax = ENERGIZER_BRIDGE_HALF_WIDTH - 0.9;
    for (let s = 0; s < moveSteps; s++) {
      const prevZ = nextZ;
      nextX = Math.max(-halfMax, Math.min(halfMax, nextX + this.playerVelX * stepDt));
      nextZ = Math.max(ENERGIZER_FINISH_Z - 6, Math.min(20, nextZ + this.playerVelZ * stepDt));
      // Solid Wall Collision for any locked wall
      for (let i = 0; i < this.walls.length; i++) {
        const w = this.walls[i];
        if (w.unlocked) continue;
        // Block crossing zPos (thickness +-1.05)
        if (prevZ >= w.zPos + 1.0 && nextZ < w.zPos + 1.05) {
          nextZ = w.zPos + 1.05;
          this.playerVelZ = 0;
        } else if (prevZ <= w.zPos - 1.0 && nextZ > w.zPos - 1.05) {
          nextZ = w.zPos - 1.05;
          this.playerVelZ = 0;
        }
      }
    }

    let nextY = this.playerPos.y + this.playerVelY * dt;
    const floorY = nextZ <= ENERGIZER_FINISH_Z + 8 ? 0.42 : 0;
    if (nextY <= floorY) {
      nextY = floorY;
      this.playerVelY = 0;
      this.isGrounded = true;
    }

    this.playerPos.set(nextX, nextY, nextZ);
    this.playerAvatar.group.position.copy(this.playerPos);

    const hSpeed = Math.hypot(this.playerVelX, this.playerVelZ);
    this.wormDustCooldown = Math.max(0, this.wormDustCooldown - dt);
    if (this.activeEmote === 'huss' && this.hussExplosionAutoRun && this.flashSpeedTimer > 0) {
      if (hSpeed > 0.6) {
        const targetYaw = Math.atan2(-this.playerVelX, -this.playerVelZ);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, 18 * dt);
      }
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
    } else if (hSpeed > 0.6) {
      if (this.activeEmote !== null) {
        this.setEmote(null);
      }
      const targetYaw = Math.atan2(-this.playerVelX, -this.playerVelZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, 14 * dt);
      this.walkPhase += hSpeed * dt * 1.45;
      const swing = Math.sin(this.walkPhase) * 0.65;
      this.playerAvatar.leftLegPivot.rotation.x = swing;
      this.playerAvatar.rightLegPivot.rotation.x = -swing;
      this.playerAvatar.leftArmPivot.rotation.x = -swing * 0.65;
      this.playerAvatar.rightArmPivot.rotation.x = swing * 0.65;
    } else if (this.activeEmote !== null && this.isGrounded) {
      this.emoteTime += dt;
      this.applyEmoteAnimation(this.playerAvatar, this.activeEmote, this.emoteTime);
      if (this.activeEmote === 'worm') {
        const wPose = evaluateWormDancePose(this.emoteTime);
        if (wPose.bounceIntensity > 0.32 && this.wormDustCooldown <= 0) {
          this.wormDustCooldown = 0.36;
          this.burstConfetti(this.playerPos.x, this.playerPos.y + 0.25, this.playerPos.z, 5);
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
          this.cameraShake = 0.45;
          const launchSpeed = 15.5 * DEFAULT_WALK_SPEED_MULTIPLIER * HUSS_FLASH_SPEED_MULTIPLIER;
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
    } else if (this.wrongReactionTimer > 0 && this.isGrounded) {
      // Comedic facepalm / head-scratch reaction on wrong guess!
      const wt = 2.4 - this.wrongReactionTimer;
      this.playerAvatar.bodyRoot.position.y = Math.abs(Math.sin(wt * 9)) * 0.05;
      this.playerAvatar.torsoGroup.rotation.set(0.14, 0, Math.sin(wt * 7) * 0.08);
      this.playerAvatar.rightArmPivot.rotation.set(2.55 + Math.sin(wt * 14) * 0.16, 0, 0.32);
      this.playerAvatar.rightElbowPivot.rotation.set(1.18 + Math.sin(wt * 14) * 0.14, 0, 0);
      this.playerAvatar.leftArmPivot.rotation.set(0.28, 0, -0.56);
      this.playerAvatar.leftElbowPivot.rotation.set(0.85, 0, 0);
      this.playerAvatar.headGroup.rotation.set(
        0.22,
        Math.sin(wt * 11) * 0.34,
        Math.sin(wt * 5.5) * 0.12
      );
      this.playerAvatar.leftLegPivot.rotation.set(0, 0, -0.06);
      this.playerAvatar.rightLegPivot.rotation.set(0, 0, 0.06);
    } else {
      this.playerAvatar.bodyRoot.position.y = 0;
      this.playerAvatar.torsoGroup.rotation.set(0, 0, 0);
      this.playerAvatar.headGroup.rotation.set(0, 0, 0);
      this.playerAvatar.leftLegPivot.rotation.x = 0;
      this.playerAvatar.rightLegPivot.rotation.x = 0;
      this.playerAvatar.leftArmPivot.rotation.set(0, 0, 0);
      this.playerAvatar.leftElbowPivot.rotation.set(0, 0, 0);
      this.playerAvatar.rightArmPivot.rotation.set(0, 0, 0);
      this.playerAvatar.rightElbowPivot.rotation.set(0, 0, 0);
    }
    this.playerAvatar.group.rotation.y = this.playerYaw;

    // Report nearest locked wall index ahead
    let nearestIdx = -1;
    for (let i = 0; i < this.walls.length; i++) {
      if (!this.walls[i].unlocked) {
        nearestIdx = i;
        break;
      }
    }
    if (nearestIdx !== this.lastNearestWallIdx) {
      this.lastNearestWallIdx = nearestIdx;
      this.callbacks.onWallProximityChange?.(nearestIdx);
    }

    // Golden Bounce Pad trigger once Wall #15 is unlocked!
    const lastWallUnlocked = this.walls[this.walls.length - 1]?.unlocked;
    if (
      lastWallUnlocked &&
      !this.finishTriggered &&
      !this.bounceLaunchActive &&
      isOnEnergizerBouncePad(this.playerPos.x, this.playerPos.z)
    ) {
      this.bounceLaunchActive = true;
      this.bounceLaunchTime = 0;
      this.bounceStartPos.copy(this.playerPos);
      this.setEmote(null);
      this.burstConfetti(this.playerPos.x, 1.5, this.playerPos.z, 34);
      robloxAudio.playPartyHorn();
      robloxAudio.playJump();
      return;
    }

    // Check Finish Line / Golden Portal Pad crossing!
    if (!this.finishTriggered && checkFinishLineCrossed(this.playerPos.x, this.playerPos.z)) {
      this.finishTriggered = true;
      this.celebrationActive = true;
      this.celebrationTime = 0;
      this.burstConfetti(0, 2.2, ENERGIZER_FINISH_Z, 56);
      robloxAudio.playVictoryFanfare();
      this.callbacks.onCrossFinishLine();
    }
  }

  private updateCamera(dt: number) {
    if (this.celebrationActive) {
      const orbitAng = this.celebrationTime * 0.75;
      const zoomDist = Math.max(7.2, 13.5 - this.celebrationTime * 1.2);
      _camDesiredPos.set(
        this.playerPos.x + Math.sin(orbitAng) * zoomDist,
        this.playerPos.y + 4.4,
        this.playerPos.z + Math.cos(orbitAng) * zoomDist
      );
      _camLookTarget.set(0, 3.4, ENERGIZER_FINISH_Z - 0.8);
      this.camera.position.lerp(_camDesiredPos, Math.min(1, 5 * dt));
      this.camera.lookAt(_camLookTarget);
      return;
    }

    if (this.cameraShake > 0.004) {
      this.cameraShake = dampValue(this.cameraShake, 0, 8, dt);
    } else {
      this.cameraShake = 0;
    }

    const desiredFov =
      this.flashSpeedTimer > 0 && Math.hypot(this.playerVelX, this.playerVelZ) > 5
        ? Math.min(96, this.fovDeg + 18)
        : this.fovDeg;
    if (Math.abs(this.camera.fov - desiredFov) > 0.2) {
      this.camera.fov = dampValue(this.camera.fov, desiredFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }

    const horz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;
    const shakeX = this.cameraShake * (Math.random() - 0.5);
    const shakeY = this.cameraShake * (Math.random() - 0.5);
    _camDesiredPos.set(
      this.playerPos.x + Math.sin(this.camYaw) * horz + shakeX,
      this.playerPos.y + 2.2 + vert + shakeY,
      this.playerPos.z + Math.cos(this.camYaw) * horz
    );
    _camLookTarget.set(this.playerPos.x, this.playerPos.y + 2.0, this.playerPos.z - 2.0);
    this.camera.position.lerp(_camDesiredPos, Math.min(1, 14 * dt));
    this.camera.lookAt(_camLookTarget);
  }

  private tick = () => {
    if (this.destroyed) return;
    const now = performance.now();
    const maxDt = this.isSoftwareGl ? 0.25 : 0.05;
    const dt = Math.min(maxDt, Math.max(0.002, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedTime += dt;

    this.updatePlayer(dt);

    // Portal glow + bounce pad + party spotlights + emote FX + confetti + gentle cloud drift
    this.portalRing.rotation.z = this.elapsedTime * 0.7;
    this.portalPadRing.rotation.z = -this.elapsedTime * 1.1;
    const risePulse = this.celebrationActive ? 1.18 + Math.sin(this.elapsedTime * 5) * 0.08 : 1.0;
    this.portalRing.scale.setScalar(risePulse);

    if (this.bouncePadGroup.visible) {
      this.bouncePadRing.position.y = 0.42 + Math.abs(Math.sin(this.elapsedTime * 6)) * 0.38;
      this.bouncePadRing.scale.setScalar(0.95 + Math.sin(this.elapsedTime * 6) * 0.08);
    }
    if (this.partyModeActive) {
      for (let i = 0; i < this.partyCones.length; i++) {
        this.partyCones[i].rotation.x = Math.sin(this.elapsedTime * 3.2 + i * 1.4) * 0.45;
      }
    }

    const hussPose = this.activeEmote === 'huss' ? evaluateHussEmotePose(this.emoteTime) : null;
    this.emoteFx.update(dt, this.elapsedTime, {
      playerX: this.playerPos.x,
      playerY: this.playerPos.y,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      avatarScale: 0.94,
      hSpeed: Math.hypot(this.playerVelX, this.playerVelZ),
      ballVisible: Boolean(hussPose?.ballVisible),
      ballLocalX: hussPose?.ballLocalX ?? 0,
      ballLocalY: hussPose?.ballLocalY ?? 0.8,
      blueAuraActive: Boolean(hussPose && hussPose.stage === 2),
      flashActive: this.flashSpeedTimer > 0,
    });

    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.mesh.position.z += c.speed * dt;
      if (c.mesh.position.z > 40) c.mesh.position.z = -340;
    }

    for (let i = 0; i < this.confettiPool.length; i++) {
      const p = this.confettiPool[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 5 * dt;
      p.mesh.rotation.y += 4 * dt;
    }

    this.updateCamera(dt);
    this.emitParaBubbleProjection();
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  private emitParaBubbleProjection() {
    let bubbleText = '';
    let variant: EnergizerEmoteBubble['variant'] = 'para';

    if (this.activeEmote === 'para') {
      bubbleText = 'Para po! ✋';
      variant = 'para';
    } else if (this.activeEmote === 'huss') {
      const h = evaluateHussEmotePose(this.emoteTime);
      bubbleText = h.bubbleText;
      variant = h.stage === 3 ? 'boom' : 'huss';
    } else if (this.flashSpeedTimer > 0) {
      bubbleText = `⚡ 10x FLASH (${this.flashSpeedTimer.toFixed(1)}s)`;
      variant = 'boom';
    } else if (this.activeEmote === 'indeum') {
      bubbleText = evaluateInDeUmPose(this.emoteTime).bubbleText;
      variant = 'indeum';
    } else if (this.wrongReactionTimer > 0) {
      bubbleText = 'Muntikan na! 😅';
      variant = 'wrong';
    }

    if (!bubbleText) {
      if (this.lastParaVisible) {
        this.lastParaVisible = false;
        this.lastParaSig = '';
        this.callbacks.onParaBubbleChange?.(null);
      }
      return;
    }
    _camDesiredPos.set(this.playerPos.x, this.playerPos.y + 3.25, this.playerPos.z);
    _camDesiredPos.project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const visible = _camDesiredPos.z < 1 && _camDesiredPos.z > -1;
    const px = Math.round((_camDesiredPos.x * 0.5 + 0.5) * w);
    const py = Math.round((-_camDesiredPos.y * 0.5 + 0.5) * h);
    const sig = visible ? `1:${px}:${py}:${bubbleText}:${variant}` : '0';
    if (sig === this.lastParaSig) return;
    this.lastParaSig = sig;
    this.lastParaVisible = visible;
    this.callbacks.onParaBubbleChange?.(
      visible
        ? {
            visible: true,
            text: bubbleText,
            x: px,
            y: py,
            variant,
          }
        : null
    );
  }

  private applyEmoteAnimation(avatar: ArticulatedAvatar, emote: EmoteId, t: number) {
    if (emote === 'dorobo') {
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

    if (emote === 'worm') {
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

    avatar.bodyRoot.position.y = 0;
    avatar.bodyRoot.rotation.set(0, -0.18, 0);
    avatar.rightArmPivot.rotation.set(1.55, 0, 0.1);
    avatar.leftArmPivot.rotation.set(0.35, 0, -0.2);
    avatar.leftLegPivot.rotation.set(0, 0, -0.08);
    avatar.rightLegPivot.rotation.set(0, 0, 0.08);
    avatar.headGroup.rotation.set(0, 0.16, 0);
  }

  private scheduleNextTick() {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.destroyed) return;
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(this.tick, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 8);
      } else {
        this.frameId = window.setTimeout(this.tick, 80);
      }
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    this.keysPressed.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  private onBlur = () => {
    this.keysPressed.clear();
    this.isOrbitDragging = false;
    this.activeTouchId = null;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      if (this.activeTouchId === null) {
        this.activeTouchId = e.pointerId;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
    } else if (e.button === 2 || e.button === 0) {
      this.isOrbitDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const isTouch = e.pointerType === 'touch' && e.pointerId === this.activeTouchId;
    if (!this.isOrbitDragging && !isTouch) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0055 * this.camSens;
    this.camPitch = Math.max(-0.15, Math.min(1.1, this.camPitch + dy * 0.0045 * this.camSens));
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && e.pointerId === this.activeTouchId) {
      this.activeTouchId = null;
    } else {
      this.isOrbitDragging = false;
    }
  };

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('contextmenu', this.onContextMenu);
  }

  private handleResize() {
    if (this.destroyed) return;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public dispose() {
    this.destroyed = true;
    robloxAudio.stopAllEmoteAudio();
    this.emoteFx.dispose();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('contextmenu', this.onContextMenu);
    this.tex.dispose();
    this.renderer.dispose();
    if (el.parentNode) el.parentNode.removeChild(el);
  }
}
